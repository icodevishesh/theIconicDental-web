import { NextResponse } from "next/server";
import { isValidObjectId } from "mongoose";
import { connectToDatabase } from "@/lib/db";
import Webinar from "@/models/Webinar";
import { requireAdmin } from "@/lib/auth";
import { webinarSchema, formatZodError } from "@/lib/validation";
import { serializeWebinar } from "@/lib/queries";
import { toWebinarFields } from "@/lib/webinars";
import { destroyWebinarVideo } from "@/lib/cloudinary";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

const unauthorized = () => NextResponse.json({ error: "Unauthorized" }, { status: 401 });
const invalidId = () => NextResponse.json({ error: "Invalid webinar id" }, { status: 400 });
const notFound = () => NextResponse.json({ error: "Webinar not found" }, { status: 404 });

/** GET /api/admin/webinars/:id */
export async function GET(_req: Request, { params }: Ctx) {
  if (!(await requireAdmin())) return unauthorized();
  const { id } = await params;
  if (!isValidObjectId(id)) return invalidId();
  try {
    await connectToDatabase();
    const doc = await Webinar.findById(id).lean();
    if (!doc) return notFound();
    return NextResponse.json(serializeWebinar(doc));
  } catch (error) {
    console.error("Error loading webinar:", error);
    return NextResponse.json({ error: "Failed to load webinar" }, { status: 500 });
  }
}

/** PUT /api/admin/webinars/:id — full update. */
export async function PUT(req: Request, { params }: Ctx) {
  if (!(await requireAdmin())) return unauthorized();
  const { id } = await params;
  if (!isValidObjectId(id)) return invalidId();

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
    const existing = await Webinar.findById(id).lean<{ videoPublicId?: string }>();
    if (!existing) return notFound();

    if (parsed.data.featured) {
      await Webinar.updateMany(
        { featured: true, _id: { $ne: id } },
        { $set: { featured: false } }
      );
    }

    const updated = await Webinar.findByIdAndUpdate(id, built.fields, {
      new: true,
      runValidators: true,
    }).lean();
    if (!updated) return notFound();

    // The uploaded video was replaced or removed — clean up the old asset.
    if (existing.videoPublicId && existing.videoPublicId !== built.fields.videoPublicId) {
      await destroyWebinarVideo(existing.videoPublicId);
    }

    return NextResponse.json(serializeWebinar(updated));
  } catch (error) {
    console.error("Error updating webinar:", error);
    return NextResponse.json({ error: "Failed to update webinar" }, { status: 500 });
  }
}

/** DELETE /api/admin/webinars/:id — removes the webinar and its uploaded video. */
export async function DELETE(_req: Request, { params }: Ctx) {
  if (!(await requireAdmin())) return unauthorized();
  const { id } = await params;
  if (!isValidObjectId(id)) return invalidId();
  try {
    await connectToDatabase();
    const deleted = await Webinar.findByIdAndDelete(id).lean<{ videoPublicId?: string }>();
    if (!deleted) return notFound();
    await destroyWebinarVideo(deleted.videoPublicId);
    return NextResponse.json({ success: true, message: "Webinar deleted" });
  } catch (error) {
    console.error("Error deleting webinar:", error);
    return NextResponse.json({ error: "Failed to delete webinar" }, { status: 500 });
  }
}
