import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@gramoss/db";
import { guardMutation, jsonError, parseBody } from "@/lib/api-helpers";
import { verifyPassword } from "@/lib/security/crypto";
import { recordAuditLog } from "@/lib/security/session";

const disableSchema = z.object({
  password: z.string().min(1),
});

export async function POST(req: NextRequest) {
  const guard = await guardMutation(req, "auth");
  if (!guard.ok) return guard.response;

  const parsed = await parseBody(req, disableSchema);
  if (!parsed.ok) return parsed.response;

  if (!verifyPassword(parsed.data.password, guard.auth.user.passwordHash)) {
    return jsonError("Incorrect password", 401);
  }

  await prisma.user.update({
    where: { id: guard.auth.user.id },
    data: {
      twoFactorEnabled: false,
      twoFactorSecretEnc: null,
      backupCodesHash: [],
    },
  });

  await recordAuditLog(guard.auth.user.id, "SECURITY_2FA_DISABLED", req);
  return NextResponse.json({ enabled: false });
}
