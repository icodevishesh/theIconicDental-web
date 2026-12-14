import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { getCloudinaryConfig, signParams, WEBINAR_VIDEO_FOLDER } from "@/lib/cloudinary";

export const dynamic = "force-dynamic";

/**
 * POST /api/admin/webinars/upload-signature
 *
 * Videos are too large to stream through a route handler (hosting body limits),
 * so the browser uploads straight to Cloudinary. This returns a short-lived
 * signature that only allows uploading into the webinar folder.
 */
export async function POST() {
  if (!(await requireAdmin())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const cfg = getCloudinaryConfig();
  if (!cfg) {
    return NextResponse.json({ error: "Cloudinary not configured" }, { status: 500 });
  }

  const timestamp = Math.round(Date.now() / 1000);
  const folder = WEBINAR_VIDEO_FOLDER;
  const signature = signParams({ folder, timestamp }, cfg.apiSecret);

  return NextResponse.json({
    uploadUrl: `https://api.cloudinary.com/v1_1/${cfg.cloudName}/video/upload`,
    apiKey: cfg.apiKey,
    timestamp,
    folder,
    signature,
  });
}
