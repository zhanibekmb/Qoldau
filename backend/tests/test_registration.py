import re

from app.config import get_settings
from app.models import EmailOutbox, EmailVerificationToken, User
from app.services import email_delivery

API = "/api/v1/auth"
EMAIL = "230107001@sdu.edu.kz"
GOOD = {"first_name": "Aruzhan", "last_name": "Sultanova", "email": EMAIL, "language": "ru"}
PASSWORD = "Strong-pass-123"


def _register(client, **over):
    return client.post(f"{API}/register", json={**GOOD, **over})


def _verify(client, token, password=PASSWORD):
    return client.post(f"{API}/verify-email",
                       json={"token": token, "new_password": password, "confirm_password": password})


def test_student_registers_confirms_email_and_signs_in(client, db):
    r = _register(client, email=" 230107001@SDU.edu.kz ")
    assert r.status_code == 201, r.text
    token = r.json()["dev_verify_token"]  # development without SMTP returns the link token
    user = db.query(User).filter_by(email=EMAIL).one()
    assert user.role == "student" and user.email_verified_at is None

    # Not confirmed yet: no password works and login is refused.
    assert client.post(f"{API}/login", json={"email": EMAIL, "password": PASSWORD}).status_code == 401

    confirmed = _verify(client, token)
    assert confirmed.status_code == 200, confirmed.text
    me = client.get(f"{API}/me", headers={"Authorization": f"Bearer {confirmed.json()['access_token']}"}).json()
    assert me["email"] == EMAIL and me["role"] == "student" and me["language"] == "ru"
    assert client.post(f"{API}/login", json={"email": EMAIL, "password": PASSWORD}).status_code == 200
    assert _verify(client, token).status_code == 400  # one-time link
    assert _register(client).status_code == 409  # confirmed address is taken


def test_registration_rejects_non_student_sdu_addresses(client, db):
    for email in ["student@gmail.com", "230107001@sdu.edu.kz.evil.com", "23010700@sdu.edu.kz",
                  "2301070011@sdu.edu.kz", "aruzhan@sdu.edu.kz", "230107001@mail.sdu.edu.kz", "230107001"]:
        assert _register(client, email=email).status_code == 422, email
    assert db.query(User).filter(User.email.like("%sdu.edu.kz%")).count() == 0


def test_registration_cannot_pick_role_and_name_is_required(client, db):
    assert _register(client, role="admin", unit_id=1).status_code == 201
    user = db.query(User).filter_by(email=EMAIL).one()
    assert user.role == "student" and user.unit_id is None
    for first, last in [("   ", "Ivanova"), ("Ai9", "Ivanova"), ("Aigеrim", "Ivanova"), ("<b>", "X"),
                        ("Аружан", "Сұлтанова"), ("Aruzhan", "Сұлтанова"), ("A--b", "Ivanova")]:
        r = _register(client, email="230107002@sdu.edu.kz", first_name=first, last_name=last)
        assert r.status_code == 422, (first, last)


def test_names_are_latin_with_hyphens_and_apostrophes(client, db):
    assert _register(client, first_name=" Abu-Bakir ", last_name="Kurmanov").status_code == 201
    assert db.query(User).filter_by(email=EMAIL).one().name == "Abu-Bakir Kurmanov"
    assert _register(client, email="230107002@sdu.edu.kz", first_name="Anna Maria", last_name="O'Neil").status_code == 201


def test_re_registering_unconfirmed_address_revokes_old_link(client, db):
    first = _register(client).json()["dev_verify_token"]
    second = _register(client, first_name="Real", last_name="Owner").json()["dev_verify_token"]
    assert _verify(client, first).status_code == 400
    assert _verify(client, second).status_code == 200
    assert db.query(User).filter_by(email=EMAIL).one().name == "Real Owner"


def test_verify_rejects_bad_tokens_and_weak_passwords(client, db):
    token = _register(client).json()["dev_verify_token"]
    assert _verify(client, "x" * 43).status_code == 400
    assert _verify(client, token, "short").status_code == 422
    mismatch = client.post(f"{API}/verify-email", json={"token": token, "new_password": PASSWORD,
                                                        "confirm_password": PASSWORD + "x"})
    assert mismatch.status_code == 422


def test_existing_accounts_stay_verified(client, db):
    assert db.query(User).filter(User.email_verified_at.is_(None)).count() == 0


def test_confirmation_email_is_sent_through_smtp_outbox(client, db, monkeypatch):
    settings = get_settings()
    monkeypatch.setattr(settings, "smtp_host", "relay.test")
    monkeypatch.setattr(settings, "smtp_from", "noreply@sdu.edu.kz")
    monkeypatch.setattr(settings, "email_portal_url", "http://127.0.0.1:3000/login")
    sent = []
    monkeypatch.setattr(email_delivery, "_send", lambda row, _, body=None: sent.append(body or row.body))

    r = _register(client)
    assert r.status_code == 201
    page_token = r.json()["dev_verify_token"]  # the demo profile keeps the on-page link too
    queued = db.query(EmailOutbox).filter_by(to=EMAIL, kind="email_verification").one()
    assert "{{VERIFY_URL}}" in queued.body and db.query(EmailVerificationToken).count() == 1

    email_delivery.deliver_job(limit=5)
    db.refresh(queued)
    assert queued.status == "sent"
    match = re.search(r"http://127\.0\.0\.1:3000/verify-email\?token=([A-Za-z0-9_-]+)", sent[0])
    assert match and match.group(1) not in queued.body and match.group(1) != page_token
    assert _verify(client, match.group(1)).status_code == 200
    assert _verify(client, page_token).status_code == 400  # confirming once closes every other link


def test_production_does_not_return_the_link(client, db, monkeypatch):
    settings = get_settings()
    monkeypatch.setattr(settings, "environment", "production")
    monkeypatch.setattr(settings, "smtp_host", "relay.test")
    r = _register(client)
    assert r.status_code == 201 and r.json()["dev_verify_token"] is None


class _Response:
    def __init__(self, status_code):
        self.status_code, self.text = status_code, "{}"


def test_confirmation_email_goes_through_brevo_https_api(client, db, monkeypatch):
    settings = get_settings()
    monkeypatch.setattr(settings, "brevo_api_key", "xkeysib-test")
    monkeypatch.setattr(settings, "smtp_from", "qoldau.demo@gmail.com")
    monkeypatch.setattr(settings, "email_portal_url", "https://qoldau.test/login")
    calls = []

    def fake_post(url, json, headers, timeout):
        calls.append((url, json, headers))
        return _Response(201)

    monkeypatch.setattr(email_delivery.httpx, "post", fake_post)
    _register(client)
    email_delivery.deliver_job(limit=5)
    queued = db.query(EmailOutbox).filter_by(to=EMAIL, kind="email_verification").one()
    db.refresh(queued)
    assert queued.status == "sent" and len(calls) == 1
    url, payload, headers = calls[0]
    assert url == email_delivery.BREVO_URL and headers["api-key"] == "xkeysib-test"
    assert payload["to"] == [{"email": EMAIL}] and payload["sender"]["email"] == "qoldau.demo@gmail.com"
    token = re.search(r"https://qoldau\.test/verify-email\?token=([A-Za-z0-9_-]+)", payload["textContent"]).group(1)
    assert _verify(client, token).status_code == 200


def test_brevo_rejection_is_recorded_without_retry(client, db, monkeypatch):
    settings = get_settings()
    monkeypatch.setattr(settings, "brevo_api_key", "xkeysib-bad")
    monkeypatch.setattr(settings, "smtp_from", "qoldau.demo@gmail.com")
    monkeypatch.setattr(settings, "email_portal_url", "https://qoldau.test/login")
    monkeypatch.setattr(email_delivery.httpx, "post", lambda *a, **k: _Response(401))
    _register(client)
    email_delivery.deliver_job(limit=5)
    queued = db.query(EmailOutbox).filter_by(to=EMAIL, kind="email_verification").one()
    db.refresh(queued)
    assert queued.status == "failed" and queued.last_error == "api_401"


def test_resend_is_generic(client, db):
    _register(client)
    pending = client.post(f"{API}/verify-email/resend", json={"email": EMAIL})
    unknown = client.post(f"{API}/verify-email/resend", json={"email": "230107009@sdu.edu.kz"})
    assert pending.status_code == unknown.status_code == 202
    assert pending.json()["message"] == unknown.json()["message"]
    assert _verify(client, pending.json()["dev_verify_token"]).status_code == 200


def test_registration_is_rate_limited_per_ip(client, db, monkeypatch):
    settings = get_settings()
    monkeypatch.setattr(settings, "rate_limits_enabled", True)
    monkeypatch.setattr(settings, "rate_limit_register_per_hour", 2)
    codes = [_register(client, email=f"23010700{i}@sdu.edu.kz").status_code for i in range(3)]
    assert codes == [201, 201, 429]


def test_names_are_formatted_and_can_be_corrected_before_activation(client, db):
    token = _register(client, first_name="  aIGERIM ", last_name="o'NEIL-SULTANOVA").json()["dev_verify_token"]
    user = db.query(User).filter_by(email=EMAIL).one()
    assert (user.first_name, user.last_name, user.name) == ("Aigerim", "O'Neil-Sultanova", "Aigerim O'Neil-Sultanova")

    info = client.post(f"{API}/verify-email/info", json={"token": token})
    assert info.status_code == 200
    assert info.json() == {"email": EMAIL, "first_name": "Aigerim", "last_name": "O'Neil-Sultanova"}
    assert client.post(f"{API}/verify-email/info", json={"token": "x" * 43}).status_code == 400

    bad = client.post(f"{API}/verify-email", json={"token": token, "first_name": "Айгерим", "last_name": "X",
                                                   "new_password": PASSWORD, "confirm_password": PASSWORD})
    assert bad.status_code == 422
    fixed = client.post(f"{API}/verify-email", json={"token": token, "first_name": "aigerim", "last_name": "sultanova",
                                                     "new_password": PASSWORD, "confirm_password": PASSWORD})
    assert fixed.status_code == 200
    db.refresh(user)
    assert user.name == "Aigerim Sultanova"
    assert client.post(f"{API}/verify-email/info", json={"token": token}).status_code == 400  # link used


def test_student_edits_profile_and_change_is_audited(client, db):
    from app.models import AuditLog
    token = _register(client).json()["dev_verify_token"]
    headers = {"Authorization": f"Bearer {_verify(client, token).json()['access_token']}"}
    r = client.patch(f"{API}/me", headers=headers, json={"first_name": "ARUZHAN", "last_name": "kassymova", "language": "kz"})
    assert r.status_code == 200, r.text
    assert (r.json()["name"], r.json()["first_name"], r.json()["language"]) == ("Aruzhan Kassymova", "Aruzhan", "kz")
    entry = db.query(AuditLog).filter_by(entity="user", action="update").order_by(AuditLog.id.desc()).first()
    assert entry.old["name"] == "Aruzhan Sultanova" and entry.new["name"] == "Aruzhan Kassymova"
    assert client.patch(f"{API}/me", headers=headers, json={"first_name": "Only"}).status_code == 422
    assert client.patch(f"{API}/me", headers=headers, json={"first_name": "A1", "last_name": "B"}).status_code == 422
    assert client.patch(f"{API}/me", headers=headers, json={"email": "x@sdu.edu.kz"}).json()["email"] == EMAIL


def test_staff_can_change_language_but_not_name(client, db):
    from tests.conftest import login
    headers = login(client, "agent1.it@qoldau.edu.kz")
    assert client.patch(f"{API}/me", headers=headers, json={"language": "ru"}).json()["language"] == "ru"
    assert client.patch(f"{API}/me", headers=headers, json={"first_name": "New", "last_name": "Name"}).status_code == 403
