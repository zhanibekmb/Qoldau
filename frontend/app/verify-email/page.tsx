"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import campus from "@/assets/sdu-campus.jpeg";
import { Logo } from "@/components/Logo";
import { Button, FieldError, Input, Label } from "@/components/ui";
import { checkName, NameFields, type NameValue } from "@/components/NameFields";
import { api, ApiError } from "@/lib/api";
import { homeFor, useAuth } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";

/** Step 2 of student sign-up: the link from the SDU mailbox proves ownership, then the student sets a password. */
function VerifyEmailForm() {
  const { verifyEmail } = useAuth();
  const { t } = useI18n();
  const router = useRouter();
  const token = useSearchParams().get("token") ?? "";
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [email, setEmail] = useState("");
  const [name, setName] = useState<NameValue>({ first: "", last: "" });
  const [nameError, setNameError] = useState("");

  // Show the name from registration so the student can check and correct it before activating.
  useEffect(() => {
    if (!token) return;
    api<{ email: string; first_name: string; last_name: string }>("/auth/verify-email/info", {
      method: "POST", json: { token },
    }).then((info) => {
      setEmail(info.email);
      setName({ first: info.first_name, last: info.last_name });
    }).catch(() => setError(t("auth.verifyInvalid")));
  }, [token, t]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setNameError("");
    if (!token) { setError(t("auth.verifyInvalid")); return; }
    const checked = checkName(name);
    if (!checked) {
      setNameError(t("auth.nameInvalid"));
      document.getElementById("verify-name-first")?.focus();
      return;
    }
    setName(checked);
    if (password !== confirmation) {
      setError(t("pilot.passwordMismatch"));
      document.getElementById("verify-confirm")?.focus();
      return;
    }
    setBusy(true);
    try {
      const user = await verifyEmail(token, password, { first_name: checked.first, last_name: checked.last });
      router.replace(homeFor(user.role));
    } catch (err) {
      setError(err instanceof ApiError && err.status === 429 ? t("pilot.tryLater") : t("auth.verifyInvalid"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section aria-labelledby="verify-title" className="w-full max-w-[26rem] rounded-2xl border border-border bg-surface px-5 py-6 text-text sm:px-8 sm:py-8">
      <div className="flex items-center justify-between">
        <Link href="/login" className="inline-flex min-h-11 items-center text-sm font-medium text-muted hover:text-text">{t("auth.backToLogin")}</Link>
        <Link href="/" aria-label="Qoldau — home" className="inline-flex min-h-11 items-center"><Logo /></Link>
      </div>
      <h1 id="verify-title" className="display-type mt-5 text-[2rem] leading-tight font-semibold tracking-[-0.045em]">{t("auth.verifyTitle")}</h1>
      <p className="mt-2 text-sm leading-relaxed text-muted">{t("auth.verifyHelp")}</p>
      <form onSubmit={submit} className="mt-6 space-y-4">
        {email && <div className="rounded-md border border-border bg-surface-2 p-3 text-sm">
          <p className="font-medium">{t("auth.checkName")}</p>
          <p className="mt-0.5 text-muted">{email}</p>
        </div>}
        <NameFields idPrefix="verify-name" value={name} onChange={(v) => { setName(v); setNameError(""); }} error={nameError} />
        <div>
          <Label htmlFor="verify-password">{t("auth.password")}</Label>
          <Input id="verify-password" type="password" autoComplete="new-password" required minLength={12} maxLength={72}
            aria-describedby="verify-password-hint" value={password} onChange={(e) => setPassword(e.target.value)} />
          <p id="verify-password-hint" className="mt-1 text-xs text-muted">{t("auth.passwordHint")}</p>
        </div>
        <div>
          <Label htmlFor="verify-confirm">{t("auth.passwordConfirm")}</Label>
          <Input id="verify-confirm" type="password" autoComplete="new-password" required
            value={confirmation} onChange={(e) => setConfirmation(e.target.value)} />
        </div>
        <FieldError>{error}</FieldError>
        <Button type="submit" className="w-full" loading={busy}>{t("auth.verifySubmit")}</Button>
      </form>
    </section>
  );
}

export default function VerifyEmailPage() {
  return (
    <main className="relative isolate grid min-h-svh place-items-center bg-landing-field px-4 py-8 sm:py-10">
      <Image src={campus} alt="" fill preload unoptimized className="-z-20 object-cover object-center" />
      <div aria-hidden className="absolute inset-0 -z-10 dark:bg-black/25" />
      <Suspense>
        <VerifyEmailForm />
      </Suspense>
    </main>
  );
}
