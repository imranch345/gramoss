import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@gramoss/db";
import { getBlockedUserIds, toUserSummary } from "@/lib/queries";
import { getAuthContext } from "@/lib/security/session";

export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams.get("q")?.trim() ?? "";
  if (!q) {
    return NextResponse.json({ users: [], hashtags: [] });
  }

  const auth = await getAuthContext(req);
  const blocked = await getBlockedUserIds(auth?.user.id ?? null);
  const cleanTag = q.startsWith("#") ? q.slice(1) : q;

  const [users, hashtags] = await Promise.all([
    prisma.user.findMany({
      where: {
        id: { notIn: Array.from(blocked) },
        OR: [
          { username: { contains: q, mode: "insensitive" } },
          { displayName: { contains: q, mode: "insensitive" } },
        ],
      },
      select: {
        id: true,
        username: true,
        displayName: true,
        avatarUrl: true,
        isVerified: true,
        isPrivate: true,
      },
      take: 10,
    }),
    prisma.hashtag.findMany({
      where: {
        name: { contains: cleanTag.toLowerCase(), mode: "insensitive" },
      },
      orderBy: { postsCount: "desc" },
      take: 6,
    }),
  ]);

  return NextResponse.json({
    users: users.map((u) => toUserSummary(u)),
    hashtags,
  });
}
