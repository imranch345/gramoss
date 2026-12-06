import { NextRequest, NextResponse } from "next/server";
import { guardMutation, jsonError } from "@/lib/api-helpers";
import { saveValidatedUpload } from "@/lib/security/upload";

export async function POST(req: NextRequest) {
  const guard = await guardMutation(req, "write");
  if (!guard.ok) return guard.response;

  const formData = await req.formData();
  const file = formData.get("file");
  if (!(file instanceof File)) {
    return jsonError("Expected multipart file upload", 400);
  }

  try {
    const saved = await saveValidatedUpload(file);
    return NextResponse.json(saved, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Upload failed";
    return jsonError(message, 400);
  }
}
