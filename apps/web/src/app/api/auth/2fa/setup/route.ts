import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@gramoss/db";
import { guardMutation } from "@/lib/api-helpers";
import {
  buildTotpUri,
  encryptSecret,
  generateTotpSecret,
} from "@/lib/security/crypto";
import { recordAuditLog } from "@/lib/security/session";

export async function POST(req: NextRequest) {
  const guard = await guardMutation(req, "auth");
  if (!guard.ok) return guard.response;

  const secret = generateTotpSecret();
  const otpauthUri = buildTotpUri(secret, guard.auth.user.username);

  await prisma.user.update({
    where: { id: guard.auth.user.id },
    data: {
      twoFactorSecretEnc: encryptSecret(secret),
    },
  });

  await recordAuditLog(guard.auth.user.id, "SECURITY_2FA_SETUP_INITIATED", req);

  return NextResponse.json({ secret, otpauthUri });
}
