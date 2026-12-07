import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@gramoss/db";
import { jsonError } from "@/lib/api-helpers";
import { USER_SUMMARY_SELECT, toUserSummary } from "@/lib/queries";
import { getAuthContext } from "@/lib/security/session";

export async function GET(req: NextRequest) {
  const auth = await getAuthContext(req);
  if (!auth) return jsonError("Authentication required", 401);

  const mutes = await prisma.mute.findMany({
    where: { muterId: auth.user.id },
    include: {
      muted: { select: USER_SUMMARY_SELECT },
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({
    mutedUsers: mutes.map((m) => toUserSummary(m.muted)),
  });
}
