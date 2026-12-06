import { NextRequest, NextResponse } from "next/server";
import { FollowStatus, prisma } from "@gramoss/db";
import {
  getAcceptedFollowingIds,
  getActiveStoryGroups,
  getBlockedUserIds,
  hydratePosts,
  toUserSummary,
} from "@/lib/queries";
import { getAuthContext } from "@/lib/security/session";

export async function GET(req: NextRequest) {
  const auth = await getAuthContext(req);
  const viewerId = auth?.user.id ?? null;

  const [blocked, following, mutedRows] = await Promise.all([
    getBlockedUserIds(viewerId),
    getAcceptedFollowingIds(viewerId),
    viewerId
      ? prisma.mute.findMany({
          where: { muterId: viewerId, mutePosts: true },
          select: { mutedId: true },
        })
      : Promise.resolve([]),
  ]);

  const excludedIds = new Set<string>([...blocked, ...mutedRows.map((m) => m.mutedId)]);

  const posts = await prisma.post.findMany({
    where: {
      authorId: { notIn: Array.from(excludedIds) },
      OR: [
        { author: { isPrivate: false } },
        ...(viewerId
          ? [{ authorId: viewerId }, { authorId: { in: Array.from(following) } }]
          : []),
      ],
    },
    include: {
      author: {
        select: {
          id: true,
          username: true,
          displayName: true,
          avatarUrl: true,
          isVerified: true,
          isPrivate: true,
        },
      },
      media: { orderBy: { order: "asc" } },
      comments: {
        where: { parentId: null },
        take: 2,
        orderBy: { createdAt: "desc" },
        include: {
          author: {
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
      },
    },
    orderBy: { createdAt: "desc" },
    take: 25,
  });

  const [hydratedPosts, storyGroups, suggestedUsers] = await Promise.all([
    hydratePosts(posts, viewerId),
    getActiveStoryGroups(viewerId),
    prisma.user.findMany({
      where: {
        id: {
          notIn: [
            ...Array.from(excludedIds),
            ...(viewerId ? [viewerId, ...Array.from(following)] : []),
          ],
        },
      },
      select: {
        id: true,
        username: true,
        displayName: true,
        avatarUrl: true,
        isVerified: true,
        isPrivate: true,
      },
      take: 5,
      orderBy: { createdAt: "desc" },
    }),
  ]);

  // Check pending follow requests to suggested users
  const pendingFollows = viewerId
    ? await prisma.follow.findMany({
        where: {
          followerId: viewerId,
          followingId: { in: suggestedUsers.map((u) => u.id) },
          status: FollowStatus.PENDING,
        },
        select: { followingId: true },
      })
    : [];
  const pendingSet = new Set(pendingFollows.map((f) => f.followingId));

  return NextResponse.json({
    posts: hydratedPosts,
    stories: storyGroups,
    suggestedUsers: suggestedUsers.map((u) =>
      toUserSummary(u, pendingSet.has(u.id) ? "PENDING" : null)
    ),
  });
}
