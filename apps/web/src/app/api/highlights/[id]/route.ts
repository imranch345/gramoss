import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@gramoss/db";
import { guardMutation, jsonError } from "@/lib/api-helpers";

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const guard = await guardMutation(req, "write");
  if (!guard.ok) return guard.response;

  const { id } = await context.params;
  const highlight = await prisma.storyHighlight.findUnique({
    where: { id },
    select: { id: true, userId: true },
  });

  if (!highlight) return jsonError("Highlight not found", 404);
  if (highlight.userId !== guard.auth.user.id) return jsonError("Forbidden", 403);

  await prisma.storyHighlight.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
