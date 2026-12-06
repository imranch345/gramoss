import { NextRequest, NextResponse } from "next/server";
import { FollowStatus, prisma } from "@gramoss/db";
import { jsonError } from "@/lib/api-helpers";
import { toUserSummary } from "@/lib/queries";
import { getAuthContext } from "@/lib/security/session";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ username: string }> }
) {
  const { username } = await context.params;
  const type = req.nextUrl.searchParams.get("type") === "following" ? "following" : "followers";
  const auth = await getAuthContext(req);
  const viewerId = auth?.user.id ?? null;

  const target = await prisma.user.findUnique({
    where: { username: username.toLowerCase() },
  });
  if (!target) return jsonError("User not found", 404);

  const isOwn = viewerId === target.id;
  if (target.isPrivate && !isOwn) {
    const rel = viewerId
      ? await prisma.follow.findUnique({
          where: {
            followerId_followingId: { followerId: viewerId, followingId: target.id },
          },
        })
      : null;
    if (rel?.status !== FollowStatus.ACCEPTED) {
      return jsonError("This account is private", 403);
    }
  }

  const rows =
    type === "followers"
      ? await prisma.follow.findMany({
          where: { followingId: target.id, status: FollowStatus.ACCEPTED },
          include: {
            follower: {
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
          take: 100,
        })
      : await prisma.follow.findMany({
          where: { followerId: target.id, status: FollowStatus.ACCEPTED },
          include: {
            following: {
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
          take: 100,
        });

  const list = rows.map((r) => ("follower" in r ? r.follower : r.following));

  const viewerFollows =
    viewerId && list.length > 0
      ? await prisma.follow.findMany({
          where: {
            followerId: viewerId,
            followingId: { in: list.map((u) => u.id) },
          },
        })
      : [];
  const followMap = new Map(viewerFollows.map((f) => [f.followingId, f.status]));

  return NextResponse.json({
    users: list.map((u) => {
      const status = followMap.get(u.id) ?? null;
      return {
        ...toUserSummary(u),
        isFollowing: status === FollowStatus.ACCEPTED,
        followStatus: status,
      };
    }),
  });
}
