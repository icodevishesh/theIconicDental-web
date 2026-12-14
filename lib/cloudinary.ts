import { createHash } from "crypto";

/**
 * Server-only Cloudinary helpers.
 *
 * Signatures use SHA-256, matching the existing image upload route
 * (app/api/admin/upload/route.ts).
 */

export const WEBINAR_VIDEO_FOLDER = "iconic-webinars";

export interface CloudinaryConfig {
  cloudName: string;
  apiKey: string;
  apiSecret: string;
}

export function getCloudinaryConfig(): CloudinaryConfig | null {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;
  if (!cloudName || !apiKey || !apiSecret) return null;
  return { cloudName, apiKey, apiSecret };
}

/** Cloudinary signature: params sorted by key, joined as k=v&k=v, + secret. */
export function signParams(params: Record<string, string | number>, apiSecret: string): string {
  const toSign = Object.keys(params)
    .sort()
    .map((k) => `${k}=${params[k]}`)
    .join("&");
  return createHash("sha256").update(toSign + apiSecret).digest("hex");
}

/**
 * True when `url` is a video in OUR Cloudinary account and webinar folder, so
 * the admin form can't be used to point the site at an arbitrary video host.
 */
export function isOwnedWebinarVideo(url: string, publicId: string): boolean {
  const cfg = getCloudinaryConfig();
  if (!cfg || !url) return false;
  const prefix = `https://res.cloudinary.com/${cfg.cloudName}/video/upload/`;
  return (
    url.startsWith(prefix) &&
    publicId.startsWith(`${WEBINAR_VIDEO_FOLDER}/`) &&
    url.includes(publicId)
  );
}

/** Best-effort delete of an uploaded webinar video. Never throws. */
export async function destroyWebinarVideo(publicId: string | undefined | null): Promise<void> {
  const cfg = getCloudinaryConfig();
  if (!cfg || !publicId || !publicId.startsWith(`${WEBINAR_VIDEO_FOLDER}/`)) return;
  try {
    const timestamp = Math.round(Date.now() / 1000);
    const body = new FormData();
    body.append("public_id", publicId);
    body.append("timestamp", String(timestamp));
    body.append("api_key", cfg.apiKey);
    body.append("signature", signParams({ public_id: publicId, timestamp }, cfg.apiSecret));
    const res = await fetch(`https://api.cloudinary.com/v1_1/${cfg.cloudName}/video/destroy`, {
      method: "POST",
      body,
    });
    if (!res.ok) console.error("Cloudinary destroy failed:", res.status, await res.text());
  } catch (error) {
    console.error("Cloudinary destroy error:", error);
  }
}
