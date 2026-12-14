import { NextResponse } from "next/server";
import { getPublishedWebinars } from "@/lib/queries";

export const dynamic = "force-dynamic";

/** Public: published webinars (upcoming first, then recorded). */
export async function GET() {
  try {
    return NextResponse.json(await getPublishedWebinars());
  } catch (error) {
    console.error("Error loading webinars:", error);
    return NextResponse.json({ error: "Failed to load webinars" }, { status: 500 });
  }
}
