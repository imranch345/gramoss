import { NextRequest, NextResponse } from "next/server";
import { FollowStatus, prisma } from "@gramoss/db";
import { sanitizePlainText, updateProfileSchema } from "@gramoss/shared";
import { guardMutation, jsonError, parseBody } from "@/lib/api-helpers";
import { hydratePosts } from "@/lib/queries";
import { getAuthContext, recordAuditLog } from "@/lib/security/session";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ username: string }> }
) {
  const { username } = await context.params;
  const auth = await getAuthContext(req);
  const viewerId = auth?.user.id ?? null;

  const user = await prisma.user.findUnique({
    where: { username: username.toLowerCase() },
  });
  if (!user) return jsonError("User not found", 404);

  const isOwnProfile = viewerId === user.id;

  const [blockRecord, followRecord, muteRecord, counts] = await Promise.all([
    viewerId && !isOwnProfile
      ? prisma.block.findFirst({
          where: {
            OR: [
              { blockerId: viewerId, blockedId: user.id },
              { blockerId: user.id, blockedId: viewerId },
            ],
          },
        })
      : Promise.resolve(null),
    viewerId && !isOwnProfile
      ? prisma.follow.findUnique({
          where: {
            followerId_followingId: { followerId: viewerId, followingId: user.id },
          },
        })
      : Promise.resolve(null),
    viewerId && !isOwnProfile
      ? prisma.mute.findUnique({
          where: { muterId_mutedId: { muterId: viewerId, mutedId: user.id } },
        })
      : Promise.resolve(null),
    Promise.all([
      prisma.post.count({ where: { authorId: user.id } }),
      prisma.follow.count({ where: { followingId: user.id, status: FollowStatus.ACCEPTED } }),
      prisma.follow.count({ where: { followerId: user.id, status: FollowStatus.ACCEPTED } }),
    ]),
  ]);

  if (blockRecord && blockRecord.blockerId === user.id) {
    return jsonError("User not found", 404);
  }

  const canViewContent =
    isOwnProfile ||
    !user.isPrivate ||
    followRecord?.status === FollowStatus.ACCEPTED;

  const [posts, savedPosts, activeStories] = canViewContent
    ? await Promise.all([
        prisma.post.findMany({
          where: { authorId: user.id },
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
          orderBy: { createdAt: "desc" },
          take: 30,
        }),
        isOwnProfile
          ? prisma.savedPost.findMany({
              where: { userId: user.id },
              include: {
                post: {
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
                },
              },
              orderBy: { createdAt: "desc" },
              take: 30,
            })
          : Promise.resolve([]),
        prisma.story.findMany({
          where: {
            authorId: user.id,
            expiresAt: { gt: new Date() },
          },
          include: {
            views: viewerId ? { where: { viewerId }, select: { id: true } } : false,
            _count: { select: { views: true } },
          },
          orderBy: { createdAt: "asc" },
        }),
      ])
    : [[], [], []];

  const [hydratedPosts, hydratedSaved] = await Promise.all([
    hydratePosts(posts, viewerId),
    hydratePosts(
      savedPosts.map((s) => s.post),
      viewerId
    ),
  ]);

  const storyGroup =
    activeStories.length > 0
      ? {
          author: {
            id: user.id,
            username: user.username,
            displayName: user.displayName,
            avatarUrl: user.avatarUrl,
            isVerified: user.isVerified,
            isPrivate: user.isPrivate,
          },
          hasUnviewed: activeStories.some((s) => !(s.views && s.views.length > 0)),
          stories: activeStories.map((s) => ({
            id: s.id,
            mediaUrl: s.mediaUrl,
            mediaType: s.mediaType,
            caption: s.caption,
            closeFriends: s.closeFriends,
            createdAt: s.createdAt.toISOString(),
            expiresAt: s.expiresAt.toISOString(),
            isViewed: Boolean(s.views && s.views.length > 0),
            viewsCount: s._count.views,
          })),
        }
      : null;

  return NextResponse.json({
    profile: {
      id: user.id,
      username: user.username,
      displayName: user.displayName,
      bio: user.bio,
      website: user.website,
      avatarUrl: user.avatarUrl,
      isVerified: user.isVerified,
      isPrivate: user.isPrivate,
      isFollowing: followRecord?.status === FollowStatus.ACCEPTED,
      followStatus: followRecord?.status ?? null,
      postsCount: counts[0],
      followersCount: counts[1],
      followingCount: counts[2],
      isOwnProfile,
      isBlocked: blockRecord?.blockerId === viewerId,
      isMuted: Boolean(muteRecord),
      mutualFollowers: [],
    },
    posts: hydratedPosts,
    savedPosts: hydratedSaved,
    storyGroup,
  });
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ username: string }> }
) {
  const guard = await guardMutation(req, "write");
  if (!guard.ok) return guard.response;

  const { username } = await context.params;
  if (guard.auth.user.username !== username.toLowerCase()) {
    return jsonError("Forbidden", 403);
  }

  const parsed = await parseBody(req, updateProfileSchema);
  if (!parsed.ok) return parsed.response;

  const updated = await prisma.user.update({
    where: { id: guard.auth.user.id },
    data: {
      ...(parsed.data.displayName !== undefined && {
        displayName: sanitizePlainText(parsed.data.displayName),
      }),
      ...(parsed.data.bio !== undefined && { bio: sanitizePlainText(parsed.data.bio) }),
      ...(parsed.data.website !== undefined && { website: parsed.data.website }),
      ...(parsed.data.avatarUrl !== undefined && { avatarUrl: parsed.data.avatarUrl }),
      ...(parsed.data.isPrivate !== undefined && { isPrivate: parsed.data.isPrivate }),
      ...(parsed.data.hiddenWords !== undefined && { hiddenWords: parsed.data.hiddenWords }),
    },
  });

  if (parsed.data.isPrivate !== undefined) {
    await recordAuditLog(guard.auth.user.id, "PRIVACY_SETTING_UPDATED", req, {
      isPrivate: parsed.data.isPrivate,
    });
  }

  return NextResponse.json({
    user: {
      id: updated.id,
      username: updated.username,
      displayName: updated.displayName,
      bio: updated.bio,
      website: updated.website,
      avatarUrl: updated.avatarUrl,
      isPrivate: updated.isPrivate,
      hiddenWords: updated.hiddenWords,
    },
  });
}
