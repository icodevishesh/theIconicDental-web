"use client";

import { useCallback, useState } from "react";
import type { WebinarView } from "@/lib/queries";
import {
  formatDuration,
  formatWebinarDate,
  formatWebinarTime,
  registerHref,
  webinarDateBadge,
} from "@/lib/webinar-format";
import { WebinarPlayerModal } from "./WebinarPlayer";

type Filter = "all" | "upcoming" | "recorded";

const FILTERS: { value: Filter; label: string }[] = [
  { value: "all", label: "All sessions" },
  { value: "upcoming", label: "Upcoming" },
  { value: "recorded", label: "Recorded" },
];

/** Cover area: image when available, else a branded calendar badge. */
export function WebinarCover({ webinar, size = "md" }: { webinar: WebinarView; size?: "md" | "lg" }) {
  if (webinar.coverUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={webinar.coverUrl}
        alt=""
        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
      />
    );
  }
  const badge = webinarDateBadge(webinar.scheduledAt);
  return (
    <div className="relative grid h-full w-full place-items-center overflow-hidden bg-[linear-gradient(180deg,#10977f,#00534c)]">
      <div className="pointer-events-none absolute -right-[120px] -top-[150px] h-[300px] w-[300px] rounded-full border border-white/15" />
      <div className="pointer-events-none absolute -bottom-[90px] -left-[60px] h-[200px] w-[200px] rounded-full border border-white/10" />
      <div
        className={`grid place-items-center rounded-2xl border border-white/25 bg-white/10 text-paper backdrop-blur-sm ${
          size === "lg" ? "h-[120px] w-[120px]" : "h-[88px] w-[88px]"
        }`}
      >
        <span className="text-center leading-none">
          <span className="block text-[.7rem] font-semibold tracking-[0.18em] text-aqua">{badge.month}</span>
          <span className={`mt-1 block font-medium ${size === "lg" ? "text-[3rem]" : "text-[2.2rem]"}`}>
            {badge.day}
          </span>
        </span>
      </div>
    </div>
  );
}

export function StatusPill({ webinar }: { webinar: WebinarView }) {
  return webinar.isUpcoming ? (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-paper/95 px-3 py-1 text-[.65rem] font-semibold uppercase tracking-[0.12em] text-teal">
      <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-teal2" /> Upcoming live
    </span>
  ) : (
    <span className="inline-flex items-center rounded-full bg-deep/80 px-3 py-1 text-[.65rem] font-semibold uppercase tracking-[0.12em] text-paper">
      {webinar.hasVideo ? "On demand" : "Recording soon"}
    </span>
  );
}

export function WebinarCollection({ webinars }: { webinars: WebinarView[] }) {
  const [filter, setFilter] = useState<Filter>("all");
  const [playing, setPlaying] = useState<WebinarView | null>(null);
  const closePlayer = useCallback(() => setPlaying(null), []);

  const counts: Record<Filter, number> = {
    all: webinars.length,
    upcoming: webinars.filter((w) => w.isUpcoming).length,
    recorded: webinars.filter((w) => !w.isUpcoming).length,
  };
  const visible = webinars.filter((w) =>
    filter === "all" ? true : filter === "upcoming" ? w.isUpcoming : !w.isUpcoming
  );

  return (
    <>
      <div className="mb-[34px] flex flex-col items-start justify-between gap-7 sm:flex-row sm:items-end">
        <div>
          <span className="eyebrow text-teal2">Session library</span>
          <h2 className="mt-2.5 text-[clamp(2rem,4vw,3.3rem)] font-medium leading-[1.1] tracking-tight text-teal">
            Every session, <span className="accent text-teal2">one place.</span>
          </h2>
        </div>
        <div className="flex w-full gap-2 overflow-x-auto pb-2 pt-1 no-scrollbar sm:w-auto sm:flex-wrap sm:pb-0 sm:pt-0">
          {FILTERS.map((f) => {
            const active = filter === f.value;
            return (
              <button
                key={f.value}
                type="button"
                onClick={() => setFilter(f.value)}
                aria-pressed={active}
                className={`shrink-0 whitespace-nowrap rounded-full border px-4 py-[9px] text-[.75rem] font-semibold transition-colors ${
                  active
                    ? "border-teal bg-teal text-paper"
                    : "border-line bg-transparent text-teal hover:bg-teal hover:text-paper"
                }`}
              >
                {f.label}
                <span className={`ml-1.5 ${active ? "text-aqua" : "text-teal2"}`}>{counts[f.value]}</span>
              </button>
            );
          })}
        </div>
      </div>

      {visible.length === 0 ? (
        <div className="grid place-items-center rounded-[24px] border border-dashed border-line bg-[linear-gradient(145deg,#f7fdfd,#e1f2ef)] px-6 py-20 text-center">
          <span className="grid h-16 w-16 place-items-center rounded-full bg-aqua/30 text-2xl text-teal" aria-hidden>
            ▶
          </span>
          <h3 className="mt-5 text-[1.4rem] font-medium text-teal">
            {filter === "upcoming"
              ? "No live sessions scheduled right now."
              : filter === "recorded"
                ? "No recordings published yet."
                : "Sessions are on the way."}
          </h3>
          <p className="mt-2 max-w-[440px] text-[.95rem] text-[#315f5a]">
            We&apos;re preparing new sessions with our design team. Check back soon, or suggest a
            topic below.
          </p>
        </div>
      ) : (
        <div className="grid gap-[22px] sm:grid-cols-2 lg:grid-cols-3">
          {visible.map((w) => {
            const playable = !w.isUpcoming && w.hasVideo;
            return (
              <article
                key={w.id}
                className="group flex flex-col overflow-hidden rounded-[22px] border border-line bg-[linear-gradient(145deg,#f7fdfd,#e1f2ef)] text-teal transition-all duration-300 hover:-translate-y-1.5 hover:shadow-card-hover"
              >
                <div className="relative aspect-[16/10] overflow-hidden">
                  {playable ? (
                    <button
                      type="button"
                      onClick={() => setPlaying(w)}
                      aria-label={`Play ${w.title}`}
                      className="block h-full w-full"
                    >
                      <WebinarCover webinar={w} />
                      <span className="absolute inset-0 grid place-items-center bg-deep/10 transition-colors group-hover:bg-deep/30">
                        <span className="grid h-[58px] w-[58px] place-items-center rounded-full bg-paper pl-1 text-lg text-teal shadow-lg transition-transform group-hover:scale-110">
                          ▶
                        </span>
                      </span>
                    </button>
                  ) : (
                    <WebinarCover webinar={w} />
                  )}
                  <span className="pointer-events-none absolute left-3.5 top-3.5">
                    <StatusPill webinar={w} />
                  </span>
                </div>

                <div className="flex flex-1 flex-col p-[23px]">
                  <div className="flex flex-wrap gap-x-3 gap-y-1 text-[.7rem] uppercase tracking-[0.1em] text-teal2">
                    {w.topic && <span>{w.topic}</span>}
                    <span>{formatDuration(w.durationMinutes)}</span>
                  </div>
                  <h3 className="mt-2 text-[1.25rem] font-medium leading-snug">{w.title}</h3>
                  <p className="mt-2 line-clamp-3 text-[.88rem] text-[#315f5a]">{w.description}</p>

                  <div className="mt-auto pt-5">
                    <div className="border-t border-line pt-4 text-[.8rem] text-[#315f5a]">
                      <b className="block font-medium text-teal">
                        {formatWebinarDate(w.scheduledAt)}
                        {w.isUpcoming && <> · {formatWebinarTime(w.scheduledAt)}</>}
                      </b>
                      {w.speakerName && (
                        <span className="block truncate">
                          {w.speakerName}
                          {w.speakerRole && `, ${w.speakerRole}`}
                        </span>
                      )}
                    </div>
                    {w.isUpcoming ? (
                      <a
                        href={registerHref(w)}
                        {...(w.registerUrl ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                        className="mt-4 inline-flex items-center gap-2 text-[.72rem] font-semibold uppercase tracking-[0.11em] text-teal2"
                      >
                        Register free <span aria-hidden className="transition-transform group-hover:translate-x-1.5">→</span>
                      </a>
                    ) : playable ? (
                      <button
                        type="button"
                        onClick={() => setPlaying(w)}
                        className="mt-4 inline-flex items-center gap-2 text-[.72rem] font-semibold uppercase tracking-[0.11em] text-teal2"
                      >
                        Watch recording <span aria-hidden className="transition-transform group-hover:translate-x-1.5">→</span>
                      </button>
                    ) : null}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <WebinarPlayerModal webinar={playing} onClose={closePlayer} />
    </>
  );
}
