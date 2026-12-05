"use client";

import { ArrowRight, LayoutDashboard, Plus } from "lucide-react";
import Link from "next/link";
import { PriorityBadge } from "@/components/badges";
import { RouteDemo } from "@/components/landing/RouteDemo";
import { Logo } from "@/components/Logo";
import { homeFor, useAuth } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";
import { LANDING } from "@/lib/landing-copy";
import { usePublicService } from "@/lib/public-service";
import type { Lang } from "@/lib/types";

const wrap = "mx-auto max-w-[1200px] px-5 sm:px-8";
const primaryBtn =
  "inline-flex min-h-12 items-center justify-center gap-2 rounded-lg bg-white px-6 text-[15px] font-medium text-black transition-colors hover:bg-cloud/85";
const ghostBtn =
  "inline-flex min-h-12 items-center justify-center rounded-lg border border-white/15 px-6 text-[15px] text-cloud transition-colors hover:bg-steel";
/** Colour panels for the four steps — the only saturated surfaces on the page. */
const STEP_TILES = ["bg-iris", "bg-orchid", "bg-periwinkle", "bg-iris-pale"];

function LangToggle() {
  const { lang, setLang, t } = useI18n();
  const languages: Lang[] = ["kz", "ru", "en"];
  return (
    <>
      <div role="group" aria-label={t("common.language")} className="hidden rounded-lg border border-white/10 p-0.5 sm:flex">
        {languages.map((l) => (
          <button
            key={l}
            type="button"
            onClick={() => setLang(l)}
            aria-pressed={lang === l}
            className={`min-h-10 min-w-10 rounded-md px-1.5 font-mono text-xs tracking-[0.12em] transition-colors ${
              lang === l ? "bg-graphite text-white" : "text-ash hover:text-white"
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
        className="h-11 w-14 rounded-lg border border-white/10 bg-obsidian px-1 font-mono text-xs text-cloud sm:hidden"
      >
        {languages.map((l) => <option key={l} value={l}>{l.toUpperCase()}</option>)}
      </select>
    </>
  );
}

function SectionHead({ index, label, title, sub }: { index: string; label: string; title: string; sub?: string }) {
  return (
    <div className="max-w-3xl">
      <p className="mono-label text-ash">
        <span className="text-cyan-signal">{index}</span> — {label}
      </p>
      <h2 className="serif-display mt-5 text-[clamp(2.25rem,5vw,3.5rem)] leading-[0.98] text-cloud">{title}</h2>
      {sub && <p className="mt-5 max-w-2xl text-lg leading-relaxed font-light text-ash">{sub}</p>}
    </div>
  );
}

export default function Landing() {
  const { lang, t } = useI18n();
  const { user } = useAuth();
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
    <div className="landing dark min-h-screen font-sans">
      <a href="#main" className="sr-only z-50 rounded-lg bg-white px-4 py-3 font-medium text-black focus:not-sr-only focus:fixed focus:left-4 focus:top-4">
        {c.nav.skip}
      </a>

      <header className="sticky top-0 z-40 border-b border-white/[0.06] bg-obsidian/80 backdrop-blur-md">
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
              <a key={href} href={href} className="rounded-lg px-3 py-2 text-ash transition-colors hover:text-white">
                {label}
              </a>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-2">
            <LangToggle />
            <Link
              href={portalHref}
              aria-label={user ? c.nav.openPortal : c.nav.signIn}
              className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-lg bg-white px-3 text-sm font-medium text-black transition-colors hover:bg-cloud/85 sm:px-4"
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
        {/* Hero */}
        <section className="landing-glow relative overflow-hidden">
          <div className={`${wrap} pt-14 pb-20 sm:pt-20 lg:pb-28`}>
            <p className="mono-label text-ash">
              <span className="mr-2 inline-block size-1.5 translate-y-[-1px] rounded-full bg-cyan-signal align-middle" aria-hidden />
              {c.hero.eyebrow}
            </p>
            <h1 className="serif-display mt-6 max-w-5xl text-[clamp(2.75rem,9vw,6rem)] leading-[0.92] text-cloud">
              <span className="block">{c.hero.title1}</span>{" "}
              <span className="block text-ash">{c.hero.title2}</span>
            </h1>
            <div className="mt-12 grid items-end gap-12 lg:mt-16 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16">
              <div className="min-w-0">
                <p className="max-w-md text-lg leading-relaxed font-light text-ash">{c.hero.sub}</p>
                <div className="mt-8 flex flex-wrap gap-3">
                  <Link href={submitHref} className={primaryBtn}>
                    {user && user.role !== "student" ? c.nav.openPortal : c.hero.ctaStudent}
                    <ArrowRight className="size-4" aria-hidden />
                  </Link>
                  <a href="#how" className={ghostBtn}>{c.hero.ctaSecondary}</a>
                </div>
              </div>
              <RouteDemo copy={c.demo} offices={c.offices.units} lang={lang} />
            </div>
          </div>
        </section>

        {/* Key figures */}
        <section aria-label={c.hero.eyebrow} className="border-y border-white/[0.06] bg-abyss">
          <dl className={`${wrap} grid grid-cols-2 lg:grid-cols-4`}>
            {c.stats.map((s, i) => (
              <div key={s.label} className={`flex flex-col py-8 sm:py-10 ${i % 2 ? "pl-5 sm:pl-8" : ""} ${i > 0 ? "lg:border-l lg:border-white/[0.06] lg:pl-8" : ""} ${i % 2 ? "border-l border-white/[0.06]" : ""} ${i > 1 ? "border-t border-white/[0.06] lg:border-t-0" : ""}`}>
                <dt className="mono-label order-2 mt-2 text-ash">{s.label}</dt>
                <dd className="serif-display order-1 text-[clamp(2.5rem,5vw,3.5rem)] leading-none text-cloud">{s.value}</dd>
              </div>
            ))}
          </dl>
        </section>

        {/* How it works */}
        <section id="how" className="scroll-mt-16">
          <div className={`${wrap} py-24 lg:py-32`}>
            <SectionHead index="01" label={c.nav.how} title={c.how.title} sub={c.how.sub} />
            <ol className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {c.how.steps.map((s, i) => (
                <li key={s.title} className={`${STEP_TILES[i % STEP_TILES.length]} flex flex-col rounded-[30px] sm:min-h-80 p-7 text-black`}>
                  <span className="font-mono text-xs font-medium tracking-[0.18em] text-black/60" aria-hidden>
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <h3 className="serif-display mt-10 text-[1.875rem] sm:mt-20 leading-[1.02]">{s.title}</h3>
                  <p className="mt-4 text-[15px] leading-relaxed text-black/75">{s.body}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Offices */}
        <section id="offices" className="scroll-mt-16 border-t border-white/[0.06] bg-abyss">
          <div className={`${wrap} py-24 lg:py-32`}>
            <SectionHead index="02" label={c.nav.offices} title={c.offices.title} sub={c.offices.sub} />
            {service?.offices.length ? <dl className="mt-14 grid gap-px overflow-hidden rounded-2xl border border-white/[0.06] bg-white/[0.06] sm:grid-cols-2 lg:grid-cols-3">
              {service.offices.map((u) => (
                <div key={u.id} className="bg-abyss p-7 transition-colors hover:bg-[#141516]">
                  <dt className="text-lg text-cloud">{u.name}</dt>
                  <dd className="mt-3 space-y-1 break-words text-sm text-ash">
                    {u.is_triage && <p className="mono-label text-iris">{t("nav.triage")}</p>}
                    {u.working_hours && <p className="font-mono text-xs text-fog">{u.working_hours}</p>}
                    {u.email && <a className="text-cloud/80 underline decoration-white/25 underline-offset-4 hover:decoration-white" href={`mailto:${u.email}`}>{u.email}</a>}
                  </dd>
                </div>
              ))}
            </dl> : <p className="mt-8 text-ash">{t("pilot.officesPending")}</p>}
          </div>
        </section>

        {/* Response times */}
        <section id="sla" className="scroll-mt-16 border-t border-white/[0.06]">
          <div className={`${wrap} py-24 lg:py-32`}>
            <SectionHead index="03" label={c.nav.sla} title={c.sla.title} sub={c.sla.sub} />
            {service?.sla.length ? <>
              <ul className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {service.sla.map((r) => {
                  const max = Math.max(...service.sla.map((x) => x.resolution_hours), 1);
                  return (
                    <li key={r.priority} className="flex flex-col rounded-2xl border border-white/[0.06] bg-graphite/60 p-6">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <PriorityBadge priority={r.priority} />
                        <span className="mono-label text-fog">{t(r.use_working_hours ? "pilot.workingHours" : "pilot.calendarHours")}</span>
                      </div>
                      <dl className="mt-8 grid grid-cols-2 gap-4 tabular-nums">
                        <div><dt className="mono-label text-ash">{c.sla.first}</dt><dd className="serif-display mt-1 text-3xl text-cloud">{hours(r.first_response_hours)}</dd></div>
                        <div><dt className="mono-label text-ash">{c.sla.resolve}</dt><dd className="serif-display mt-1 text-3xl text-cloud">{hours(r.resolution_hours)}</dd></div>
                      </dl>
                      <div className="mt-6 h-1 overflow-hidden rounded-full bg-white/[0.06]" aria-hidden>
                        <div className="h-full rounded-full bg-gradient-to-r from-cyan-signal to-iris" style={{ width: `${Math.max(6, (r.resolution_hours / max) * 100)}%` }} />
                      </div>
                    </li>
                  );
                })}
              </ul>
              <p className="mt-6 font-mono text-xs tracking-wide text-fog">{c.sla.pausedNote}</p>
            </> : <p className="mt-8 text-ash">{t("pilot.slaPending")}</p>}
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="scroll-mt-16 border-t border-white/[0.06] bg-abyss">
          <div className={`${wrap} grid gap-12 py-24 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)] lg:py-32`}>
            <SectionHead index="04" label={c.nav.faq} title={c.faq.title} />
            <div className="divide-y divide-white/10 border-y border-white/10">
              {faq.map((f) => (
                <details key={f.q} className="group">
                  <summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-6 py-5 text-lg text-cloud [&::-webkit-details-marker]:hidden">
                    {f.q}
                    <Plus className="h-5 w-5 shrink-0 text-ash transition-transform duration-200 group-open:rotate-45" aria-hidden />
                  </summary>
                  <p className="max-w-2xl pb-6 pr-8 leading-relaxed font-light text-ash">{f.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* Closing action */}
        <section className={`${wrap} pb-24 lg:pb-32`}>
          <div className="relative overflow-hidden rounded-[30px] bg-iris-deep px-7 py-16 sm:px-14 sm:py-20">
            <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(70%_90%_at_100%_0%,rgb(221_144_216/0.45),transparent_60%),radial-gradient(60%_80%_at_0%_100%,rgb(0_179_221/0.25),transparent_60%)]" aria-hidden />
            <div className="relative flex flex-col items-start gap-8 md:flex-row md:items-end md:justify-between">
              <div className="max-w-2xl">
                <h2 className="serif-display text-[clamp(2.25rem,5vw,3.75rem)] leading-[0.98] text-white">{c.cta.title}</h2>
                <p className="mt-4 text-lg font-light text-white/75">{c.cta.body}</p>
              </div>
              <Link href={submitHref} className={`${primaryBtn} shrink-0`}>
                {c.cta.button}
                <ArrowRight className="size-4" aria-hidden />
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-white/[0.06] bg-abyss">
        <div className={`${wrap} grid gap-8 py-14 text-sm text-ash md:grid-cols-[auto_1fr_auto] md:items-start md:gap-14`}>
          <Logo />
          <p className="max-w-md leading-relaxed">{c.footer.about}</p>
          <div className="flex flex-col gap-2 md:items-end">
            {service?.privacy_url && <a className="underline decoration-white/25 underline-offset-4 hover:text-white" href={service.privacy_url}>{t("pilot.dataInfo")}</a>}
            {service?.data_contact && <a className="underline decoration-white/25 underline-offset-4 hover:text-white" href={`mailto:${service.data_contact}`}>{t("pilot.dataContact")}</a>}
            <p className="mono-label text-fog">© {c.footer.rights}</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
