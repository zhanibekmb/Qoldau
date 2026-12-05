"use client";

import { ArrowRight, ChevronDown, Clock, LayoutDashboard, Mail, Moon, Sun } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import campus from "@/assets/sdu-campus.jpeg";
import { PriorityBadge } from "@/components/badges";
import { RouteDemo } from "@/components/landing/RouteDemo";
import { Logo } from "@/components/Logo";
import { homeFor, useAuth } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";
import { LANDING } from "@/lib/landing-copy";
import { usePublicService } from "@/lib/public-service";
import { useTheme } from "@/lib/theme";
import type { Lang } from "@/lib/types";

const wrap = "mx-auto max-w-6xl px-4 sm:px-6";
/** Buttons placed on the navy campus photo and the navy closing band. */
const onNavyBtn =
  "inline-flex min-h-12 items-center justify-center gap-2 rounded-md bg-white px-6 font-semibold text-sdu-navy transition-colors hover:bg-white/90";
const onNavyGhost =
  "inline-flex min-h-12 items-center justify-center rounded-md border border-white/40 px-6 font-semibold text-white transition-colors hover:bg-white/10";

function LangToggle() {
  const { lang, setLang, t } = useI18n();
  const languages: Lang[] = ["kz", "ru", "en"];
  return (
    <>
      <div role="group" aria-label={t("common.language")} className="hidden sm:flex">
        {languages.map((l) => (
          <button
            key={l}
            type="button"
            onClick={() => setLang(l)}
            aria-pressed={lang === l}
            className={`min-h-11 min-w-11 rounded-md px-1.5 text-sm transition-colors ${
              lang === l ? "font-bold text-primary" : "text-muted hover:bg-surface-2 hover:text-text"
            }`}
          >
            {l.toUpperCase()}
          </button>
        ))}
      </div>
      <select
        aria-label={t("common.language")}
        value={lang}
        onChange={(e) => setLang(e.target.value as Lang)}
        className="h-11 w-12 rounded-md bg-surface px-1 text-sm font-semibold sm:hidden"
      >
        {languages.map((l) => <option key={l} value={l}>{l.toUpperCase()}</option>)}
      </select>
    </>
  );
}

function SectionHead({ eyebrow, title, sub }: { eyebrow: string; title: string; sub?: string }) {
  return (
    <div className="max-w-2xl">
      <p className="text-sm font-semibold tracking-wide text-primary uppercase">{eyebrow}</p>
      <h2 className="display-type mt-2 text-3xl font-bold tracking-tight sm:text-4xl">{title}</h2>
      <span className="mt-4 block h-1 w-12 rounded-full bg-primary" aria-hidden />
      {sub && <p className="mt-4 text-lg leading-relaxed text-muted">{sub}</p>}
    </div>
  );
}

export default function Landing() {
  const { lang, t } = useI18n();
  const { user } = useAuth();
  const { theme, toggle } = useTheme();
  const service = usePublicService();
  const c = LANDING[lang];
  const number = new Intl.NumberFormat(lang === "kz" ? "kk" : lang);
  const hours = (value: number) => `${number.format(value)} ${c.sla.hourShort}`;
  const faq = [{ q: t("pilot.access"), a: t("pilot.accessHelp") }, ...c.faq.items];
  if (service) {
    faq.push({ q: t("pilot.filesQuestion"), a: service.attachments_enabled ?
      t("pilot.fileRules", { n: service.max_upload_mb }) : t("pilot.filesDisabled") });
  }

  const submitHref = user ? (user.role === "student" ? "/requests/new" : homeFor(user.role)) : "/login?next=/requests/new";
  const portalHref = user ? homeFor(user.role) : "/login";

  return (
    <div className="min-h-screen bg-bg">
      <a href="#main" className="sr-only z-50 rounded-md bg-surface px-4 py-3 font-semibold focus:not-sr-only focus:fixed focus:left-4 focus:top-4">
        {c.nav.skip}
      </a>

      <header className="sticky top-0 z-40 border-b border-border bg-surface/95 backdrop-blur">
        <div className={`${wrap} flex h-16 items-center gap-2 sm:gap-6`}>
          <Link href="/" aria-label="Qoldau — SDU University" className="flex shrink-0">
            <span className="sm:hidden"><Logo compact /></span>
            <span className="hidden sm:block"><Logo /></span>
          </Link>
          <nav aria-label="Sections" className="hidden items-center gap-1 text-[15px] lg:flex">
            {[
              ["#how", c.nav.how],
              ["#offices", c.nav.offices],
              ["#sla", c.nav.sla],
              ["#faq", c.nav.faq],
            ].map(([href, label]) => (
              <a key={href} href={href} className="rounded-md px-3 py-2 font-medium text-muted hover:bg-surface-2 hover:text-text">
                {label}
              </a>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-1">
            <LangToggle />
            <button type="button" onClick={toggle} aria-label={t("common.theme")} className="grid h-11 w-11 shrink-0 place-items-center rounded-md text-muted hover:bg-surface-2 hover:text-text">
              {theme === "dark" ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
            </button>
            <Link
              href={portalHref}
              aria-label={user ? c.nav.openPortal : c.nav.signIn}
              className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-md bg-primary px-2.5 text-sm font-semibold text-primary-fg hover:bg-primary/90 sm:px-4"
            >
              {user ? (
                <>
                  <LayoutDashboard className="size-4 sm:hidden" aria-hidden />
                  <span className="hidden sm:inline">{c.nav.openPortal}</span>
                </>
              ) : c.nav.signIn}
            </Link>
          </div>
        </div>
      </header>

      <main id="main">
        {/* Hero: SDU campus under a navy wash */}
        <section className="relative isolate overflow-hidden bg-sdu-navy text-white">
          <Image src={campus} alt="" fill preload unoptimized className="-z-20 object-cover object-[center_40%]" />
          <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-r from-sdu-navy-deep via-sdu-navy/92 to-sdu-navy/55" />
          <div className={`${wrap} grid items-center gap-8 pt-12 pb-24 sm:pt-16 md:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] lg:gap-14 lg:pt-20 lg:pb-32`}>
            <div className="min-w-0">
              <p className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-sm font-medium text-white/90 ring-1 ring-white/20">
                {c.hero.eyebrow}
              </p>
              <h1 className="display-type mt-5 text-[clamp(2rem,7.6vw,3.25rem)] leading-[1.05] font-bold tracking-[-0.035em] md:text-[clamp(2.25rem,4.2vw,3.5rem)]">
                <span className="block">{c.hero.title1}</span>{" "}
                <span className="block text-sdu-sky">{c.hero.title2}</span>
              </h1>
              <p className="mt-5 max-w-lg text-base leading-relaxed text-white/80 lg:text-lg">{c.hero.sub}</p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link href={submitHref} className={onNavyBtn}>
                  {user && user.role !== "student" ? c.nav.openPortal : c.hero.ctaStudent}
                  <ArrowRight className="size-4" aria-hidden />
                </Link>
                <a href="#how" className={onNavyGhost}>{c.hero.ctaSecondary}</a>
              </div>
            </div>
            <div className="min-w-0 shadow-2xl shadow-black/30">
              <RouteDemo copy={c.demo} offices={c.offices.units} lang={lang} />
            </div>
          </div>
        </section>

        {/* Key figures, lifted over the hero edge */}
        <section aria-label={c.hero.eyebrow} className={`${wrap} relative z-10 -mt-12`}>
          <dl className="grid grid-cols-2 overflow-hidden rounded-xl border border-border bg-surface shadow-lg shadow-black/5 lg:grid-cols-4">
            {c.stats.map((s, i) => (
              <div key={s.label} className={`flex flex-col px-5 py-6 sm:px-7 ${i % 2 ? "border-l border-border" : ""} ${i > 1 ? "border-t border-border lg:border-t-0 lg:border-l" : ""}`}>
                <dt className="order-2 mt-1 text-sm text-muted">{s.label}</dt>
                <dd className="order-1 text-3xl font-bold tracking-tight text-primary tabular-nums sm:text-4xl">{s.value}</dd>
              </div>
            ))}
          </dl>
        </section>

        {/* How it works */}
        <section id="how" className="scroll-mt-16">
          <div className={`${wrap} py-20`}>
            <SectionHead eyebrow={c.nav.how} title={c.how.title} sub={c.how.sub} />
            <ol className="relative mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              <span aria-hidden className="absolute top-6 right-[12%] left-[12%] hidden h-px bg-border lg:block" />
              {c.how.steps.map((s, i) => (
                <li key={s.title} className="relative rounded-xl border border-border bg-surface p-6 transition-shadow hover:shadow-md">
                  <span className="grid size-12 place-items-center rounded-full bg-primary text-lg font-bold text-primary-fg tabular-nums ring-4 ring-bg" aria-hidden>
                    {i + 1}
                  </span>
                  <h3 className="mt-5 text-lg font-semibold">{s.title}</h3>
                  <p className="mt-2 leading-relaxed text-muted">{s.body}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Offices */}
        <section id="offices" className="scroll-mt-16 border-y border-border bg-surface">
          <div className={`${wrap} py-20`}>
            <SectionHead eyebrow={c.nav.offices} title={c.offices.title} sub={c.offices.sub} />
            {service?.offices.length ? <dl className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {service.offices.map((u) => (
                <div key={u.id} className="rounded-xl border border-border border-l-4 border-l-primary bg-bg p-5">
                  <dt className="flex flex-wrap items-center gap-2 font-semibold">
                    {u.name}
                    {u.is_triage && <span className="rounded-full bg-primary-soft px-2 py-0.5 text-xs font-medium text-primary">{t("nav.triage")}</span>}
                  </dt>
                  <dd className="mt-3 space-y-1.5 break-words text-sm text-muted">
                    {u.working_hours && <p className="flex items-center gap-2"><Clock className="size-4 shrink-0" aria-hidden />{u.working_hours}</p>}
                    {u.email && <p className="flex items-center gap-2"><Mail className="size-4 shrink-0" aria-hidden /><a className="text-primary underline-offset-2 hover:underline" href={`mailto:${u.email}`}>{u.email}</a></p>}
                  </dd>
                </div>
              ))}
            </dl> : <p className="mt-6 text-muted">{t("pilot.officesPending")}</p>}
          </div>
        </section>

        {/* Response times */}
        <section id="sla" className="scroll-mt-16">
          <div className={`${wrap} py-20`}>
            <SectionHead eyebrow={c.nav.sla} title={c.sla.title} sub={c.sla.sub} />
            {service?.sla.length ? <>
              <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {service.sla.map((r) => (
                  <li key={r.priority} className="rounded-xl border border-border bg-surface p-5">
                    <PriorityBadge priority={r.priority} />
                    <dl className="mt-5 grid grid-cols-2 gap-3 tabular-nums">
                      <div><dt className="text-sm text-muted">{c.sla.first}</dt><dd className="mt-0.5 text-2xl font-bold">{hours(r.first_response_hours)}</dd></div>
                      <div><dt className="text-sm text-muted">{c.sla.resolve}</dt><dd className="mt-0.5 text-2xl font-bold">{hours(r.resolution_hours)}</dd></div>
                    </dl>
                    <p className="mt-4 border-t border-border pt-3 text-xs text-muted">{t(r.use_working_hours ? "pilot.workingHours" : "pilot.calendarHours")}</p>
                  </li>
                ))}
              </ul>
              <p className="mt-5 text-sm text-muted">{c.sla.pausedNote}</p>
            </> : <p className="mt-6 text-muted">{t("pilot.slaPending")}</p>}
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="scroll-mt-16 border-t border-border bg-surface">
          <div className={`${wrap} grid gap-10 py-20 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]`}>
            <SectionHead eyebrow={c.nav.faq} title={c.faq.title} />
            <div className="space-y-3">
              {faq.map((f) => (
                <details key={f.q} className="group rounded-xl border border-border bg-bg open:bg-surface open:shadow-sm">
                  <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 px-5 py-3 text-base font-semibold sm:text-lg [&::-webkit-details-marker]:hidden">
                    {f.q}
                    <ChevronDown className="h-5 w-5 shrink-0 text-primary transition-transform group-open:rotate-180" aria-hidden />
                  </summary>
                  <p className="px-5 pb-5 leading-relaxed text-muted">{f.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* Closing action */}
        <section className="bg-sdu-navy text-white">
          <div className={`${wrap} flex flex-col items-start gap-6 py-16 md:flex-row md:items-center md:justify-between`}>
            <div>
              <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">{c.cta.title}</h2>
              <p className="mt-2 text-lg text-white/75">{c.cta.body}</p>
            </div>
            <Link href={submitHref} className={`${onNavyBtn} shrink-0`}>
              {c.cta.button}
              <ArrowRight className="size-4" aria-hidden />
            </Link>
          </div>
        </section>
      </main>

      <footer className="border-t border-border bg-surface">
        <div className={`${wrap} flex flex-col gap-4 py-10 text-sm text-muted md:flex-row md:items-center md:justify-between`}>
          <Logo />
          <p className="max-w-md">{c.footer.about}</p>
          {(service?.privacy_url || service?.data_contact) && <div className="flex flex-col gap-2">
            {service?.privacy_url && <a className="underline" href={service.privacy_url}>{t("pilot.dataInfo")}</a>}
            {service?.data_contact && <a className="underline" href={`mailto:${service.data_contact}`}>{t("pilot.dataContact")}</a>}
          </div>}
          <p>© {c.footer.rights}</p>
        </div>
      </footer>
    </div>
  );
}
