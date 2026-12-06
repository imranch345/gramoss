import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@gramoss/db";
import { jsonError } from "@/lib/api-helpers";
import { toUserSummary } from "@/lib/queries";
import { getAuthContext } from "@/lib/security/session";

export async function GET(req: NextRequest) {
  const auth = await getAuthContext(req);
  if (!auth) return jsonError("Authentication required", 401);

  const blocks = await prisma.block.findMany({
    where: { blockerId: auth.user.id },
    include: {
      blocked: {
        select: {
          id: true,
          username: true,
          displayName: true,
          avatarUrl: true,
          isVerified: true,
          isPrivate: true,
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({
    blockedUsers: blocks.map((b) => toUserSummary(b.blocked)),
  });
}
