"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import campus from "@/assets/sdu-campus.jpeg";
import { Logo } from "@/components/Logo";
import { Button, FieldError, Input, Label } from "@/components/ui";
import { ApiError } from "@/lib/api";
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

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!token) { setError(t("auth.verifyInvalid")); return; }
    if (password !== confirmation) {
      setError(t("pilot.passwordMismatch"));
      document.getElementById("verify-confirm")?.focus();
      return;
    }
    setBusy(true);
    try {
      const user = await verifyEmail(token, password);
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
