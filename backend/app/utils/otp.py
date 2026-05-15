import secrets
import hashlib
from datetime import datetime, timedelta, timezone

def generate_otp() -> tuple[str, str]:
    """
    Generates a cryptographically secure 6-digit OTP and its SHA-256 hash.
    Returns: (plain_otp, hashed_otp)
    """
    otp = "".join(secrets.choice("0123456789") for _ in range(6))
    otp_hash = hashlib.sha256(otp.encode()).hexdigest()
    return otp, otp_hash

def verify_otp_hash(plain_otp: str, stored_hash: str) -> bool:
    """
    Compares a plain OTP with a stored SHA-256 hash.
    """
    input_hash = hashlib.sha256(plain_otp.encode()).hexdigest()
    return secrets.compare_digest(input_hash, stored_hash)

def is_otp_expired(expires_at: datetime) -> bool:
    """
    Checks if an OTP is expired.
    """
    if expires_at.tzinfo is None:
        expires_at = expires_at.replace(tzinfo=timezone.utc)
    return datetime.now(timezone.utc) > expires_at
