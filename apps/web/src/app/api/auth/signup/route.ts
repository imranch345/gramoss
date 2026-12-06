import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@gramoss/db";
import { signupSchema } from "@gramoss/shared";
import { guardMutation, jsonError, parseBody } from "@/lib/api-helpers";
import { hashPassword } from "@/lib/security/crypto";
import {
  createAuthSession,
  recordAuditLog,
  setAuthCookies,
} from "@/lib/security/session";

export async function POST(req: NextRequest) {
  const guard = await guardMutation(req, "auth", false);
  if (!guard.ok) return guard.response;

  const parsed = await parseBody(req, signupSchema);
  if (!parsed.ok) return parsed.response;

  const { email, username, displayName, password } = parsed.data;
  const normalizedEmail = email.toLowerCase();

  const existing = await prisma.user.findFirst({
    where: {
      OR: [{ email: normalizedEmail }, { username }],
    },
    select: { id: true, email: true, username: true },
  });

  if (existing) {
    if (existing.email === normalizedEmail) {
      return jsonError("An account with this email already exists", 409);
    }
    return jsonError("This username isn't available. Please try another.", 409);
  }

  const user = await prisma.user.create({
    data: {
      email: normalizedEmail,
      username,
      displayName,
      passwordHash: hashPassword(password),
    },
  });

  const { accessToken, refreshToken, expiresAt } = await createAuthSession(user, req);
  await setAuthCookies(accessToken, refreshToken, expiresAt);
  await recordAuditLog(user.id, "AUTH_SIGNUP", req);

  return NextResponse.json(
    {
      user: {
        id: user.id,
        username: user.username,
        displayName: user.displayName,
        avatarUrl: user.avatarUrl,
        isVerified: user.isVerified,
        isPrivate: user.isPrivate,
      },
      accessToken,
    },
    { status: 201 }
  );
}
