"use client";

import { ArrowLeft } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import campus from "@/assets/sdu-campus.jpeg";
import { Logo } from "@/components/Logo";
import { Button, FieldError, Input, Label } from "@/components/ui";
import { ApiError } from "@/lib/api";
import { api } from "@/lib/api";
import { formatNamePart, homeFor, LATIN_NAME, SDU_STUDENT_EMAIL, useAuth, type RegisterResult } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";
import type { Lang } from "@/lib/types";

function RegisterForm() {
  const { register, user } = useAuth();
  const { t, lang, setLang } = useI18n();
  const router = useRouter();
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [nameError, setNameError] = useState("");
  const [badName, setBadName] = useState<"first" | "last" | null>(null);
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState<RegisterResult>();
  const [resent, setResent] = useState(false);
  const [emailError, setEmailError] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (user) router.replace(user.must_change_password ? "/login" : homeFor(user.role));
  }, [user, router]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setEmailError("");
    setNameError("");
    const first = formatNamePart(firstName);
    const last = formatNamePart(lastName);
    setFirstName(first);
    setLastName(last);
    if (!LATIN_NAME.test(first) || !LATIN_NAME.test(last)) {
      const field = LATIN_NAME.test(first) ? "last" : "first";
      setNameError(t("auth.nameInvalid"));
      setBadName(field);
      document.getElementById(`register-${field}`)?.focus();
      return;
    }
    const mail = email.trim().toLowerCase();
    if (!SDU_STUDENT_EMAIL.test(mail)) {
      setEmailError(t("auth.sduEmailInvalid"));
      document.getElementById("register-email")?.focus();
      return;
    }
    setBusy(true);
    try {
      setSent(await register({ first_name: first, last_name: last, email: mail, language: lang }));
      setResent(false);
    } catch (err) {
      const status = err instanceof ApiError ? err.status : 0;
      if (status === 409) setEmailError(t("auth.emailTaken"));
      else if (status === 429) setError(t("pilot.tryLater"));
      else setError(t("auth.registerError"));
    } finally {
      setBusy(false);
    }
  }

  async function resend() {
    if (!sent) return;
    setBusy(true);
    try {
      setSent({ ...sent, ...(await api<RegisterResult>("/auth/verify-email/resend", { method: "POST", json: { email: sent.email } })) });
      setResent(true);
    } catch {
      setError(t("auth.registerError"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section aria-labelledby="register-title" className="w-full max-w-[26rem] rounded-2xl border border-border bg-surface px-5 py-6 text-text sm:px-8 sm:py-8">
      <div className="text-center">
        <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center">
          <Link href="/login" className="inline-flex min-h-11 items-center gap-1.5 justify-self-start rounded-md text-sm font-medium text-muted hover:text-text">
            <ArrowLeft className="size-4 shrink-0" aria-hidden />
            {t("common.back")}
          </Link>
          <Link href="/" aria-label="Qoldau — home" className="inline-flex min-h-11 items-center">
            <Logo />
          </Link>
        </div>
        <h1 id="register-title" className="display-type mt-5 text-[2rem] leading-tight font-semibold tracking-[-0.045em]">{t(sent ? "auth.checkMailTitle" : "auth.registerTitle")}</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted">{sent ? t("auth.checkMail", { email: sent.email }) : t("auth.registerHelp")}</p>
      </div>
      {sent ? <div className="mt-6 space-y-3">
        {resent && <p role="status" className="rounded-md border border-border bg-surface-2 p-3 text-sm">{t("auth.resent")}</p>}
        {sent.dev_verify_token && <Link href={`/verify-email?token=${encodeURIComponent(sent.dev_verify_token)}`}
          className="block rounded-md border border-dashed border-border p-3 text-sm font-medium text-primary underline underline-offset-4">
          {t("auth.devLink")}
        </Link>}
        <FieldError>{error}</FieldError>
        <Button type="button" variant="secondary" className="w-full" loading={busy} onClick={resend}>{t("auth.resend")}</Button>
      </div> : <form onSubmit={submit} className="mt-6 space-y-4" noValidate>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <Label htmlFor="register-first">{t("auth.firstName")}</Label>
            <Input id="register-first" autoComplete="given-name" placeholder="Aigerim" lang="en" required maxLength={60} invalid={badName === "first"}
              aria-describedby="register-name-hint register-name-error"
              value={firstName} onBlur={() => setFirstName(formatNamePart(firstName))}
              onChange={(e) => { setFirstName(e.target.value); setNameError(""); setBadName(null); }} />
          </div>
          <div>
            <Label htmlFor="register-last">{t("auth.lastName")}</Label>
            <Input id="register-last" autoComplete="family-name" placeholder="Sultanova" lang="en" required maxLength={60} invalid={badName === "last"}
              aria-describedby="register-name-hint register-name-error"
              value={lastName} onBlur={() => setLastName(formatNamePart(lastName))}
              onChange={(e) => { setLastName(e.target.value); setNameError(""); setBadName(null); }} />
          </div>
          <p id="register-name-hint" className="-mt-2 text-xs text-muted sm:col-span-2">{t("auth.nameHint")}</p>
          {nameError && <div className="-mt-3 sm:col-span-2"><FieldError id="register-name-error">{nameError}</FieldError></div>}
        </div>
        <div>
          <Label htmlFor="register-email">{t("auth.sduEmail")}</Label>
          <Input id="register-email" type="email" autoComplete="username" inputMode="email" required maxLength={160}
            placeholder="230107001@sdu.edu.kz" invalid={!!emailError}
            aria-describedby="register-email-hint register-email-error"
            value={email} onChange={(e) => { setEmail(e.target.value); setEmailError(""); }} />
          <p id="register-email-hint" className="mt-1 text-xs text-muted">{t("auth.sduEmailHint")}</p>
          <FieldError id="register-email-error">{emailError}</FieldError>
        </div>
        <FieldError>{error}</FieldError>
        <Button type="submit" className="w-full" loading={busy}
          disabled={!firstName.trim() || !lastName.trim() || !email.trim()}>
          {t("auth.createAccount")}
        </Button>
      </form>}
      <p className="mt-4 text-center text-sm text-muted">
        {t("auth.haveAccount")}{" "}
        <Link href="/login" className="font-medium text-primary underline underline-offset-4">{t("auth.login")}</Link>
      </p>
      <div className="mt-3 flex justify-center gap-1" role="group" aria-label={t("common.language")}>
        {(["kz", "ru", "en"] as Lang[]).map((l) => (
          <Button key={l} type="button" size="sm" variant="ghost" aria-pressed={l === lang} className={l === lang ? "text-text" : "font-normal text-muted"} onClick={() => setLang(l)}>
            {l.toUpperCase()}
          </Button>
        ))}
      </div>
    </section>
  );
}

export default function RegisterPage() {
  return (
    <main className="relative isolate grid min-h-svh place-items-center bg-landing-field px-4 py-8 sm:py-10">
      <Image src={campus} alt="" fill preload unoptimized className="-z-20 object-cover object-center" />
      <div aria-hidden className="absolute inset-0 -z-10 dark:bg-black/25" />
      <RegisterForm />
    </main>
  );
}
