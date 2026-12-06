import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@gramoss/db";
import {
  clearAuthCookies,
  getAuthContext,
  recordAuditLog,
  verifySameOrigin,
} from "@/lib/security/session";
import { jsonError } from "@/lib/api-helpers";

export async function POST(req: NextRequest) {
  if (!verifySameOrigin(req)) {
    return jsonError("Invalid request origin", 403);
  }
  const auth = await getAuthContext(req);
  if (auth) {
    await prisma.session.update({
      where: { id: auth.sessionId },
      data: { revokedAt: new Date() },
    });
    await recordAuditLog(auth.user.id, "AUTH_LOGOUT", req);
  }
  await clearAuthCookies();
  return NextResponse.json({ ok: true });
}
