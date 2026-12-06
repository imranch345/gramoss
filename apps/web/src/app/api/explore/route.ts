import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@gramoss/db";
import { getBlockedUserIds, hydratePosts } from "@/lib/queries";
import { getAuthContext } from "@/lib/security/session";

export async function GET(req: NextRequest) {
  const auth = await getAuthContext(req);
  const viewerId = auth?.user.id ?? null;
  const tag = req.nextUrl.searchParams.get("tag")?.toLowerCase().trim();
  const blocked = await getBlockedUserIds(viewerId);

  const posts = await prisma.post.findMany({
    where: {
      authorId: { notIn: Array.from(blocked) },
      author: { isPrivate: false },
      ...(tag
        ? {
            hashtags: {
              some: { hashtag: { name: tag } },
            },
          }
        : {}),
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
    orderBy: [{ likesCount: "desc" }, { createdAt: "desc" }],
    take: 36,
  });

  const hydrated = await hydratePosts(posts, viewerId);
  return NextResponse.json({ posts: hydrated });
}
