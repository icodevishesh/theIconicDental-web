import { notFound } from "next/navigation";
import { isValidObjectId } from "mongoose";
import { connectToDatabase } from "@/lib/db";
import Webinar from "@/models/Webinar";
import { serializeWebinar } from "@/lib/queries";
import { WebinarForm } from "@/components/admin/WebinarForm";

export default async function EditWebinarPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!isValidObjectId(id)) notFound();

  await connectToDatabase();
  const doc = await Webinar.findById(id).lean();
  if (!doc) notFound();

  return <WebinarForm webinar={serializeWebinar(doc)} />;
}
