import { z } from "zod";
import { isValidYouTubeInput } from "./youtube";

/** Article categories used by the admin form and listing filter chips. */
export const ARTICLE_CATEGORIES = [
  "clinical",
  "materials",
  "technology",
  "business",
] as const;

/** Article create/update payload (from the admin forms). */
export const articleSchema = z.object({
  title: z.string().trim().min(3, "Title must be at least 3 characters").max(160),
  description: z.string().trim().min(10, "Description must be at least 10 characters").max(400),
  date: z.string().trim().min(1, "Date is required").max(40),
  readDuration: z.string().trim().max(30).optional().default("6 min read"),
  category: z.enum(ARTICLE_CATEGORIES).default("clinical"),
  // Cover image URL (Cloudinary).
  imageUrl: z.string().trim().max(500).optional().default(""),
  // Authored HTML body.
  content: z.string().trim().min(20, "Content must be at least 20 characters"),
  featured: z.boolean().optional().default(false),
  published: z.boolean().optional().default(false),
});

export type ArticleInput = z.infer<typeof articleSchema>;

/** Customer review create/update payload. */
export const reviewSchema = z.object({
  name: z.string().trim().min(2, "Name is required").max(120),
  role: z.string().trim().max(160).optional().default(""),
  initials: z.string().trim().max(4).optional().default(""),
  avatarImage: z.string().trim().max(500).optional().default(""),
  title: z.string().trim().max(160).optional().default(""),
  quote: z.string().trim().min(5, "Review text must be at least 5 characters").max(1200),
  // Accept URL / embed / id / empty; validated by the YouTube helper.
  youtube: z
    .string()
    .trim()
    .max(2000)
    .optional()
    .default("")
    .refine(isValidYouTubeInput, {
      message: "Enter a valid YouTube URL, embed code, or video ID (or leave blank).",
    }),
  featured: z.boolean().optional().default(false),
  published: z.boolean().optional().default(true),
  order: z.coerce.number().int().min(0).optional().default(0),
});

export type ReviewInput = z.infer<typeof reviewSchema>;

const optionalHttpUrl = (label: string) =>
  z
    .string()
    .trim()
    .max(1000)
    .optional()
    .default("")
    .refine((v) => v === "" || /^https?:\/\/\S+$/i.test(v), {
      message: `${label} must be a full http(s) URL.`,
    });

/** Webinar create/update payload. */
export const webinarSchema = z
  .object({
    title: z.string().trim().min(3, "Title must be at least 3 characters").max(160),
    description: z
      .string()
      .trim()
      .min(10, "Description must be at least 10 characters")
      .max(2000),
    topic: z.string().trim().max(60).optional().default(""),
    speakerName: z.string().trim().max(120).optional().default(""),
    speakerRole: z.string().trim().max(160).optional().default(""),
    // ISO date-time string (the admin form converts local time to ISO).
    scheduledAt: z
      .string()
      .trim()
      .min(1, "Date & time is required")
      .refine((v) => !Number.isNaN(Date.parse(v)), { message: "Enter a valid date & time." }),
    durationMinutes: z.coerce.number().int().min(1).max(600).optional().default(60),
    registerUrl: optionalHttpUrl("Registration link"),
    videoSource: z.enum(["none", "youtube", "upload"]).default("none"),
    // Accept URL / embed / id; required only when videoSource is "youtube".
    youtube: z.string().trim().max(2000).optional().default(""),
    videoUrl: optionalHttpUrl("Video URL"),
    videoPublicId: z.string().trim().max(300).optional().default(""),
    thumbnailUrl: optionalHttpUrl("Thumbnail"),
    featured: z.boolean().optional().default(false),
    published: z.boolean().optional().default(true),
  })
  .superRefine((data, ctx) => {
    if (data.videoSource === "youtube") {
      if (!data.youtube || !isValidYouTubeInput(data.youtube)) {
        ctx.addIssue({
          code: "custom",
          path: ["youtube"],
          message: "Enter a valid YouTube URL, embed code, or video ID.",
        });
      }
    }
    if (data.videoSource === "upload" && !data.videoUrl) {
      ctx.addIssue({
        code: "custom",
        path: ["videoUrl"],
        message: "Upload a video file, or choose another video option.",
      });
    }
  });

export type WebinarInput = z.infer<typeof webinarSchema>;

export const loginSchema = z.object({
  // Accepts an email or a plain username, matched against ADMIN_EMAIL.
  email: z.string().trim().min(1, "Email or username is required"),
  password: z.string().min(1, "Password is required"),
});

/** Flatten a ZodError into a { field: message } map for the frontend. */
export function formatZodError(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".") || "form";
    if (!out[key]) out[key] = issue.message;
  }
  return out;
}
