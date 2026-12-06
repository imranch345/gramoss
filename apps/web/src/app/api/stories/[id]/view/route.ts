import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@gramoss/db";
import { guardMutation, jsonError } from "@/lib/api-helpers";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const guard = await guardMutation(req, "write");
  if (!guard.ok) return guard.response;

  const { id: storyId } = await context.params;
  const story = await prisma.story.findUnique({ where: { id: storyId }, select: { id: true } });
  if (!story) return jsonError("Story not found", 404);

  const existing = await prisma.storyView.findUnique({
    where: {
      storyId_viewerId: { storyId, viewerId: guard.auth.user.id },
    },
  });

  if (!existing) {
    await prisma.$transaction([
      prisma.storyView.create({
        data: { storyId, viewerId: guard.auth.user.id },
      }),
      prisma.story.update({
        where: { id: storyId },
        data: { viewsCount: { increment: 1 } },
      }),
    ]);
  }

  return NextResponse.json({ ok: true });
}
