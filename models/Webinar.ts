import mongoose, { Schema, model, models, type InferSchemaType } from "mongoose";

/**
 * Webinar — live or on-demand education session shown on /webinars.
 *
 * Whether a session is "upcoming" or "recorded" is derived from `scheduledAt`
 * at read time, so a live session moves to the recorded list automatically.
 *
 * Video is optional and comes from exactly one source:
 *  - "youtube": we store only the sanitized 11-char `youtubeId`.
 *  - "upload":  a video uploaded to Cloudinary (`videoUrl` + `videoPublicId`,
 *               the latter so the asset can be deleted/replaced later).
 */

export const VIDEO_SOURCES = ["none", "youtube", "upload"] as const;
export type VideoSource = (typeof VIDEO_SOURCES)[number];

const WebinarSchema = new Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true },
    // Short topic tag, e.g. "Digital dentures".
    topic: { type: String, trim: true, default: "" },

    speakerName: { type: String, trim: true, default: "" },
    speakerRole: { type: String, trim: true, default: "" },

    // Session start time (stored UTC).
    scheduledAt: { type: Date, required: true },
    durationMinutes: { type: Number, default: 60 },

    // Optional external registration link for upcoming sessions.
    registerUrl: { type: String, trim: true, default: "" },

    videoSource: { type: String, enum: VIDEO_SOURCES, default: "none" },
    youtubeId: { type: String, trim: true, default: "" },
    videoUrl: { type: String, trim: true, default: "" },
    videoPublicId: { type: String, trim: true, default: "" },

    // Optional custom cover image; falls back to the video's own thumbnail.
    thumbnailUrl: { type: String, trim: true, default: "" },

    // The single highlighted session at the top of /webinars.
    featured: { type: Boolean, default: false },
    published: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export type WebinarDoc = InferSchemaType<typeof WebinarSchema> & {
  _id: mongoose.Types.ObjectId;
};

const Webinar = models.Webinar || model("Webinar", WebinarSchema);
export default Webinar;
