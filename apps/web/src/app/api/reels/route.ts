import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@gramoss/db";
import { getAcceptedFollowingIds, getBlockedUserIds, hydratePosts } from "@/lib/queries";
import { getAuthContext } from "@/lib/security/session";

export async function GET(req: NextRequest) {
  const auth = await getAuthContext(req);
  const viewerId = auth?.user.id ?? null;

  const [blocked, following] = await Promise.all([
    getBlockedUserIds(viewerId),
    getAcceptedFollowingIds(viewerId),
  ]);

  const reels = await prisma.post.findMany({
    where: {
      isReel: true,
      authorId: { notIn: Array.from(blocked) },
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
    take: 20,
  });

  return NextResponse.json({ reels: await hydratePosts(reels, viewerId) });
}
