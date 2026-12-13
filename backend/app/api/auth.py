import hashlib
import secrets

from fastapi import APIRouter, Depends, HTTPException, Request, Response, status
from sqlalchemy import func, update
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from .. import schemas
from ..db import get_db, utcnow
from ..models import AuditLog, EmailVerificationToken, PasswordResetToken, Role, User
from ..config import get_settings
from ..rate_limit import RateLimitExceeded, client_ip, enforce_limit
from ..security import authenticated_user, create_tokens, hash_new_password, user_from_token, verify_password
from ..services.email_verification import hash_token, invalidate_verifications, issue_verification_token
from ..services.notifications import queue_password_reset_email, queue_verification_email
from ..services.password_reset import invalidate_password_resets

router = APIRouter(prefix="/auth", tags=["auth"])
RESET_ACCEPTED = {"message": "If an active SDU account exists for this address, a reset link will be sent."}
RESET_INVALID = "Reset link is invalid or expired"
VERIFY_SENT = "Check your SDU mailbox for a confirmation link."
VERIFY_INVALID = "Confirmation link is invalid or expired"


def _is_sdu_email(email: str) -> bool:
    return email.rpartition("@")[2].casefold() == "sdu.edu.kz"


def user_out(u: User) -> schemas.UserOut:
    out = schemas.UserOut.model_validate(u)
    out.unit_name = u.unit.name if u.unit else None
    return out


@router.get("/demo", include_in_schema=False)
def demo_login(response: Response):
    settings = get_settings()
    if settings.environment != "development" or not settings.demo_login_enabled:
        return Response(status_code=404, headers={"Cache-Control": "no-store"})
    from ..seed import DEMO_PASSWORD

    response.headers["Cache-Control"] = "no-store"
    return {"password": DEMO_PASSWORD, "accounts": [
        {"role": Role.STUDENT, "email": "student@qoldau.edu.kz"},
        {"role": Role.AGENT, "email": "agent1.it@qoldau.edu.kz"},
        {"role": Role.AGENT, "email": "agent1.triage@qoldau.edu.kz", "triage": True},
        {"role": Role.UNIT_HEAD, "email": "head.library@qoldau.edu.kz"},
        {"role": Role.ADMIN, "email": "admin@qoldau.edu.kz"},
    ]}


@router.post("/login", response_model=schemas.TokenOut)
def login(body: schemas.LoginIn, db: Session = Depends(get_db)):
    settings = get_settings()
    if settings.rate_limits_enabled:
        try:
            enforce_limit("login-account", body.email.lower(), settings.rate_limit_login_account_per_minute, 60)
        except RateLimitExceeded as exc:
            raise HTTPException(429, "Rate limit exceeded", headers={"Retry-After": str(exc.retry_after)})
    user = db.query(User).filter(User.email == body.email.lower()).first()
    if not user or not user.is_active or not verify_password(body.password, user.password_hash):
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Invalid email or password")
    if user.email_verified_at is None:
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Email not confirmed")
    if not user.must_change_password:
        user.last_seen_at = utcnow()
    db.commit()
    return create_tokens(user)


def _send_verification(db: Session, user: User) -> str | None:
    """Queue the confirmation email. The development/demo profile also returns a link token, so the
    "local demo" link on the page keeps working even when the email is slow or lands in spam."""
    settings = get_settings()
    invalidate_verifications(db, user.id)
    if settings.email_enabled:
        queue_verification_email(db, user)
    if settings.environment == "development":
        return issue_verification_token(db, user)
    return None


@router.post("/register", response_model=schemas.RegisterOut, status_code=status.HTTP_201_CREATED)
def register(body: schemas.RegisterIn, db: Session = Depends(get_db)):
    """Student self-registration, step 1. Only SDU student mailboxes (9-digit ID @sdu.edu.kz) are accepted;
    the schema enforces the format. We email a one-time link to that mailbox; the student sets a password
    when they open it (step 2, /verify-email), which proves they own the address. Staff are created by an admin."""
    user = db.query(User).filter(User.email == body.email).first()
    if user and (user.email_verified_at is not None or user.role != Role.STUDENT or not user.is_active):
        raise HTTPException(status.HTTP_409_CONFLICT, "An account with this email already exists")
    if user:
        # Still unconfirmed: update the details and send a fresh link. The account has no usable password yet.
        user.name, user.first_name, user.last_name = body.name, body.first_name, body.last_name
        user.language = body.language
    else:
        user = User(name=body.name, first_name=body.first_name, last_name=body.last_name,
                    email=body.email, role=Role.STUDENT, language=body.language,
                    password_hash=hash_new_password(secrets.token_urlsafe(32)), email_verified_at=None)
        db.add(user)
    try:
        db.flush()
    except IntegrityError:
        db.rollback()
        raise HTTPException(status.HTTP_409_CONFLICT, "An account with this email already exists")
    dev_token = _send_verification(db, user)
    db.commit()
    return schemas.RegisterOut(message=VERIFY_SENT, email=user.email, dev_verify_token=dev_token)


def _pending_verification(db: Session, token: str) -> tuple[EmailVerificationToken, User]:
    record = db.query(EmailVerificationToken).filter_by(token_hash=hash_token(token)).first()
    if not record or record.used_at is not None or record.expires_at <= utcnow():
        raise HTTPException(status.HTTP_400_BAD_REQUEST, VERIFY_INVALID)
    user = db.get(User, record.user_id)
    if not user or not user.is_active:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, VERIFY_INVALID)
    return record, user


@router.post("/verify-email/info", response_model=schemas.VerifyEmailInfo)
def verify_email_info(body: schemas.VerifyEmailTokenIn, response: Response, db: Session = Depends(get_db)):
    """Show the name and email behind a confirmation link so the student can check them. Does not use the link."""
    response.headers["Cache-Control"] = "no-store"
    _, user = _pending_verification(db, body.token)
    first, _, last = user.name.partition(" ")
    return schemas.VerifyEmailInfo(email=user.email, first_name=user.first_name or first,
                                   last_name=user.last_name or last)


@router.post("/verify-email", response_model=schemas.TokenOut)
def verify_email(body: schemas.VerifyEmailIn, db: Session = Depends(get_db)):
    now = utcnow()
    record, user = _pending_verification(db, body.token)
    claimed = db.execute(update(EmailVerificationToken).where(
        EmailVerificationToken.id == record.id, EmailVerificationToken.used_at.is_(None)).values(used_at=now))
    if claimed.rowcount != 1:
        db.rollback()
        raise HTTPException(status.HTTP_400_BAD_REQUEST, VERIFY_INVALID)
    if body.first_name and body.last_name:
        user.first_name, user.last_name = body.first_name, body.last_name
        user.name = f"{body.first_name} {body.last_name}"
    user.password_hash = hash_new_password(body.new_password)
    user.must_change_password = False
    user.session_version += 1
    if user.email_verified_at is None:
        user.email_verified_at = now
    user.last_seen_at = now
    invalidate_verifications(db, user.id)
    invalidate_password_resets(db, user.id)
    db.commit()
    db.refresh(user)
    return create_tokens(user)


@router.post("/verify-email/resend", status_code=status.HTTP_202_ACCEPTED)
def resend_verification(body: schemas.ResendVerificationIn, request: Request, response: Response,
                        db: Session = Depends(get_db)):
    settings = get_settings()
    response.headers["Cache-Control"] = "no-store"
    email = str(body.email).strip().casefold()
    accepted = {"message": VERIFY_SENT, "email": email}
    if settings.rate_limits_enabled:
        try:
            enforce_limit("verify-resend-ip", client_ip(request, settings.trusted_proxy_cidrs), 10, 3600)
            enforce_limit("verify-resend-email", email, 3, 3600)
        except RateLimitExceeded:
            return accepted
    user = db.query(User).filter(User.email == email).first()
    if not user or not user.is_active or user.email_verified_at is not None:
        return accepted
    dev_token = _send_verification(db, user)
    db.commit()
    return {**accepted, "dev_verify_token": dev_token} if dev_token else accepted


@router.post("/password-reset/request", status_code=status.HTTP_202_ACCEPTED)
def request_password_reset(body: schemas.PasswordResetRequestIn, request: Request, response: Response,
                           db: Session = Depends(get_db)):
    settings = get_settings()
    response.headers["Cache-Control"] = "no-store"
    email = str(body.email).strip().casefold()
    if settings.rate_limits_enabled:
        try:
            enforce_limit("password-reset-ip", client_ip(request, settings.trusted_proxy_cidrs), 10, 3600)
            enforce_limit("password-reset-email", email, 3, 3600)
        except RateLimitExceeded:
            return RESET_ACCEPTED

    user = db.query(User).filter(User.email == email).first()
    if not user or not user.is_active or not _is_sdu_email(user.email) or not settings.email_enabled:
        return RESET_ACCEPTED

    invalidate_password_resets(db, user.id)
    queue_password_reset_email(db, user)
    db.commit()
    return RESET_ACCEPTED


@router.post("/password-reset/confirm")
def confirm_password_reset(body: schemas.PasswordResetConfirmIn, db: Session = Depends(get_db)):
    now = utcnow()
    token_hash = hashlib.sha256(body.token.encode()).hexdigest()
    reset = db.query(PasswordResetToken).filter_by(token_hash=token_hash).first()
    if not reset or reset.used_at is not None or reset.expires_at <= now:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, RESET_INVALID)
    user = db.get(User, reset.user_id)
    if not user or not user.is_active or not _is_sdu_email(user.email):
        raise HTTPException(status.HTTP_400_BAD_REQUEST, RESET_INVALID)

    claimed = db.execute(update(PasswordResetToken).where(
        PasswordResetToken.id == reset.id, PasswordResetToken.used_at.is_(None),
        PasswordResetToken.expires_at > now).values(used_at=now))
    if claimed.rowcount != 1:
        db.rollback()
        raise HTTPException(status.HTTP_400_BAD_REQUEST, RESET_INVALID)
    changed = db.execute(update(User).where(User.id == user.id, User.is_active.is_(True),
                                            User.session_version == user.session_version).values(
        password_hash=hash_new_password(body.new_password), must_change_password=False,
        session_version=User.session_version + 1, last_seen_at=None,
        # The reset link was delivered to this mailbox, so it also confirms ownership.
        email_verified_at=func.coalesce(User.email_verified_at, now)))
    if changed.rowcount != 1:
        db.rollback()
        raise HTTPException(status.HTTP_400_BAD_REQUEST, RESET_INVALID)
    invalidate_password_resets(db, user.id)
    db.commit()
    return {"message": "Password reset successfully"}


@router.post("/refresh", response_model=schemas.TokenOut)
def refresh(body: schemas.RefreshIn, db: Session = Depends(get_db)):
    return create_tokens(user_from_token(db, body.refresh_token, "refresh"))


@router.get("/me", response_model=schemas.UserOut)
def me(response: Response, user: User = Depends(authenticated_user)):
    response.headers["Cache-Control"] = "private, no-store"
    return user_out(user)


@router.patch("/me", response_model=schemas.UserOut)
def update_profile(body: schemas.ProfileIn, response: Response, db: Session = Depends(get_db),
                   user: User = Depends(authenticated_user)):
    response.headers["Cache-Control"] = "private, no-store"
    if (body.first_name is None) != (body.last_name is None):
        raise HTTPException(422, "Send both first and last name")
    old = {"name": user.name, "language": user.language}
    if body.first_name is not None:
        # Staff names come from the administrator; only students edit their own.
        if user.role != Role.STUDENT:
            raise HTTPException(403, "Ask an administrator to change a staff name")
        user.first_name, user.last_name = body.first_name, body.last_name
        user.name = f"{body.first_name} {body.last_name}"
    if body.language is not None:
        user.language = body.language
    new = {"name": user.name, "language": user.language}
    if new != old:
        # Staff see the name on requests, so every change is visible to administrators in the audit log.
        db.add(AuditLog(actor_id=user.id, entity="user", entity_id=str(user.id), action="update",
                        old=old, new=new))
    db.commit()
    db.refresh(user)
    return user_out(user)


@router.post("/change-password", response_model=schemas.TokenOut)
def change_password(body: schemas.ChangePasswordIn, db: Session = Depends(get_db),
                    user: User = Depends(authenticated_user)):
    if not verify_password(body.current_password, user.password_hash):
        raise HTTPException(422, "Current password is incorrect")
    if body.current_password == body.new_password:
        raise HTTPException(422, "Choose a different password")
    changed = db.execute(update(User).where(User.id == user.id, User.session_version == user.session_version)
                         .values(password_hash=hash_new_password(body.new_password), must_change_password=False,
                                 session_version=User.session_version + 1, last_seen_at=utcnow()))
    if changed.rowcount != 1:
        raise HTTPException(409, "Account changed. Sign in again")
    invalidate_password_resets(db, user.id)
    db.refresh(user)
    tokens = create_tokens(user)
    db.commit()
    return tokens


@router.post("/logout", status_code=204)
def logout(user: User = Depends(authenticated_user), db: Session = Depends(get_db)):
    # Bump the version so both the current access token and its refresh token
    # stop working immediately, including tokens copied to another browser.
    user.session_version += 1
    user.last_seen_at = None  # no longer considered online for routing
    db.commit()
