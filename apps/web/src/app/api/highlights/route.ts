import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@gramoss/db";
import { createHighlightSchema, sanitizePlainText } from "@gramoss/shared";
import { guardMutation, jsonError, parseBody } from "@/lib/api-helpers";
import { getAuthContext } from "@/lib/security/session";

export async function GET(req: NextRequest) {
  const auth = await getAuthContext(req);
  if (!auth) return jsonError("Authentication required", 401);

  const [highlights, archiveStories] = await Promise.all([
    prisma.storyHighlight.findMany({
      where: { userId: auth.user.id },
      include: {
        items: {
          include: {
            story: {
              include: { _count: { select: { views: true } } },
            },
          },
          orderBy: { order: "asc" },
        },
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.story.findMany({
      where: { authorId: auth.user.id },
      orderBy: { createdAt: "desc" },
      take: 40,
    }),
  ]);

  return NextResponse.json({
    highlights: highlights.map((h) => ({
      id: h.id,
      title: h.title,
      coverUrl: h.coverUrl ?? h.items[0]?.story.mediaUrl ?? null,
      createdAt: h.createdAt.toISOString(),
      stories: h.items.map((item) => ({
        id: item.story.id,
        mediaUrl: item.story.mediaUrl,
        mediaType: item.story.mediaType,
        caption: item.story.caption,
        closeFriends: item.story.closeFriends,
        createdAt: item.story.createdAt.toISOString(),
        expiresAt: item.story.expiresAt.toISOString(),
        isViewed: true,
        viewsCount: item.story._count.views,
      })),
    })),
    availableStories: archiveStories.map((s) => ({
      id: s.id,
      mediaUrl: s.mediaUrl,
      mediaType: s.mediaType,
      caption: s.caption,
      closeFriends: s.closeFriends,
      createdAt: s.createdAt.toISOString(),
      expiresAt: s.expiresAt.toISOString(),
      isViewed: true,
      viewsCount: s.viewsCount,
    })),
  });
}

export async function POST(req: NextRequest) {
  const guard = await guardMutation(req, "write");
  if (!guard.ok) return guard.response;

  const parsed = await parseBody(req, createHighlightSchema);
  if (!parsed.ok) return parsed.response;

  const ownedStories = await prisma.story.findMany({
    where: {
      id: { in: parsed.data.storyIds },
      authorId: guard.auth.user.id,
    },
    select: { id: true, mediaUrl: true },
  });

  if (ownedStories.length === 0) {
    return jsonError("Select at least one of your own stories", 400);
  }

  const storyById = new Map(ownedStories.map((s) => [s.id, s]));
  const orderedIds = parsed.data.storyIds.filter((id) => storyById.has(id));
  const firstId = orderedIds[0];
  const coverUrl =
    parsed.data.coverUrl && parsed.data.coverUrl.length > 0
      ? parsed.data.coverUrl
      : firstId
        ? (storyById.get(firstId)?.mediaUrl ?? null)
        : null;

  const created = await prisma.storyHighlight.create({
    data: {
      userId: guard.auth.user.id,
      title: sanitizePlainText(parsed.data.title),
      coverUrl,
      items: {
        create: orderedIds.map((storyId, order) => ({ storyId, order })),
      },
    },
    include: {
      items: {
        include: {
          story: { include: { _count: { select: { views: true } } } },
        },
        orderBy: { order: "asc" },
      },
    },
  });

  return NextResponse.json(
    {
      highlight: {
        id: created.id,
        title: created.title,
        coverUrl: created.coverUrl,
        createdAt: created.createdAt.toISOString(),
        stories: created.items.map((item) => ({
          id: item.story.id,
          mediaUrl: item.story.mediaUrl,
          mediaType: item.story.mediaType,
          caption: item.story.caption,
          closeFriends: item.story.closeFriends,
          createdAt: item.story.createdAt.toISOString(),
          expiresAt: item.story.expiresAt.toISOString(),
          isViewed: true,
          viewsCount: item.story._count.views,
        })),
      },
    },
    { status: 201 }
  );
}
