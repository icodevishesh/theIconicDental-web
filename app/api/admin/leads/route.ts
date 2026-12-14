import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { connectToDatabase } from "@/lib/database_utility";

export const dynamic = "force-dynamic";

const DEFAULT_LIMIT = 5;
const MAX_LIMIT = 100;

export interface LeadView {
  id: string;
  firstName: string;
  email: string;
  phone: string;
  countryCode: string;
  role: string;
  productCategory: string;
  acceptTerms: boolean;
  createdAt: string | null;
}

export interface LeadsResponse {
  items: LeadView[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

function toPositiveInt(value: string | null, fallback: number): number {
  const n = Number.parseInt(value ?? "", 10);
  return Number.isFinite(n) && n > 0 ? n : fallback;
}

/**
 * GET /api/admin/leads?page=1&limit=5
 * Returns contact-form submissions, newest first, paginated.
 */
export async function GET(req: Request) {
  if (!(await requireAdmin())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const limit = Math.min(toPositiveInt(searchParams.get("limit"), DEFAULT_LIMIT), MAX_LIMIT);
  const requestedPage = toPositiveInt(searchParams.get("page"), 1);

  try {
    const { contact } = await connectToDatabase();

    const total = await contact.countDocuments();
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const page = Math.min(requestedPage, totalPages);

    const docs = await contact
      .find({})
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .toArray();

    const items: LeadView[] = docs.map((d) => ({
      id: String(d._id),
      firstName: d.firstName ?? "",
      email: d.email ?? "",
      phone: d.phone ?? "",
      countryCode: d.countryCode ?? "",
      // The site form sends "position"; older submissions may use "role".
      role: d.position || d.role || "",
      productCategory: d.productCategory ?? "",
      acceptTerms: Boolean(d.acceptTerms),
      createdAt: d.createdAt ? new Date(d.createdAt).toISOString() : null,
    }));

    const body: LeadsResponse = { items, total, page, limit, totalPages };
    return NextResponse.json(body);
  } catch (error) {
    console.error("Error fetching leads:", error);
    return NextResponse.json({ error: "Failed to load leads" }, { status: 500 });
  }
}
