import { z } from "zod";

export const USERNAME_REGEX = /^[a-z0-9._]{3,30}$/;

export const signupSchema = z.object({
  email: z.string().trim().email("Enter a valid email address").max(255),
  username: z
    .string()
    .trim()
    .toLowerCase()
    .regex(
      USERNAME_REGEX,
      "Username must be 3-30 characters using lowercase letters, numbers, periods, or underscores"
    ),
  displayName: z.string().trim().min(1, "Full name is required").max(60),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(128)
    .regex(/[A-Z]/, "Password must include an uppercase letter")
    .regex(/[a-z]/, "Password must include a lowercase letter")
    .regex(/[0-9]/, "Password must include a number"),
});

export const loginSchema = z.object({
  identifier: z.string().trim().min(1, "Username or email is required").max(255),
  password: z.string().min(1, "Password is required").max(128),
  totpCode: z
    .string()
    .trim()
    .regex(/^[A-Za-z0-9-]{6,16}$/, "Invalid verification code")
    .optional(),
});

export const updateProfileSchema = z.object({
  displayName: z.string().trim().min(1).max(60).optional(),
  bio: z.string().max(150).optional(),
  website: z
    .string()
    .trim()
    .max(200)
    .refine(
      (val) => val === "" || /^https?:\/\//i.test(val),
      "Website must start with http:// or https://"
    )
    .optional(),
  avatarUrl: z.string().trim().max(500).nullable().optional(),
  isPrivate: z.boolean().optional(),
  hiddenWords: z.array(z.string().trim().min(1).max(40)).max(50).optional(),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1).max(128),
  newPassword: signupSchema.shape.password,
});

export const createPostSchema = z.object({
  caption: z.string().max(2200).default(""),
  location: z.string().trim().max(100).optional(),
  aspectRatio: z.enum(["1:1", "4:5", "16:9", "9:16"]).default("1:1"),
  isReel: z.boolean().default(false),
  audioName: z.string().trim().max(100).optional(),
  hideLikeAndViewCounts: z.boolean().default(false),
  commentsDisabled: z.boolean().default(false),
  taggedUsernames: z.array(z.string().trim().min(1).max(30)).max(20).optional(),
  media: z
    .array(
      z.object({
        url: z.string().trim().min(1).max(1000),
        thumbnailUrl: z.string().trim().max(1000).optional(),
        type: z.enum(["IMAGE", "VIDEO"]).default("IMAGE"),
        width: z.number().int().min(1).max(8000).default(1080),
        height: z.number().int().min(1).max(8000).default(1080),
        filterName: z.string().trim().max(40).optional(),
        altText: z.string().trim().max(300).optional(),
      })
    )
    .min(1, "At least one image or video is required")
    .max(10, "Maximum 10 carousel items allowed"),
});

export const createCommentSchema = z.object({
  text: z.string().trim().min(1, "Comment cannot be empty").max(1000),
  parentId: z.string().cuid().optional(),
});

export const createStorySchema = z.object({
  mediaUrl: z.string().trim().min(1).max(1000),
  mediaType: z.enum(["IMAGE", "VIDEO"]).default("IMAGE"),
  caption: z.string().trim().max(300).optional(),
  closeFriends: z.boolean().default(false),
});

export const sendMessageSchema = z
  .object({
    text: z.string().trim().max(2000).optional(),
    mediaUrl: z.string().trim().max(1000).optional(),
    sharedPostId: z.string().cuid().optional(),
  })
  .refine(
    (data) => Boolean(data.text || data.mediaUrl || data.sharedPostId),
    "Message must contain text, media, or a shared post"
  );

export const createReportSchema = z.object({
  targetType: z.enum(["USER", "POST", "COMMENT", "STORY", "MESSAGE"]),
  targetId: z.string().min(1).max(100),
  reason: z.enum([
    "SPAM",
    "HARASSMENT",
    "NUDITY",
    "HATE_SPEECH",
    "MISINFORMATION",
    "IMPERSONATION",
    "OTHER",
  ]),
  details: z.string().trim().max(500).optional(),
});

export const upsertNoteSchema = z.object({
  text: z.string().trim().min(1, "Note cannot be empty").max(60, "Maximum 60 characters"),
});

export const createHighlightSchema = z.object({
  title: z.string().trim().min(1, "Title is required").max(40, "Maximum 40 characters"),
  coverUrl: z.string().trim().max(1000).optional(),
  storyIds: z.array(z.string().cuid()).min(1, "Select at least one story").max(30),
});
