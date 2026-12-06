import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@gramoss/db";
import {
  createPostSchema,
  extractHashtags,
  sanitizePlainText,
} from "@gramoss/shared";
import { guardMutation, parseBody } from "@/lib/api-helpers";
import { hydratePosts } from "@/lib/queries";

export async function POST(req: NextRequest) {
  const guard = await guardMutation(req, "write");
  if (!guard.ok) return guard.response;

  const parsed = await parseBody(req, createPostSchema);
  if (!parsed.ok) return parsed.response;

  const cleanCaption = sanitizePlainText(parsed.data.caption ?? "");
  const hashtags = extractHashtags(cleanCaption);

  const post = await prisma.$transaction(async (tx) => {
    const created = await tx.post.create({
      data: {
        authorId: guard.auth.user.id,
        caption: cleanCaption,
        location: parsed.data.location ? sanitizePlainText(parsed.data.location) : null,
        aspectRatio: parsed.data.aspectRatio,
        isReel: parsed.data.isReel,
        audioName: parsed.data.audioName
          ? sanitizePlainText(parsed.data.audioName)
          : parsed.data.isReel
            ? `Original Audio · ${guard.auth.user.username}`
            : null,
        hideLikeAndViewCounts: parsed.data.hideLikeAndViewCounts,
        commentsDisabled: parsed.data.commentsDisabled,
        media: {
          create: parsed.data.media.map((m, idx) => ({
            url: m.url,
            thumbnailUrl: m.thumbnailUrl ?? null,
            type: m.type,
            width: m.width,
            height: m.height,
            filterName: m.filterName ?? null,
            altText: m.altText ?? null,
            order: idx,
          })),
        },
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

    for (const tagName of hashtags) {
      const tag = await tx.hashtag.upsert({
        where: { name: tagName },
        update: { postsCount: { increment: 1 } },
        create: { name: tagName, postsCount: 1 },
      });
      await tx.postHashtag.create({
        data: { postId: created.id, hashtagId: tag.id },
      });
    }

    return created;
  });

  const [hydrated] = await hydratePosts([post], guard.auth.user.id);
  return NextResponse.json({ post: hydrated }, { status: 201 });
}
