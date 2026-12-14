import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/db";
import Webinar from "@/models/Webinar";
import { requireAdmin } from "@/lib/auth";
import { webinarSchema, formatZodError } from "@/lib/validation";
import { serializeWebinar } from "@/lib/queries";
import { toWebinarFields } from "@/lib/webinars";

export const dynamic = "force-dynamic";

/** GET /api/admin/webinars — every webinar (incl. unpublished), newest session first. */
export async function GET() {
  if (!(await requireAdmin())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    await connectToDatabase();
    const docs = await Webinar.find({}).sort({ scheduledAt: -1 }).lean();
    const now = new Date();
    return NextResponse.json(docs.map((d) => serializeWebinar(d, now)));
  } catch (error) {
    console.error("Error listing webinars:", error);
    return NextResponse.json({ error: "Failed to load webinars" }, { status: 500 });
  }
}

/** POST /api/admin/webinars — create a webinar. */
export async function POST(req: Request) {
  if (!(await requireAdmin())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  const parsed = webinarSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", fields: formatZodError(parsed.error) },
      { status: 400 }
    );
  }

  const built = toWebinarFields(parsed.data);
  if (!built.ok) {
    return NextResponse.json({ error: "Validation failed", fields: built.fields }, { status: 400 });
  }

  try {
    await connectToDatabase();
    // Only one webinar can be the highlighted session.
    if (parsed.data.featured) {
      await Webinar.updateMany({ featured: true }, { $set: { featured: false } });
    }
    const doc = await Webinar.create(built.fields);
    return NextResponse.json(serializeWebinar(doc.toObject()), { status: 201 });
  } catch (error) {
    console.error("Error creating webinar:", error);
    return NextResponse.json({ error: "Failed to create webinar" }, { status: 500 });
  }
}
