"use client";

import { useState } from "react";
import { checkName, NameFields, type NameValue } from "@/components/NameFields";
import { Button, Card, FieldError, Input, Label, Select } from "@/components/ui";
import { ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";
import type { Lang } from "@/lib/types";

/** Self-service profile: students fix their name, everyone picks a language and changes the password. */
export default function ProfilePage() {
  const { user, updateProfile, changePassword } = useAuth();
  const { t, setLang } = useI18n();
  const isStudent = user?.role === "student";
  const [split] = useState(() => (user?.name ?? "").split(" "));
  const [name, setName] = useState<NameValue>({
    first: user?.first_name ?? split[0] ?? "",
    last: user?.last_name ?? split.slice(1).join(" "),
  });
  const [language, setLanguage] = useState<Lang>(user?.language ?? "en");
  const [nameError, setNameError] = useState("");
  const [profileSaved, setProfileSaved] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);

  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [pwError, setPwError] = useState("");
  const [pwSaved, setPwSaved] = useState(false);
  const [savingPw, setSavingPw] = useState(false);

  if (!user) return null;

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    setNameError("");
    setProfileSaved(false);
    const data: { first_name?: string; last_name?: string; language: Lang } = { language };
    if (isStudent) {
      const checked = checkName(name);
      if (!checked) {
        setNameError(t("auth.nameInvalid"));
        document.getElementById("profile-name-first")?.focus();
        return;
      }
      setName(checked);
      data.first_name = checked.first;
      data.last_name = checked.last;
    }
    setSavingProfile(true);
    try {
      await updateProfile(data);
      setLang(language);
      setProfileSaved(true);
    } catch {
      setNameError(t("auth.registerError"));
    } finally {
      setSavingProfile(false);
    }
  }

  async function savePassword(e: React.FormEvent) {
    e.preventDefault();
    setPwError("");
    setPwSaved(false);
    if (next !== confirm) { setPwError(t("pilot.passwordMismatch")); return; }
    setSavingPw(true);
    try {
      await changePassword(current, next);
      setCurrent(""); setNext(""); setConfirm("");
      setPwSaved(true);
    } catch (err) {
      setPwError(err instanceof ApiError && err.status === 429 ? t("pilot.tryLater") : t("profile.passwordError"));
    } finally {
      setSavingPw(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <h1 className="text-2xl font-semibold">{t("profile.title")}</h1>

      <Card className="p-5">
        <form onSubmit={saveProfile} className="space-y-4">
          <h2 className="text-lg font-semibold">{t("profile.personal")}</h2>
          <div>
            <Label htmlFor="profile-email">{t("auth.email")}</Label>
            <Input id="profile-email" value={user.email} readOnly disabled aria-describedby="profile-email-hint" />
            <p id="profile-email-hint" className="mt-1 text-xs text-muted">{t("profile.emailLocked")}</p>
          </div>
          {isStudent ? (
            <NameFields idPrefix="profile-name" value={name} onChange={(v) => { setName(v); setNameError(""); setProfileSaved(false); }}
              error={nameError} />
          ) : (
            <div>
              <Label htmlFor="profile-staff-name">{t("profile.name")}</Label>
              <Input id="profile-staff-name" value={user.name} readOnly disabled aria-describedby="profile-staff-hint" />
              <p id="profile-staff-hint" className="mt-1 text-xs text-muted">{t("profile.staffName")}</p>
            </div>
          )}
          <div>
            <Label htmlFor="profile-language">{t("profile.language")}</Label>
            <Select id="profile-language" value={language} aria-describedby="profile-language-hint"
              onChange={(e) => { setLanguage(e.target.value as Lang); setProfileSaved(false); }}>
              <option value="kz">Қазақша</option>
              <option value="ru">Русский</option>
              <option value="en">English</option>
            </Select>
            <p id="profile-language-hint" className="mt-1 text-xs text-muted">{t("profile.languageHint")}</p>
          </div>
          {!isStudent && nameError && <FieldError>{nameError}</FieldError>}
          <div className="flex items-center gap-3">
            <Button type="submit" loading={savingProfile}>{t("common.save")}</Button>
            {profileSaved && <p role="status" className="text-sm text-muted">{t("common.saved")}</p>}
          </div>
        </form>
      </Card>

      <Card className="p-5">
        <form onSubmit={savePassword} className="space-y-4">
          <h2 className="text-lg font-semibold">{t("profile.password")}</h2>
          <input type="text" autoComplete="username" value={user.email} readOnly hidden />
          <div>
            <Label htmlFor="profile-current">{t("profile.currentPassword")}</Label>
            <Input id="profile-current" type="password" autoComplete="current-password" required
              value={current} onChange={(e) => setCurrent(e.target.value)} />
          </div>
          <div>
            <Label htmlFor="profile-new">{t("pilot.newPassword")}</Label>
            <Input id="profile-new" type="password" autoComplete="new-password" required minLength={12} maxLength={72}
              aria-describedby="profile-new-hint" value={next} onChange={(e) => setNext(e.target.value)} />
            <p id="profile-new-hint" className="mt-1 text-xs text-muted">{t("auth.passwordHint")}</p>
          </div>
          <div>
            <Label htmlFor="profile-confirm">{t("pilot.confirmPassword")}</Label>
            <Input id="profile-confirm" type="password" autoComplete="new-password" required
              value={confirm} onChange={(e) => setConfirm(e.target.value)} />
          </div>
          <FieldError>{pwError}</FieldError>
          <div className="flex items-center gap-3">
            <Button type="submit" variant="secondary" loading={savingPw}>{t("profile.changePassword")}</Button>
            {pwSaved && <p role="status" className="text-sm text-muted">{t("profile.passwordChanged")}</p>}
          </div>
        </form>
      </Card>
    </div>
  );
}
