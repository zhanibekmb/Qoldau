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
import { homeFor, SDU_STUDENT_EMAIL, useAuth } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";
import type { Lang } from "@/lib/types";

function RegisterForm() {
  const { register, user } = useAuth();
  const { t, lang, setLang } = useI18n();
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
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
    const mail = email.trim().toLowerCase();
    if (!SDU_STUDENT_EMAIL.test(mail)) {
      setEmailError(t("auth.sduEmailInvalid"));
      document.getElementById("register-email")?.focus();
      return;
    }
    if (password !== confirmation) {
      setError(t("pilot.passwordMismatch"));
      document.getElementById("register-confirm")?.focus();
      return;
    }
    setBusy(true);
    try {
      await register({ name: name.trim(), email: mail, password, language: lang });
    } catch (err) {
      const status = err instanceof ApiError ? err.status : 0;
      if (status === 409) setEmailError(t("auth.emailTaken"));
      else if (status === 429) setError(t("pilot.tryLater"));
      else setError(t("auth.registerError"));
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
        <h1 id="register-title" className="display-type mt-5 text-[2rem] leading-tight font-semibold tracking-[-0.045em]">{t("auth.registerTitle")}</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted">{t("auth.registerHelp")}</p>
      </div>
      <form onSubmit={submit} className="mt-6 space-y-4" noValidate>
        <div>
          <Label htmlFor="register-name">{t("auth.fullName")}</Label>
          <Input id="register-name" autoComplete="name" required minLength={2} maxLength={120}
            value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <div>
          <Label htmlFor="register-email">{t("auth.sduEmail")}</Label>
          <Input id="register-email" type="email" autoComplete="username" inputMode="email" required maxLength={160}
            placeholder="240103201@sdu.edu.kz" invalid={!!emailError}
            aria-describedby="register-email-hint register-email-error"
            value={email} onChange={(e) => { setEmail(e.target.value); setEmailError(""); }} />
          <p id="register-email-hint" className="mt-1 text-xs text-muted">{t("auth.sduEmailHint")}</p>
          <FieldError id="register-email-error">{emailError}</FieldError>
        </div>
        <div>
          <Label htmlFor="register-password">{t("auth.password")}</Label>
          <Input id="register-password" type="password" autoComplete="new-password" required minLength={12} maxLength={72}
            aria-describedby="register-password-hint" value={password} onChange={(e) => setPassword(e.target.value)} />
          <p id="register-password-hint" className="mt-1 text-xs text-muted">{t("auth.passwordHint")}</p>
        </div>
        <div>
          <Label htmlFor="register-confirm">{t("auth.passwordConfirm")}</Label>
          <Input id="register-confirm" type="password" autoComplete="new-password" required
            value={confirmation} onChange={(e) => setConfirmation(e.target.value)} />
        </div>
        <FieldError>{error}</FieldError>
        <Button type="submit" className="w-full" loading={busy}
          disabled={name.trim().length < 2 || password.length < 12 || !email.trim() || !confirmation}>
          {t("auth.createAccount")}
        </Button>
      </form>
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
