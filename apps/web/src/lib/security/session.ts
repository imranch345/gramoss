import { cookies, headers } from "next/headers";
import { NextRequest } from "next/server";
import { prisma, User } from "@gramoss/db";
import {
  generateRefreshToken,
  hashToken,
  signAccessToken,
  verifyAccessToken,
} from "./crypto";

export const ACCESS_COOKIE_NAME = "gramoss_access";
export const REFRESH_COOKIE_NAME = "gramoss_refresh";

const REFRESH_TTL_DAYS = 30;

export function getRequestMeta(req?: NextRequest) {
  if (req) {
    const ip =
      req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      req.headers.get("x-real-ip") ||
      "127.0.0.1";
    const userAgent = req.headers.get("user-agent") || "";
    return { ipAddress: ip, userAgent };
  }
  return { ipAddress: "127.0.0.1", userAgent: "" };
}

export function inferDeviceName(userAgent: string): string {
  const ua = userAgent.toLowerCase();
  if (ua.includes("iphone")) return "iPhone App / Safari";
  if (ua.includes("android")) return "Android Device";
  if (ua.includes("mac os") || ua.includes("macintosh")) return "macOS Browser";
  if (ua.includes("windows")) return "Windows Browser";
  if (ua.includes("linux")) return "Linux Browser";
  if (ua.includes("expo")) return "GramOSS Mobile App";
  return "Web Session";
}

export async function createAuthSession(
  user: Pick<User, "id" | "role">,
  req?: NextRequest
) {
  const meta = getRequestMeta(req);
  const refreshToken = generateRefreshToken();
  const refreshTokenHash = hashToken(refreshToken);
  const expiresAt = new Date(Date.now() + REFRESH_TTL_DAYS * 24 * 60 * 60 * 1000);

  const session = await prisma.session.create({
    data: {
      userId: user.id,
      refreshTokenHash,
      deviceName: inferDeviceName(meta.userAgent),
      userAgent: meta.userAgent.slice(0, 300),
      ipAddress: meta.ipAddress.slice(0, 64),
      expiresAt,
    },
  });

  const accessToken = signAccessToken(user.id, session.id, user.role);

  return { session, accessToken, refreshToken, expiresAt };
}

export async function setAuthCookies(accessToken: string, refreshToken: string, expiresAt: Date) {
  const cookieStore = await cookies();
  const isProd = process.env.NODE_ENV === "production";

  cookieStore.set(ACCESS_COOKIE_NAME, accessToken, {
    httpOnly: true,
    sameSite: "lax",
    secure: isProd,
    path: "/",
    maxAge: 15 * 60,
  });

  cookieStore.set(REFRESH_COOKIE_NAME, refreshToken, {
    httpOnly: true,
    sameSite: "lax",
    secure: isProd,
    path: "/",
    expires: expiresAt,
  });
}

export async function clearAuthCookies() {
  const cookieStore = await cookies();
  cookieStore.delete(ACCESS_COOKIE_NAME);
  cookieStore.delete(REFRESH_COOKIE_NAME);
}

export interface AuthContext {
  user: User;
  sessionId: string;
}

export async function getAuthContext(req?: NextRequest): Promise<AuthContext | null> {
  try {
    let bearerToken: string | null = null;
    if (req) {
      const authHeader = req.headers.get("authorization");
      if (authHeader?.startsWith("Bearer ")) {
        bearerToken = authHeader.slice(7).trim();
      }
    } else {
      const h = await headers();
      const authHeader = h.get("authorization");
      if (authHeader?.startsWith("Bearer ")) {
        bearerToken = authHeader.slice(7).trim();
      }
    }

    const cookieStore = await cookies();
    const accessToken = bearerToken || cookieStore.get(ACCESS_COOKIE_NAME)?.value;

    if (accessToken) {
      const payload = verifyAccessToken(accessToken);
      if (payload) {
        const session = await prisma.session.findUnique({
          where: { id: payload.sid },
          include: { user: true },
        });
        if (session && !session.revokedAt && session.expiresAt > new Date()) {
          return { user: session.user, sessionId: session.id };
        }
      }
    }

    const refreshToken = cookieStore.get(REFRESH_COOKIE_NAME)?.value;
    if (!refreshToken) return null;

    const refreshHash = hashToken(refreshToken);
    const session = await prisma.session.findUnique({
      where: { refreshTokenHash: refreshHash },
      include: { user: true },
    });

    if (!session || session.revokedAt || session.expiresAt <= new Date()) {
      return null;
    }

    await prisma.session.update({
      where: { id: session.id },
      data: { lastUsedAt: new Date() },
    });

    return { user: session.user, sessionId: session.id };
  } catch {
    return null;
  }
}

export function verifySameOrigin(req: NextRequest): boolean {
  // Mobile Bearer API clients do not rely on browser cookies
  if (req.headers.get("authorization")?.startsWith("Bearer ")) {
    return true;
  }
  const origin = req.headers.get("origin");
  const host = req.headers.get("host");
  if (!origin || !host) return true;
  try {
    const parsed = new URL(origin);
    return parsed.host === host;
  } catch {
    return false;
  }
}

export async function recordAuditLog(
  userId: string,
  action: string,
  req?: NextRequest,
  metadata?: Record<string, unknown>
) {
  const meta = getRequestMeta(req);
  try {
    await prisma.auditLog.create({
      data: {
        userId,
        action,
        ipAddress: meta.ipAddress.slice(0, 64),
        userAgent: meta.userAgent.slice(0, 300),
        metadata: metadata ? JSON.parse(JSON.stringify(metadata)) : undefined,
      },
    });
  } catch {
    // Do not break user flow if audit logging fails in degraded DB mode
  }
}
