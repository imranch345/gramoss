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
  if (target.id === guard.auth.user.id) return jsonError("Cannot block yourself", 400);

  const existing = await prisma.block.findUnique({
    where: {
      blockerId_blockedId: {
        blockerId: guard.auth.user.id,
        blockedId: target.id,
      },
    },
  });

  if (existing) {
    await prisma.block.delete({ where: { id: existing.id } });
    await recordAuditLog(guard.auth.user.id, "SAFETY_USER_UNBLOCKED", req, { targetId: target.id });
    return NextResponse.json({ isBlocked: false });
  }

  await prisma.$transaction([
    prisma.block.create({
      data: { blockerId: guard.auth.user.id, blockedId: target.id },
    }),
    prisma.follow.deleteMany({
      where: {
        OR: [
          { followerId: guard.auth.user.id, followingId: target.id },
          { followerId: target.id, followingId: guard.auth.user.id },
        ],
      },
    }),
  ]);

  await recordAuditLog(guard.auth.user.id, "SAFETY_USER_BLOCKED", req, { targetId: target.id });
  return NextResponse.json({ isBlocked: true });
}
