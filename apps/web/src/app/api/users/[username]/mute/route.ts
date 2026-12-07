import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@gramoss/db";
import { guardMutation, jsonError } from "@/lib/api-helpers";
import { recordAuditLog } from "@/lib/security/session";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ username: string }> }
) {
  const guard = await guardMutation(req, "write");
  if (!guard.ok) return guard.response;

  const { username } = await context.params;
  const target = await prisma.user.findUnique({
    where: { username: username.toLowerCase() },
    select: { id: true },
  });
  if (!target) return jsonError("User not found", 404);
  if (target.id === guard.auth.user.id) return jsonError("Cannot mute yourself", 400);

  const existing = await prisma.mute.findUnique({
    where: {
      muterId_mutedId: {
        muterId: guard.auth.user.id,
        mutedId: target.id,
      },
    },
  });

  if (existing) {
    await prisma.mute.delete({ where: { id: existing.id } });
    await recordAuditLog(guard.auth.user.id, "SAFETY_USER_UNMUTED", req, {
      targetId: target.id,
    });
    return NextResponse.json({ isMuted: false });
  }

  await prisma.mute.create({
    data: {
      muterId: guard.auth.user.id,
      mutedId: target.id,
      mutePosts: true,
      muteStory: true,
    },
  });

  await recordAuditLog(guard.auth.user.id, "SAFETY_USER_MUTED", req, {
    targetId: target.id,
  });
  return NextResponse.json({ isMuted: true });
}
