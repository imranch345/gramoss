import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@gramoss/db";
import { guardMutation, jsonError, parseBody } from "@/lib/api-helpers";
import {
  decryptSecret,
  generateBackupCodes,
  verifyTotpCode,
} from "@/lib/security/crypto";
import { recordAuditLog } from "@/lib/security/session";

const verifySchema = z.object({
  code: z.string().trim().regex(/^\d{6}$/, "Enter a 6-digit code"),
});

export async function POST(req: NextRequest) {
  const guard = await guardMutation(req, "auth");
  if (!guard.ok) return guard.response;

  const parsed = await parseBody(req, verifySchema);
  if (!parsed.ok) return parsed.response;

  const user = guard.auth.user;
  if (!user.twoFactorSecretEnc) {
    return jsonError("2FA setup has not been started", 400);
  }

  const secret = decryptSecret(user.twoFactorSecretEnc);
  if (!verifyTotpCode(secret, parsed.data.code)) {
    return jsonError("Invalid 6-digit verification code", 400);
  }

  const backup = generateBackupCodes(8);
  await prisma.user.update({
    where: { id: user.id },
    data: {
      twoFactorEnabled: true,
      backupCodesHash: backup.hashed,
    },
  });

  await recordAuditLog(user.id, "SECURITY_2FA_ENABLED", req);

  return NextResponse.json({
    enabled: true,
    backupCodes: backup.plain,
  });
}
