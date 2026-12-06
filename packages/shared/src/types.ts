export interface UserSummary {
  id: string;
  username: string;
  displayName: string;
  avatarUrl: string | null;
  isVerified: boolean;
  isPrivate: boolean;
  isFollowing?: boolean;
  followStatus?: "ACCEPTED" | "PENDING" | null;
}

export interface ProfileDetail extends UserSummary {
  bio: string;
  website: string;
  postsCount: number;
  followersCount: number;
  followingCount: number;
  isOwnProfile: boolean;
  isBlocked: boolean;
  isMuted: boolean;
  mutualFollowers: string[];
}

export interface MediaItemDTO {
  id: string;
  url: string;
  thumbnailUrl: string | null;
  type: "IMAGE" | "VIDEO";
  width: number;
  height: number;
  filterName: string | null;
  altText: string | null;
  order: number;
}

export interface CommentDTO {
  id: string;
  postId: string;
  parentId: string | null;
  text: string;
  likesCount: number;
  isLiked: boolean;
  createdAt: string;
  author: UserSummary;
  repliesCount?: number;
}

export interface PostDTO {
  id: string;
  author: UserSummary;
  caption: string;
  location: string | null;
  aspectRatio: string;
  isReel: boolean;
  audioName: string | null;
  hideLikeAndViewCounts: boolean;
  commentsDisabled: boolean;
  likesCount: number;
  commentsCount: number;
  viewsCount: number;
  isLiked: boolean;
  isSaved: boolean;
  createdAt: string;
  media: MediaItemDTO[];
  previewComments: CommentDTO[];
}

export interface StoryItemDTO {
  id: string;
  mediaUrl: string;
  mediaType: "IMAGE" | "VIDEO";
  caption: string | null;
  closeFriends: boolean;
  createdAt: string;
  expiresAt: string;
  isViewed: boolean;
  viewsCount: number;
}

export interface StoryGroupDTO {
  author: UserSummary;
  hasUnviewed: boolean;
  stories: StoryItemDTO[];
}

export interface MessageDTO {
  id: string;
  conversationId: string;
  senderId: string;
  text: string | null;
  mediaUrl: string | null;
  sharedPostId: string | null;
  sharedPost?: PostDTO | null;
  reaction: string | null;
  createdAt: string;
}

export interface ConversationDTO {
  id: string;
  isGroup: boolean;
  title: string | null;
  isGeneral: boolean;
  isAccepted: boolean;
  unreadCount: number;
  lastMessageAt: string;
  participants: UserSummary[];
  lastMessage: MessageDTO | null;
}

export interface NotificationDTO {
  id: string;
  type:
    | "LIKE"
    | "COMMENT"
    | "FOLLOW"
    | "FOLLOW_REQUEST"
    | "FOLLOW_ACCEPTED"
    | "MENTION"
    | "STORY_REPLY"
    | "DM";
  actor: UserSummary;
  postId: string | null;
  postThumbnailUrl: string | null;
  message: string | null;
  isRead: boolean;
  createdAt: string;
}

export interface SessionDTO {
  id: string;
  deviceName: string;
  ipAddress: string;
  lastUsedAt: string;
  createdAt: string;
  isCurrent: boolean;
}

export interface AuditLogDTO {
  id: string;
  action: string;
  ipAddress: string;
  userAgent: string;
  createdAt: string;
  metadata?: Record<string, unknown> | null;
}
