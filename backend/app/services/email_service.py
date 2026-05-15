import os
from fastapi_mail import ConnectionConfig, FastMail, MessageSchema, MessageType
from pydantic import EmailStr
from app.config.settings import settings

# Configuration for the email server
# These values will come from your .env file
conf = ConnectionConfig(
    MAIL_USERNAME=os.getenv("MAIL_USERNAME", ""),
    MAIL_PASSWORD=os.getenv("MAIL_PASSWORD", ""),
    MAIL_FROM=os.getenv("MAIL_FROM", "noreply@atelierstudio.com"),
    MAIL_PORT=int(os.getenv("MAIL_PORT", 587)),
    MAIL_SERVER=os.getenv("MAIL_SERVER", "smtp.gmail.com"),
    MAIL_STARTTLS=True,
    MAIL_SSL_TLS=False,
    USE_CREDENTIALS=True,
    VALIDATE_CERTS=True
)

async def send_password_reset_email(email_to: EmailStr, token: str, first_name: str = "there"):
    """
    Sends a professional HTML email with the password reset link.
    """
    reset_link = f"{settings.FRONTEND_URL}/reset-password?token={token}"
    
    html = f"""
    <div style="font-family: 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; max-width: 600px; margin: auto; padding: 40px 20px; border: 1px solid #f0f0f0; border-radius: 12px; color: #333; line-height: 1.6;">
        <div style="text-align: center; margin-bottom: 30px;">
            <h2 style="color: #FF4B2B; margin: 0; font-size: 28px; letter-spacing: -0.5px;">Atelier Studio</h2>
        </div>
        
        <p style="font-size: 16px; font-weight: 600;">Hi {first_name},</p>
        
        <p style="font-size: 16px;">We received a request to reset the password for your Atelier Studio account associated with <strong>{email_to}</strong>.</p>
        
        <p style="font-size: 16px;">To ensure the security of your account, please click the button below to choose a new password. This link is unique to you and will expire in 15 minutes.</p>
        
        <div style="text-align: center; margin: 40px 0;">
            <a href="{reset_link}" style="background-color: #FF4B2B; color: white; padding: 16px 32px; text-decoration: none; border-radius: 8px; font-weight: 700; font-size: 16px; display: inline-block; box-shadow: 0 4px 12px rgba(255, 75, 43, 0.2);">Reset Password</a>
        </div>
        
        <p style="font-size: 14px; color: #666;">If you didn't make this request, you can safely ignore this email. Your password will remain unchanged.</p>
        
        <div style="margin-top: 40px; padding-top: 20px; border-top: 1px solid #f0f0f0; text-align: center;">
            <p style="font-size: 14px; font-weight: 600; margin-bottom: 5px;">The Atelier Studio Team</p>
            <p style="font-size: 12px; color: #999; margin-top: 0;">&copy; 2026 Atelier Studio | 3D Printing Excellence</p>
        </div>
    </div>
    """

    message = MessageSchema(
        subject="Password Reset Request - Atelier Studio",
        recipients=[email_to],
        body=html,
        subtype=MessageType.html
    )

    fm = FastMail(conf)
    # We use await to send it in the background
    await fm.send_message(message)


async def send_verification_email(email_to: EmailStr, otp: str, first_name: str = "there"):
    """
    Sends a professional HTML email with the 6-digit OTP for email verification.
    """
    html = f"""
    <div style="font-family: 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; max-width: 600px; margin: auto; padding: 40px 20px; border: 1px solid #f0f0f0; border-radius: 12px; color: #333; line-height: 1.6;">
        <div style="text-align: center; margin-bottom: 30px;">
            <h2 style="color: #FF4B2B; margin: 0; font-size: 28px; letter-spacing: -0.5px;">Atelier Studio</h2>
        </div>
        
        <p style="font-size: 16px; font-weight: 600;">Hi {first_name},</p>
        
        <p style="font-size: 16px;">Welcome to Atelier Studio! To complete your registration and ensure your account is secure, please use the following verification code:</p>
        
        <div style="text-align: center; margin: 40px 0;">
            <div style="display: inline-block; background-color: #f9f9f9; border: 2px dashed #FF4B2B; padding: 20px 40px; border-radius: 12px;">
                <span style="font-size: 32px; font-weight: 800; letter-spacing: 10px; color: #333;">{otp}</span>
            </div>
            <p style="font-size: 14px; color: #666; margin-top: 15px;">This code will expire in 10 minutes.</p>
        </div>
        
        <p style="font-size: 14px; color: #666;">If you didn't create an account with us, you can safely ignore this email.</p>
        
        <div style="margin-top: 40px; padding-top: 20px; border-top: 1px solid #f0f0f0; text-align: center;">
            <p style="font-size: 14px; font-weight: 600; margin-bottom: 5px;">The Atelier Studio Team</p>
            <p style="font-size: 12px; color: #999; margin-top: 0;">&copy; 2026 Atelier Studio | 3D Printing Excellence</p>
        </div>
    </div>
    """

    message = MessageSchema(
        subject="Verify your email - Atelier Studio",
        recipients=[email_to],
        body=html,
        subtype=MessageType.html
    )

    fm = FastMail(conf)
    await fm.send_message(message)
