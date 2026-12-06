import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@gramoss/db";
import { loginSchema } from "@gramoss/shared";
import { guardMutation, jsonError, parseBody } from "@/lib/api-helpers";
import {
  decryptSecret,
  hashToken,
  verifyPassword,
  verifyTotpCode,
} from "@/lib/security/crypto";
import {
  createAuthSession,
  recordAuditLog,
  setAuthCookies,
} from "@/lib/security/session";

const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_MINUTES = 15;

export async function POST(req: NextRequest) {
  const guard = await guardMutation(req, "auth", false);
  if (!guard.ok) return guard.response;

  const parsed = await parseBody(req, loginSchema);
  if (!parsed.ok) return parsed.response;

  const identifier = parsed.data.identifier.toLowerCase();
  const user = await prisma.user.findFirst({
    where: {
      OR: [{ username: identifier }, { email: identifier }],
    },
  });

  if (!user) {
    return jsonError("Sorry, your password or username was incorrect.", 401);
  }

  if (user.lockedUntil && user.lockedUntil > new Date()) {
    return jsonError(
      "Account temporarily locked due to repeated failed login attempts. Try again later.",
      423
    );
  }

  const validPassword = verifyPassword(parsed.data.password, user.passwordHash);
  if (!validPassword) {
    const attempts = user.failedLoginAttempts + 1;
    const lockedUntil =
      attempts >= MAX_FAILED_ATTEMPTS
        ? new Date(Date.now() + LOCKOUT_MINUTES * 60 * 1000)
        : null;

    await prisma.user.update({
      where: { id: user.id },
      data: { failedLoginAttempts: attempts, lockedUntil },
    });
    await recordAuditLog(user.id, "AUTH_LOGIN_FAILED", req, { attempts });
    return jsonError("Sorry, your password or username was incorrect.", 401);
  }

  // Enforce 2FA if enabled
  if (user.twoFactorEnabled && user.twoFactorSecretEnc) {
    const code = parsed.data.totpCode;
    if (!code) {
      return NextResponse.json(
        { requiresTwoFactor: true, message: "Enter your 6-digit authentication code" },
        { status: 200 }
      );
    }

    const secret = decryptSecret(user.twoFactorSecretEnc);
    let verified = verifyTotpCode(secret, code);

    // Check single-use backup code fallback
    if (!verified) {
      const normalizedBackup = code.toUpperCase();
      const hashedBackup = hashToken(normalizedBackup);
      if (user.backupCodesHash.includes(hashedBackup)) {
        verified = true;
        await prisma.user.update({
          where: { id: user.id },
          data: {
            backupCodesHash: user.backupCodesHash.filter((h) => h !== hashedBackup),
          },
        });
        await recordAuditLog(user.id, "AUTH_BACKUP_CODE_USED", req);
      }
    }

    if (!verified) {
      await recordAuditLog(user.id, "AUTH_2FA_FAILED", req);
      return jsonError("Invalid two-factor authentication code.", 401);
    }
  }

  await prisma.user.update({
    where: { id: user.id },
    data: {
      failedLoginAttempts: 0,
      lockedUntil: null,
      lastActiveAt: new Date(),
    },
  });

  const { accessToken, refreshToken, expiresAt } = await createAuthSession(user, req);
  await setAuthCookies(accessToken, refreshToken, expiresAt);
  await recordAuditLog(user.id, "AUTH_LOGIN_SUCCESS", req);

  return NextResponse.json({
    user: {
      id: user.id,
      username: user.username,
      displayName: user.displayName,
      avatarUrl: user.avatarUrl,
      isVerified: user.isVerified,
      isPrivate: user.isPrivate,
      twoFactorEnabled: user.twoFactorEnabled,
    },
    accessToken,
  });
}
