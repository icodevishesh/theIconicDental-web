import { extractYouTubeId } from "./youtube";
import { isOwnedWebinarVideo } from "./cloudinary";
import type { WebinarInput } from "./validation";

/**
 * Turn a validated webinar payload into the fields we persist. Only the fields
 * for the chosen video source are kept; the others are cleared.
 */
export function toWebinarFields(
  input: WebinarInput
): { ok: true; fields: Record<string, unknown> } | { ok: false; fields: Record<string, string> } {
  const { youtube, scheduledAt, videoSource, videoUrl, videoPublicId, ...rest } = input;

  let youtubeId = "";
  let storedVideoUrl = "";
  let storedPublicId = "";

  if (videoSource === "youtube") {
    youtubeId = extractYouTubeId(youtube) ?? "";
  } else if (videoSource === "upload") {
    if (!isOwnedWebinarVideo(videoUrl, videoPublicId)) {
      return {
        ok: false,
        fields: { videoUrl: "The video must be uploaded through the admin uploader." },
      };
    }
    storedVideoUrl = videoUrl;
    storedPublicId = videoPublicId;
  }

  return {
    ok: true,
    fields: {
      ...rest,
      scheduledAt: new Date(scheduledAt),
      videoSource,
      youtubeId,
      videoUrl: storedVideoUrl,
      videoPublicId: storedPublicId,
    },
  };
}
