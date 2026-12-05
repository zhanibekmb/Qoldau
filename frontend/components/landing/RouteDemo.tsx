"use client";

import { ArrowRight } from "lucide-react";
import { useState } from "react";
import { PriorityBadge } from "@/components/badges";
import { DEMO_REQUESTS, type LandingCopy } from "@/lib/landing-copy";
import type { Lang } from "@/lib/types";

const HTML_LANG = { KZ: "kk", RU: "ru", EN: "en" } as const;

/** Hero example: a real student message and where Qoldau sends it. The visitor steps through examples. */
export function RouteDemo({ copy, offices, lang }: { copy: LandingCopy["demo"]; offices: LandingCopy["offices"]["units"]; lang: Lang }) {
  const [index, setIndex] = useState(0);
  const req = DEMO_REQUESTS[index];

  return (
    <figure className="min-w-0 overflow-hidden rounded-[30px] border border-white/10 bg-[#161718] text-cloud shadow-[0_18px_20px_rgba(0,0,0,0.2)]">
      <figcaption className="flex min-h-14 items-center justify-between gap-3 border-b border-white/10 px-5 sm:px-7">
        <span className="mono-label text-ash">
          {copy.label} {String(index + 1).padStart(2, "0")} / {String(DEMO_REQUESTS.length).padStart(2, "0")}
        </span>
        <button
          type="button"
          onClick={() => setIndex((i) => (i + 1) % DEMO_REQUESTS.length)}
          className="-mr-2 inline-flex min-h-11 items-center gap-1.5 rounded-lg px-3 text-sm text-cloud transition-colors hover:bg-steel"
        >
          {copy.next}
          <ArrowRight className="h-4 w-4" aria-hidden />
        </button>
      </figcaption>

      <div aria-live="polite" className="grid gap-3 p-5 sm:p-7">
        <div className="min-w-0">
          <p className="mono-label text-fog">
            {copy.student} · <span className="text-cyan-signal">{req.lang}</span>
          </p>
          <blockquote lang={HTML_LANG[req.lang]} className="serif-display mt-3 text-[1.625rem] leading-[1.15] text-cloud sm:text-[2rem]">
            “{req.text}”
          </blockquote>
        </div>

        <div className="my-2 flex items-center gap-3" aria-hidden>
          <span className="h-px flex-1 bg-gradient-to-r from-cyan-signal/70 to-iris/40" />
          <ArrowRight className="size-4 text-cyan-signal" />
        </div>

        <dl className="grid min-w-0 grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] items-center gap-x-4 gap-y-3 rounded-2xl bg-graphite px-5 py-4 text-sm">
          <dt className="mono-label text-ash">{copy.routed}</dt>
          <dd className="text-base text-cloud">{offices[req.office].name}</dd>
          <dt className="mono-label text-ash">{copy.category}</dt>
          <dd className="text-cloud/90">{req.category[lang]}</dd>
          <dt className="mono-label text-ash">{copy.urgency}</dt>
          <dd>
            <PriorityBadge priority={req.priority} />
          </dd>
        </dl>
      </div>
    </figure>
  );
}
