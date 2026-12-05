from app.config import get_settings
from app.models import User

API = "/api/v1/auth"
GOOD = {"name": "Aruzhan Student", "email": "240103201@sdu.edu.kz", "password": "Strong-pass-123", "language": "ru"}


def test_student_registers_with_sdu_email_and_gets_a_session(client, db):
    r = client.post(f"{API}/register", json={**GOOD, "email": " 240103201@SDU.edu.kz "})
    assert r.status_code == 201, r.text
    me = client.get(f"{API}/me", headers={"Authorization": f"Bearer {r.json()['access_token']}"}).json()
    assert me["email"] == "240103201@sdu.edu.kz"
    assert me["role"] == "student" and me["language"] == "ru" and not me["must_change_password"]
    login = client.post(f"{API}/login", json={"email": GOOD["email"], "password": GOOD["password"]})
    assert login.status_code == 200


def test_registration_rejects_non_student_sdu_addresses(client, db):
    for email in ["student@gmail.com", "240103201@sdu.edu.kz.evil.com", "24010320@sdu.edu.kz",
                  "2401032011@sdu.edu.kz", "aruzhan@sdu.edu.kz", "240103201@mail.sdu.edu.kz", "240103201"]:
        r = client.post(f"{API}/register", json={**GOOD, "email": email})
        assert r.status_code == 422, email
    assert db.query(User).filter(User.email.like("%sdu.edu.kz%")).count() == 0


def test_registration_cannot_pick_role_or_reuse_email(client, db):
    r = client.post(f"{API}/register", json={**GOOD, "role": "admin", "unit_id": 1})
    assert r.status_code == 201
    user = db.query(User).filter_by(email=GOOD["email"]).one()
    assert user.role == "student" and user.unit_id is None
    again = client.post(f"{API}/register", json={**GOOD, "email": "240103201@sdu.edu.kz"})
    assert again.status_code == 409


def test_registration_validates_password_and_name(client, db):
    assert client.post(f"{API}/register", json={**GOOD, "password": "short"}).status_code == 422
    assert client.post(f"{API}/register", json={**GOOD, "name": "   "}).status_code == 422


def test_registration_is_rate_limited_per_ip(client, db, monkeypatch):
    settings = get_settings()
    monkeypatch.setattr(settings, "rate_limits_enabled", True)
    monkeypatch.setattr(settings, "rate_limit_register_per_hour", 2)
    codes = [client.post(f"{API}/register", json={**GOOD, "email": f"24010320{i}@sdu.edu.kz"}).status_code
             for i in range(3)]
    assert codes == [201, 201, 429]
