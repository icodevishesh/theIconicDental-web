/**
 * Display helpers for webinar dates. Formatted in one fixed time zone (the
 * Edmonton office) so the server render and the browser always agree, and so
 * every visitor sees the same session time with its zone label.
 */

export const WEBINAR_TIME_ZONE = "America/Edmonton";

function parts(iso: string, opts: Intl.DateTimeFormatOptions): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return new Intl.DateTimeFormat("en-US", { timeZone: WEBINAR_TIME_ZONE, ...opts }).format(d);
}

/** "June 10, 2026" */
export const formatWebinarDate = (iso: string) =>
  parts(iso, { month: "long", day: "numeric", year: "numeric" });

/** "7:00 PM MDT" */
export const formatWebinarTime = (iso: string) =>
  parts(iso, { hour: "numeric", minute: "2-digit", timeZoneName: "short" });

/** { month: "JUN", day: "10" } for calendar-style date badges. */
export function webinarDateBadge(iso: string): { month: string; day: string } {
  return {
    month: parts(iso, { month: "short" }).toUpperCase(),
    day: parts(iso, { day: "numeric" }),
  };
}

/** "90 min" / "1 hr" / "1 hr 30 min" */
export function formatDuration(minutes: number): string {
  if (!minutes || minutes < 60) return `${minutes || 0} min`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m ? `${h} hr ${m} min` : `${h} hr`;
}

/** Where "Register" points: the admin's registration link, else the contact page. */
export function registerHref(w: { registerUrl: string }): string {
  return w.registerUrl || "/contact-us";
}
