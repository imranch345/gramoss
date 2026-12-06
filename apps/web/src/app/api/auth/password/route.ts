import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@gramoss/db";
import { changePasswordSchema } from "@gramoss/shared";
import { guardMutation, jsonError, parseBody } from "@/lib/api-helpers";
import { hashPassword, verifyPassword } from "@/lib/security/crypto";
import { recordAuditLog } from "@/lib/security/session";

export async function POST(req: NextRequest) {
  const guard = await guardMutation(req, "auth");
  if (!guard.ok) return guard.response;

  const parsed = await parseBody(req, changePasswordSchema);
  if (!parsed.ok) return parsed.response;

  if (!verifyPassword(parsed.data.currentPassword, guard.auth.user.passwordHash)) {
    return jsonError("Current password is incorrect", 401);
  }

  await prisma.user.update({
    where: { id: guard.auth.user.id },
    data: { passwordHash: hashPassword(parsed.data.newPassword) },
  });

  // Revoke other active sessions on password change
  await prisma.session.updateMany({
    where: {
      userId: guard.auth.user.id,
      id: { not: guard.auth.sessionId },
      revokedAt: null,
    },
    data: { revokedAt: new Date() },
  });

  await recordAuditLog(guard.auth.user.id, "SECURITY_PASSWORD_CHANGED", req);
  return NextResponse.json({ ok: true });
}
