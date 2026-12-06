import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@gramoss/db";
import { guardMutation, jsonError, parseBody } from "@/lib/api-helpers";
import { getAuthContext, recordAuditLog } from "@/lib/security/session";

export async function GET(req: NextRequest) {
  const auth = await getAuthContext(req);
  if (!auth) return jsonError("Authentication required", 401);

  const sessions = await prisma.session.findMany({
    where: {
      userId: auth.user.id,
      revokedAt: null,
      expiresAt: { gt: new Date() },
    },
    orderBy: { lastUsedAt: "desc" },
  });

  return NextResponse.json({
    sessions: sessions.map((s) => ({
      id: s.id,
      deviceName: s.deviceName,
      ipAddress: s.ipAddress,
      lastUsedAt: s.lastUsedAt.toISOString(),
      createdAt: s.createdAt.toISOString(),
      isCurrent: s.id === auth.sessionId,
    })),
  });
}

const revokeSchema = z.object({
  sessionId: z.string().cuid().optional(),
  revokeAllOthers: z.boolean().optional(),
});

export async function DELETE(req: NextRequest) {
  const guard = await guardMutation(req, "auth");
  if (!guard.ok) return guard.response;

  const parsed = await parseBody(req, revokeSchema);
  if (!parsed.ok) return parsed.response;

  const { sessionId, revokeAllOthers } = parsed.data;
  if (revokeAllOthers) {
    await prisma.session.updateMany({
      where: {
        userId: guard.auth.user.id,
        id: { not: guard.auth.sessionId },
        revokedAt: null,
      },
      data: { revokedAt: new Date() },
    });
    await recordAuditLog(guard.auth.user.id, "SECURITY_REVOKE_OTHER_SESSIONS", req);
    return NextResponse.json({ ok: true });
  }

  if (!sessionId) {
    return jsonError("Specify sessionId or revokeAllOthers", 400);
  }

  await prisma.session.updateMany({
    where: { id: sessionId, userId: guard.auth.user.id },
    data: { revokedAt: new Date() },
  });
  await recordAuditLog(guard.auth.user.id, "SECURITY_REVOKE_SESSION", req, { sessionId });

  return NextResponse.json({ ok: true });
}
