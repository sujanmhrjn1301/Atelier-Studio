import httpx
from fastapi import APIRouter, Depends, Request, HTTPException, status, BackgroundTasks
from fastapi.responses import RedirectResponse, JSONResponse
from fastapi.encoders import jsonable_encoder
from sqlalchemy.ext.asyncio import AsyncSession
from slowapi import Limiter
from slowapi.util import get_remote_address

from app.config.database import get_db
from app.config.settings import settings
from app.schemas.auth import (
    SignUpRequest, LoginRequest, RefreshRequest, TokenResponse, 
    UserResponse, MessageResponse, VerifyEmailRequest, ResendOTPRequest
)
from app.services import auth_service
from app.utils.dependencies import get_current_user
from app.models.user import User

router = APIRouter(prefix="/api/v1/auth", tags=["Auth"])
limiter = Limiter(key_func=get_remote_address)

GOOGLE_AUTH_URL = "https://accounts.google.com/o/oauth2/v2/auth"
GOOGLE_TOKEN_URL = "https://oauth2.googleapis.com/token"
GOOGLE_USERINFO_URL = "https://www.googleapis.com/oauth2/v3/userinfo"


# ── Signup ────────────────────────────────────────────────────────────────────
@router.post("/signup", response_model=MessageResponse, status_code=status.HTTP_201_CREATED)
@limiter.limit("5/minute")
async def signup(request: Request, payload: SignUpRequest, background_tasks: BackgroundTasks, db: AsyncSession = Depends(get_db)):
    await auth_service.register_user(payload, background_tasks, db)
    return {"message": "Registration successful. Please check your email for the verification code."}


@router.post("/verify-email", response_model=TokenResponse)
@limiter.limit("10/minute")
async def verify_email(request: Request, payload: VerifyEmailRequest, db: AsyncSession = Depends(get_db)):
    tokens = await auth_service.verify_email(payload.email, payload.otp, db)
    
    response = JSONResponse(content=jsonable_encoder(tokens))
    response.set_cookie(
        key="access_token",
        value=tokens["access_token"],
        httponly=True,
        secure=settings.APP_ENV == "production", 
        samesite="strict",
        max_age=3600 * 24
    )
    return response


@router.post("/resend-otp", response_model=MessageResponse)
@limiter.limit("3/minute")
async def resend_otp(request: Request, payload: ResendOTPRequest, background_tasks: BackgroundTasks, db: AsyncSession = Depends(get_db)):
    await auth_service.resend_verification_otp(payload.email, background_tasks, db)
    return {"message": "A new verification code has been sent to your email."}


# ── Login ─────────────────────────────────────────────────────────────────────
@router.post("/login", response_model=TokenResponse)
@limiter.limit("10/minute")
async def login(request: Request, payload: LoginRequest, db: AsyncSession = Depends(get_db)):
    tokens = await auth_service.login_user(payload, db)
    response = JSONResponse(content=jsonable_encoder(tokens))
    response.set_cookie(
        key="access_token",
        value=tokens["access_token"],
        httponly=True,
        secure=settings.APP_ENV == "production", 
        samesite="strict",
        max_age=3600 * 24
    )
    return response

@router.post("/logout", response_model=MessageResponse)
async def logout():
    from fastapi.responses import JSONResponse
    response = JSONResponse(content={"message": "Logged out successfully"})
    response.delete_cookie(key="access_token")
    return response


# ── Password Reset Endpoints ────────────────────────────────────────────────
from app.schemas.auth import ForgotPasswordRequest, ResetPasswordRequest

@router.post("/forgot-password", response_model=MessageResponse)
@limiter.limit("3/hour")
async def forgot_password(request: Request, payload: ForgotPasswordRequest, db: AsyncSession = Depends(get_db)):
    await auth_service.process_forgot_password(payload.email, db)
    return {"message": "If an account exists with that email, a reset link has been sent."}


@router.post("/reset-password", response_model=MessageResponse)
@limiter.limit("5/hour")
async def reset_password(request: Request, payload: ResetPasswordRequest, db: AsyncSession = Depends(get_db)):
    await auth_service.process_password_reset(payload, db)
    return {"message": "Password has been reset successfully."}


# ── Refresh Token ─────────────────────────────────────────────────────────────
@router.post("/refresh", response_model=TokenResponse)
async def refresh(payload: RefreshRequest, db: AsyncSession = Depends(get_db)):
    return await auth_service.refresh_tokens(payload.refresh_token, db)


# ── Get Current User (Protected) ──────────────────────────────────────────────
@router.get("/me", response_model=UserResponse)
async def me(current_user: User = Depends(get_current_user)):
    return current_user


# ── Google OAuth – Step 1: Redirect to Google ────────────────────────────────
@router.get("/google")
async def google_login():
    params = {
        "client_id": settings.GOOGLE_CLIENT_ID,
        "redirect_uri": settings.GOOGLE_REDIRECT_URI,
        "response_type": "code",
        "scope": "openid email profile",
        "access_type": "offline",
        "prompt": "select_account",
    }
    query = "&".join(f"{k}={v}" for k, v in params.items())
    return RedirectResponse(url=f"{GOOGLE_AUTH_URL}?{query}")


# ── Google OAuth – Step 2: Handle Callback from Google ────────────────────────
@router.get("/google/callback", response_model=TokenResponse)
async def google_callback(code: str, db: AsyncSession = Depends(get_db)):
    # Exchange authorization code for tokens
    async with httpx.AsyncClient() as client:
        token_resp = await client.post(
            GOOGLE_TOKEN_URL,
            data={
                "code": code,
                "client_id": settings.GOOGLE_CLIENT_ID,
                "client_secret": settings.GOOGLE_CLIENT_SECRET,
                "redirect_uri": settings.GOOGLE_REDIRECT_URI,
                "grant_type": "authorization_code",
            },
        )

    if token_resp.status_code != 200:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Failed to exchange code with Google.",
        )

    id_token_data = token_resp.json()
    google_access_token = id_token_data.get("access_token")

    # Fetch user profile from Google
    async with httpx.AsyncClient() as client:
        userinfo_resp = await client.get(
            GOOGLE_USERINFO_URL,
            headers={"Authorization": f"Bearer {google_access_token}"},
        )

    if userinfo_resp.status_code != 200:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Failed to fetch user info from Google.",
        )

    google_info = userinfo_resp.json()

    if not google_info.get("email_verified", False):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Google account email is not verified.",
        )

    user = await auth_service.get_or_create_google_user(google_info, db)
    tokens = auth_service._build_token_response(user)
    
    # Securely redirect back to frontend
    # The token is set in an HttpOnly cookie, so it never touches the URL
    response = RedirectResponse(url=f"{settings.FRONTEND_URL}/")
    response.set_cookie(
        key="access_token",
        value=tokens["access_token"],
        httponly=True,
        secure=settings.APP_ENV == "production", 
        samesite="strict",
        max_age=3600 * 24
    )
    return response
