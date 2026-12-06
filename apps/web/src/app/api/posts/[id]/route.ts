import { NextRequest, NextResponse } from "next/server";
import { FollowStatus, prisma } from "@gramoss/db";
import { guardMutation, jsonError } from "@/lib/api-helpers";
import { getBlockedUserIds, hydratePosts } from "@/lib/queries";
import { getAuthContext } from "@/lib/security/session";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const auth = await getAuthContext(req);
  const viewerId = auth?.user.id ?? null;

  const post = await prisma.post.findUnique({
    where: { id },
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
        take: 20,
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
  });

  if (!post) return jsonError("Post not found", 404);

  const blocked = await getBlockedUserIds(viewerId);
  if (blocked.has(post.authorId)) {
    return jsonError("Post not found", 404);
  }

  if (post.author.isPrivate && post.authorId !== viewerId) {
    if (!viewerId) return jsonError("This account is private", 403);
    const follow = await prisma.follow.findUnique({
      where: {
        followerId_followingId: {
          followerId: viewerId,
          followingId: post.authorId,
        },
      },
    });
    if (!follow || follow.status !== FollowStatus.ACCEPTED) {
      return jsonError("This account is private", 403);
    }
  }

  const [hydrated] = await hydratePosts([post], viewerId);
  return NextResponse.json({ post: hydrated });
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const guard = await guardMutation(req, "write");
  if (!guard.ok) return guard.response;

  const { id } = await context.params;
  const post = await prisma.post.findUnique({
    where: { id },
    select: { id: true, authorId: true },
  });

  if (!post) return jsonError("Post not found", 404);
  if (post.authorId !== guard.auth.user.id && guard.auth.user.role !== "ADMIN") {
    return jsonError("Forbidden", 403);
  }

  await prisma.post.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
