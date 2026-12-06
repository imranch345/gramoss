import { NextRequest, NextResponse } from "next/server";
import { ZodSchema } from "zod";
import { RATE_LIMITS } from "@gramoss/shared";
import { checkRateLimit } from "./security/rate-limit";
import {
  AuthContext,
  getAuthContext,
  getRequestMeta,
  verifySameOrigin,
} from "./security/session";

export function jsonError(message: string, status = 400, extra?: Record<string, unknown>) {
  return NextResponse.json({ error: message, ...extra }, { status });
}

export async function parseBody<T>(req: NextRequest, schema: ZodSchema<T>) {
  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    return { ok: false as const, response: jsonError("Invalid JSON request body", 400) };
  }
  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0]?.message || "Validation failed";
    return { ok: false as const, response: jsonError(firstIssue, 400) };
  }
  return { ok: true as const, data: parsed.data };
}

export async function guardMutation(
  req: NextRequest,
  bucket?: keyof typeof RATE_LIMITS,
  requireSession?: true
): Promise<
  | { ok: true; auth: AuthContext }
  | { ok: false; response: NextResponse }
>;
export async function guardMutation(
  req: NextRequest,
  bucket: keyof typeof RATE_LIMITS,
  requireSession: false
): Promise<
  | { ok: true; auth: null }
  | { ok: false; response: NextResponse }
>;
export async function guardMutation(
  req: NextRequest,
  bucket: keyof typeof RATE_LIMITS = "write",
  requireSession: boolean = true
): Promise<
  | { ok: true; auth: AuthContext | null }
  | { ok: false; response: NextResponse }
> {
  if (!verifySameOrigin(req)) {
    return { ok: false as const, response: jsonError("Invalid request origin", 403) };
  }

  const meta = getRequestMeta(req);
  const limitConfig = RATE_LIMITS[bucket];
  const rl = await checkRateLimit(
    `${bucket}:${meta.ipAddress}`,
    limitConfig.windowMs,
    limitConfig.maxRequests
  );
  if (!rl.allowed) {
    return {
      ok: false as const,
      response: jsonError("Too many requests. Please slow down.", 429),
    };
  }

  if (!requireSession) {
    return { ok: true as const, auth: null };
  }

  const auth = await getAuthContext(req);
  if (!auth) {
    return { ok: false as const, response: jsonError("Authentication required", 401) };
  }

  return { ok: true as const, auth };
}
