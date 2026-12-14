import type { Metadata } from "next";
import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { getPublishedWebinars, type WebinarView } from "@/lib/queries";
import {
  formatDuration,
  formatWebinarDate,
  formatWebinarTime,
  registerHref,
} from "@/lib/webinar-format";
import { WebinarCollection, WebinarCover, StatusPill } from "@/components/webinars/WebinarCollection";
import { WebinarVideo } from "@/components/webinars/WebinarPlayer";

export const metadata: Metadata = {
  title: "Webinars",
  description:
    "Live and on-demand webinars from the Iconic Dental design team on digital dentistry, CAD workflows, materials and lab production.",
};

// Content is DB-driven and "upcoming" depends on the current time.
export const dynamic = "force-dynamic";

const learningLinks = [
  { href: "/articles", title: "Articles", sub: "Practical CAD & workflow guides" },
  { href: "/customer-reviews", title: "Customer stories", sub: "Hear from our lab partners" },
];

function pickFeatured(webinars: WebinarView[]): WebinarView | undefined {
  return (
    webinars.find((w) => w.featured) ??
    webinars.find((w) => w.isUpcoming) ??
    webinars.find((w) => w.hasVideo) ??
    webinars[0]
  );
}

export default async function WebinarsPage() {
  let webinars: WebinarView[] = [];
  try {
    webinars = await getPublishedWebinars();
  } catch {
    webinars = [];
  }

  const featured = pickFeatured(webinars);
  const nextLive = webinars.find((w) => w.isUpcoming);
  const recordedCount = webinars.filter((w) => !w.isUpcoming && w.hasVideo).length;

  const stats = [
    { value: String(webinars.length), label: "Sessions" },
    { value: String(recordedCount), label: "On demand" },
    { value: "Free", label: "Always" },
  ];

  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden bg-teal py-[64px] text-paper md:py-[86px]">
        <div className="pointer-events-none absolute -right-[220px] -top-[260px] h-[560px] w-[560px] rounded-full border border-white/10" />
        <div className="pointer-events-none absolute -right-[120px] -top-[160px] h-[360px] w-[360px] rounded-full border border-white/10" />
        <div className="relative mx-auto grid max-w-[1200px] items-end gap-12 px-6 lg:grid-cols-[1.1fr_.9fr]">
          <div>
            <nav aria-label="Breadcrumb" className="mb-6 text-[.78rem] text-white/60">
              <Link href="/" className="hover:text-paper">Home</Link>
              &nbsp;›&nbsp; Learnings &nbsp;›&nbsp;
              <span className="text-paper">Webinars</span>
            </nav>
            <span className="eyebrow text-aqua">Iconic Webinars</span>
            <h1 className="my-[18px] max-w-[13ch] text-[clamp(3rem,6vw,5.4rem)] font-medium leading-[1.06] tracking-tight">
              Learn the workflow, <span className="accent">live.</span>
            </h1>
            <p className="max-w-[580px] text-[1.06rem] text-white/80">
              Join our design team for live sessions and on-demand recordings on CAD design,
              restorative workflows, materials and getting the most out of a digital lab
              partnership.
            </p>

            <div className="mt-10 flex flex-wrap gap-x-12 gap-y-6">
              {stats.map((s) => (
                <div key={s.label}>
                  <b className="block text-[2.2rem] font-medium leading-none">{s.value}</b>
                  <span className="mt-2 block text-[.7rem] uppercase tracking-[0.16em] text-aqua">{s.label}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            {nextLive ? (
              <a
                href={registerHref(nextLive)}
                {...(nextLive.registerUrl ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                className="group flex items-center gap-4 rounded-[20px] border border-aqua/40 bg-aqua/15 p-5 backdrop-blur-sm transition-colors hover:bg-aqua/25"
              >
                <span className="grid h-12 w-12 flex-none place-items-center rounded-full bg-aqua/30">
                  <span className="h-3 w-3 animate-pulse rounded-full bg-aqua" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[.68rem] font-semibold uppercase tracking-[0.14em] text-aqua">
                    Next live session
                  </span>
                  <b className="block truncate font-medium">{nextLive.title}</b>
                  <span className="block text-[.82rem] text-white/75">
                    {formatWebinarDate(nextLive.scheduledAt)} · {formatWebinarTime(nextLive.scheduledAt)}
                  </span>
                </span>
                <span aria-hidden className="text-aqua transition-transform group-hover:translate-x-1">→</span>
              </a>
            ) : (
              <div className="rounded-[20px] border border-white/15 bg-white/5 p-5">
                <span className="block text-[.68rem] font-semibold uppercase tracking-[0.14em] text-aqua">
                  Next live session
                </span>
                <b className="mt-1 block font-medium">New dates announced soon</b>
                <span className="block text-[.82rem] text-white/70">
                  Browse the recordings below in the meantime.
                </span>
              </div>
            )}

            {learningLinks.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className="group flex items-center gap-4 rounded-[20px] border border-white/15 bg-white/5 p-5 transition-colors hover:bg-white/10"
              >
                <span className="min-w-0 flex-1">
                  <b className="block font-medium">{l.title}</b>
                  <span className="block text-[.82rem] text-white/70">{l.sub}</span>
                </span>
                <span aria-hidden className="text-white/60 transition-transform group-hover:translate-x-1">→</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Featured session */}
      {featured && (
        <section className="bg-paper pb-[30px] pt-[70px] md:pt-[78px]">
          <div className="mx-auto max-w-[1200px] px-6">
            <div className="grid overflow-hidden rounded-[28px] bg-[linear-gradient(180deg,#10977f,#00534c)] text-paper shadow-card md:grid-cols-[1.05fr_.95fr]">
              <div className="relative aspect-video md:aspect-auto md:min-h-[440px]">
                {!featured.isUpcoming && featured.hasVideo ? (
                  <div className="absolute inset-0 bg-black">
                    <WebinarVideo webinar={featured} />
                  </div>
                ) : (
                  <div className="absolute inset-0">
                    <WebinarCover webinar={featured} size="lg" />
                    <span className="absolute left-5 top-5">
                      <StatusPill webinar={featured} />
                    </span>
                  </div>
                )}
              </div>

              <div className="flex flex-col justify-center p-[30px] md:p-[52px]">
                <span className="eyebrow text-aqua">
                  {featured.isUpcoming ? "Next up" : "Featured recording"}
                  {featured.topic && ` · ${featured.topic}`}
                </span>
                <h2 className="my-4 text-[clamp(2rem,3.6vw,3.2rem)] font-medium leading-[1.1] tracking-tight">
                  {featured.title}
                </h2>
                <p className="text-white/80">{featured.description}</p>

                <ul className="mt-6 grid gap-2 text-[.86rem] text-white/85 sm:grid-cols-2">
                  <li>
                    <span className="block text-[.66rem] uppercase tracking-[0.14em] text-aqua">Date</span>
                    {formatWebinarDate(featured.scheduledAt)}
                    {featured.isUpcoming && <> · {formatWebinarTime(featured.scheduledAt)}</>}
                  </li>
                  <li>
                    <span className="block text-[.66rem] uppercase tracking-[0.14em] text-aqua">Length</span>
                    {formatDuration(featured.durationMinutes)}
                  </li>
                  {featured.speakerName && (
                    <li className="sm:col-span-2">
                      <span className="block text-[.66rem] uppercase tracking-[0.14em] text-aqua">Speaker</span>
                      {featured.speakerName}
                      {featured.speakerRole && `, ${featured.speakerRole}`}
                    </li>
                  )}
                </ul>

                {featured.isUpcoming && (
                  <div className="mt-8">
                    <Button href={registerHref(featured)} external={!!featured.registerUrl} variant="aqua">
                      Register free →
                    </Button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Library */}
      <section className="bg-paper pb-24 pt-[52px]">
        <div className="mx-auto max-w-[1200px] px-6">
          <WebinarCollection webinars={webinars} />
        </div>
      </section>

      {/* CTA */}
      <section className="bg-deep py-[72px] text-paper">
        <div className="mx-auto flex max-w-[1200px] flex-col items-start justify-between gap-9 px-6 md:flex-row md:items-center">
          <div>
            <h2 className="max-w-[18ch] text-[clamp(2.3rem,4vw,3.5rem)] font-medium leading-[1.05] tracking-tight">
              Have a topic you&apos;d like us to <span className="accent">cover?</span>
            </h2>
            <p className="mt-3 max-w-[520px] text-white/75">
              Our sessions are shaped by the questions labs and clinicians send us. Tell us what
              would help your team.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Button href="/contact-us" variant="aqua">
              Suggest a topic →
            </Button>
            <Button href="/articles" variant="ghost-light">
              Read our articles
            </Button>
          </div>
        </div>
      </section>
    </>
  );
}
