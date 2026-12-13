"""One-time email confirmation links for self-registered students.

The raw token is generated only when the email is actually sent (or, in local development without SMTP,
returned to the caller), and only its SHA-256 hash is stored, the same way password reset links work.
"""
import hashlib
import secrets
from datetime import timedelta

from sqlalchemy.orm import Session

from ..db import utcnow
from ..models import EmailOutbox, EmailVerificationToken, User

VERIFY_LIFETIME = timedelta(hours=24)
VERIFY_MARKER = "{{VERIFY_URL}}"


def hash_token(token: str) -> str:
    return hashlib.sha256(token.encode()).hexdigest()


def invalidate_verifications(db: Session, user_id: int) -> None:
    now = utcnow()
    db.query(EmailVerificationToken).filter(EmailVerificationToken.user_id == user_id,
                                            EmailVerificationToken.used_at.is_(None)).update(
        {EmailVerificationToken.used_at: now}, synchronize_session=False)
    db.query(EmailOutbox).filter(EmailOutbox.user_id == user_id, EmailOutbox.kind == "email_verification",
                                 EmailOutbox.status == "queued").update(
        {EmailOutbox.status: "failed", EmailOutbox.last_error: "superseded", EmailOutbox.next_attempt_at: None},
        synchronize_session=False)


def issue_verification_token(db: Session, user: User, *, revoke_others: bool = True) -> str:
    """Create a fresh token (revoking older ones unless told not to) and return the raw value. The caller commits."""
    now = utcnow()
    if revoke_others:
        db.query(EmailVerificationToken).filter(EmailVerificationToken.user_id == user.id,
                                                EmailVerificationToken.used_at.is_(None)).update(
            {EmailVerificationToken.used_at: now}, synchronize_session=False)
    token = secrets.token_urlsafe(32)
    db.add(EmailVerificationToken(user_id=user.id, token_hash=hash_token(token), created_at=now,
                                  expires_at=now + VERIFY_LIFETIME))
    return token
