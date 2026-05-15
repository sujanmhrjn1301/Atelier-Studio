from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from fastapi import HTTPException, status, BackgroundTasks
from app.models.user import User, AuthProvider
from app.schemas.auth import SignUpRequest, LoginRequest, ResetPasswordRequest
from app.utils.security import hash_password, verify_password, create_access_token, create_refresh_token, decode_refresh_token
from app.utils.otp import generate_otp, verify_otp_hash, is_otp_expired
from datetime import datetime, timedelta, timezone


async def register_user(payload: SignUpRequest, background_tasks: BackgroundTasks, db: AsyncSession) -> User:
    # Check duplicate email
    result = await db.execute(select(User).where(User.email == payload.email.lower()))
    if result.scalar_one_or_none():
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Email already registered.")

    # Generate OTP for email verification
    otp, otp_hash = generate_otp()
    
    user = User(
        first_name=payload.first_name.strip(),
        middle_name=payload.middle_name.strip() if payload.middle_name else None,
        last_name=payload.last_name.strip(),
        email=payload.email.lower(),
        hashed_password=hash_password(payload.password),
        auth_provider=AuthProvider.local,
        is_verified=False,
        verification_otp_hash=otp_hash,
        verification_otp_expires=datetime.now(timezone.utc) + timedelta(minutes=10),
    )
    db.add(user)
    await db.flush()  # get generated UUID before commit
    
    # Send verification email in background
    from app.services.email_service import send_verification_email
    background_tasks.add_task(send_verification_email, user.email, otp, user.first_name)
    
    # Log the OTP for dev backup
    print(f"\n[DEV] OTP FOR {user.email}: {otp}\n")

    return user


async def verify_email(email: str, otp: str, db: AsyncSession) -> dict:
    result = await db.execute(select(User).where(User.email == email.lower()))
    user = result.scalar_one_or_none()

    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found.")

    if user.is_verified:
        return {"message": "Email is already verified.", "already_verified": True}

    # Security: Max attempts check
    if user.verification_attempts >= 5:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, 
            detail="Too many failed attempts. Please request a new code."
        )

    # Check expiration
    if not user.verification_otp_expires or is_otp_expired(user.verification_otp_expires):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="OTP has expired.")

    # Verify Hash
    if not user.verification_otp_hash or not verify_otp_hash(otp, user.verification_otp_hash):
        user.verification_attempts += 1
        await db.flush()
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid verification code.")

    # Success: Mark as verified and clear OTP
    user.is_verified = True
    user.verification_otp_hash = None
    user.verification_otp_expires = None
    user.verification_attempts = 0
    await db.flush()

    return _build_token_response(user)


async def resend_verification_otp(email: str, background_tasks: BackgroundTasks, db: AsyncSession):
    result = await db.execute(select(User).where(User.email == email.lower()))
    user = result.scalar_one_or_none()

    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found.")

    if user.is_verified:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Email is already verified.")

    # Generate new OTP
    otp, otp_hash = generate_otp()
    user.verification_otp_hash = otp_hash
    user.verification_otp_expires = datetime.now(timezone.utc) + timedelta(minutes=10)
    user.verification_attempts = 0
    await db.flush()

    # Send verification email in background
    from app.services.email_service import send_verification_email
    background_tasks.add_task(send_verification_email, user.email, otp, user.first_name)
    
    print(f"\n[DEV] RESENT OTP FOR {user.email}: {otp}\n")


async def login_user(payload: LoginRequest, db: AsyncSession) -> dict:
    result = await db.execute(select(User).where(User.email == payload.email.lower()))
    user: User | None = result.scalar_one_or_none()

    # 1. Brute Force Protection: Check Lockout
    if user and user.locked_until and user.locked_until > datetime.now(timezone.utc):
        wait_minutes = round((user.locked_until - datetime.now(timezone.utc)).total_seconds() / 60)
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN, 
            detail=f"Account is temporarily locked due to too many failed attempts. Try again in {wait_minutes} minutes."
        )

    # Constant-time safe: always verify even if user not found (prevents timing attacks)
    dummy_hash = "$2b$12$placeholder.hash.to.prevent.timing.attacks.abcdefghijklm"
    password_valid = verify_password(payload.password, user.hashed_password if user else dummy_hash)

    if not user or not password_valid:
        if user:
            # Increment failed attempts
            user.failed_login_attempts += 1
            if user.failed_login_attempts >= 5:
                user.locked_until = datetime.now(timezone.utc) + timedelta(minutes=15)
            await db.flush()
            
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid email or password.")

    # 2. Reset lockout on success
    user.failed_login_attempts = 0
    user.locked_until = None
    await db.flush()

    if not user.is_active:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Account is deactivated.")

    # 3. Email Verification Check
    if not user.is_verified:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN, 
            detail="Email not verified. Please check your inbox for the verification code."
        )

    if user.auth_provider != AuthProvider.local:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"This account uses {user.auth_provider.value} login. Please sign in with that provider.",
        )

    return _build_token_response(user)


async def refresh_tokens(refresh_token: str, db: AsyncSession) -> dict:
    user_id = decode_refresh_token(refresh_token)
    if not user_id:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid or expired refresh token.")

    result = await db.execute(select(User).where(User.id == user_id))
    user: User | None = result.scalar_one_or_none()

    if not user or not user.is_active:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="User not found or deactivated.")

    return _build_token_response(user)


async def get_or_create_google_user(google_info: dict, db: AsyncSession) -> User:
    """Called after Google OAuth callback with verified user info from Google."""
    google_id = google_info["sub"]
    email = google_info["email"].lower()

    # Try find by google_id first
    result = await db.execute(select(User).where(User.google_id == google_id))
    user: User | None = result.scalar_one_or_none()

    if user:
        return user

    # Try find by email (account may already exist via local signup)
    result = await db.execute(select(User).where(User.email == email))
    existing: User | None = result.scalar_one_or_none()

    if existing:
        # Link Google to existing local account
        existing.google_id = google_id
        existing.auth_provider = AuthProvider.google
        existing.is_verified = True
        await db.flush()
        return existing

    # Create new user from Google profile
    name_parts = google_info.get("name", "").split(" ", 2)
    user = User(
        first_name=name_parts[0] if len(name_parts) > 0 else "User",
        last_name=name_parts[-1] if len(name_parts) > 1 else "",
        email=email,
        google_id=google_id,
        auth_provider=AuthProvider.google,
        is_verified=True,
        hashed_password=None,
    )
    db.add(user)
    await db.flush()
    return user


def _build_token_response(user: User) -> dict:
    user_id = str(user.id)
    return {
        "access_token": create_access_token(user_id),
        "refresh_token": create_refresh_token(user_id),
        "token_type": "bearer",
        "user": user,
    }


# ── Password Reset Logic ─────────────────────────────────────────────────────
import secrets
import hashlib
from datetime import datetime, timedelta, timezone
from app.services.email_service import send_password_reset_email

async def process_forgot_password(email: str, db: AsyncSession):
    result = await db.execute(select(User).where(User.email == email.lower()))
    user = result.scalar_one_or_none()

    if not user:
        return

    # 1. Generate secure random token
    raw_token = secrets.token_urlsafe(32)
    # 2. Hash the token for database storage
    hashed_token = hashlib.sha256(raw_token.encode()).hexdigest()
    
    user.reset_password_token = hashed_token
    user.reset_password_expires = datetime.now(timezone.utc) + timedelta(minutes=15)
    
    await db.flush()
    
    # 3. Send the actual email
    try:
        await send_password_reset_email(email, raw_token, user.first_name)
    except Exception as e:
        print(f"FAILED TO SEND EMAIL: {e}")
        
    # 4. Log the link as backup (for dev testing)
    reset_link = f"http://localhost:5173/reset-password?token={raw_token}"
    print("\n" + "="*50)
    print(f"PASSWORD RESET REQUEST FOR: {email}")
    print(f"RESET LINK: {reset_link}")
    print("="*50 + "\n")


async def process_password_reset(payload: ResetPasswordRequest, db: AsyncSession):
    # 1. Hash the incoming token to compare it with the stored hash
    incoming_hash = hashlib.sha256(payload.token.encode()).hexdigest()
    
    # 2. Find user by hashed token
    result = await db.execute(
        select(User).where(
            User.reset_password_token == incoming_hash,
            User.reset_password_expires > datetime.now(timezone.utc)
        )
    )
    user = result.scalar_one_or_none()

    if not user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid or expired reset token."
        )

    # 3. Update password and clear reset fields
    user.hashed_password = hash_password(payload.password)
    user.reset_password_token = None
    user.reset_password_expires = None
    
    await db.flush()
