import re
from uuid import UUID
from datetime import datetime
from pydantic import BaseModel, EmailStr, field_validator, model_validator
from typing import Optional


# ── Helpers ──────────────────────────────────────────────────────────────────
PASSWORD_RE = re.compile(
    r"^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&_\-#])[A-Za-z\d@$!%*?&_\-#]{8,128}$"
)


def validate_password_strength(v: str) -> str:
    if not PASSWORD_RE.match(v):
        raise ValueError(
            "Password must be 8-128 chars and contain at least one uppercase letter, "
            "one lowercase letter, one digit, and one special character (@$!%*?&_-#)."
        )
    return v


# ── Request Schemas ───────────────────────────────────────────────────────────
class SignUpRequest(BaseModel):
    first_name: str
    middle_name: Optional[str] = None
    last_name: str
    phone_number: Optional[str] = None
    location: Optional[str] = None
    email: EmailStr
    password: str
    confirm_password: str

    @field_validator("first_name", "last_name")
    @classmethod
    def names_not_empty(cls, v: str) -> str:
        v = v.strip()
        if not v:
            raise ValueError("Name fields cannot be empty.")
        if len(v) > 50:
            raise ValueError("Name must be 50 characters or fewer.")
        return v

    @field_validator("middle_name")
    @classmethod
    def middle_name_optional(cls, v: Optional[str]) -> Optional[str]:
        if v is not None:
            v = v.strip()
            if len(v) > 50:
                raise ValueError("Middle name must be 50 characters or fewer.")
            return v or None
        return v

    @field_validator("password")
    @classmethod
    def password_strength(cls, v: str) -> str:
        return validate_password_strength(v)

    @model_validator(mode="after")
    def passwords_match(self) -> "SignUpRequest":
        if self.password != self.confirm_password:
            raise ValueError("Passwords do not match.")
        return self


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class RefreshRequest(BaseModel):
    refresh_token: str


# ── Response Schemas ──────────────────────────────────────────────────────────
class UserResponse(BaseModel):
    id: UUID
    first_name: str
    middle_name: Optional[str]
    last_name: str
    email: str
    phone_number: Optional[str]
    location: Optional[str]
    is_active: bool
    is_verified: bool
    created_at: datetime

    model_config = {"from_attributes": True}


class TokenResponse(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"
    user: UserResponse


class MessageResponse(BaseModel):
    message: str


# ── Password Reset Schemas ───────────────────────────────────────────────────
class ForgotPasswordRequest(BaseModel):
    email: EmailStr



class ResetPasswordRequest(BaseModel):
    token: str
    password: str
    confirm_password: str

    @field_validator("password")
    @classmethod
    def password_strength(cls, v: str) -> str:
        return validate_password_strength(v)

    @model_validator(mode="after")
    def passwords_match(self) -> "ResetPasswordRequest":
        if self.password != self.confirm_password:
            raise ValueError("Passwords do not match.")
        return self


# ── Email Verification Schemas ───────────────────────────────────────────────
class VerifyEmailRequest(BaseModel):
    email: EmailStr
    otp: str

    @field_validator("otp")
    @classmethod
    def otp_format(cls, v: str) -> str:
        if not v.isdigit() or len(v) != 6:
            raise ValueError("OTP must be 6 digits.")
        return v


class ResendOTPRequest(BaseModel):
    email: EmailStr
