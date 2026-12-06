import crypto from "node:crypto";
import { PrismaClient, MediaType, FollowStatus } from "@prisma/client";

const prisma = new PrismaClient();

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `scrypt:${salt}:${derived}`;
}

async function main() {
  console.log("Seeding GramOSS database...");

  const passwordHash = hashPassword("GramOSS#2026!");

  const usersData = [
    {
      username: "alex.studio",
      email: "alex@gramoss.org",
      displayName: "Alex Rivera",
      bio: "Visual designer & urban photographer.\nCapturing light in Tokyo & SF.\nBuilt with GramOSS.",
      website: "https://gramoss.org",
      avatarUrl: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=300&q=80",
      isVerified: true,
      isPrivate: false,
    },
    {
      username: "maya.lens",
      email: "maya@gramoss.org",
      displayName: "Maya Lin",
      bio: "Film photography · 35mm · Architecture",
      website: "https://mayalens.example",
      avatarUrl: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=300&q=80",
      isVerified: true,
      isPrivate: false,
    },
    {
      username: "kai.motion",
      email: "kai@gramoss.org",
      displayName: "Kai Takahashi",
      bio: "Short-form filmmaker & colorist",
      website: "",
      avatarUrl: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=300&q=80",
      isVerified: false,
      isPrivate: false,
    },
    {
      username: "elena.minimal",
      email: "elena@gramoss.org",
      displayName: "Elena Rostova",
      bio: "Minimalist interiors & ceramic studio",
      website: "https://minimal.example",
      avatarUrl: "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=300&q=80",
      isVerified: true,
      isPrivate: false,
    },
    {
      username: "dev.opensource",
      email: "dev@gramoss.org",
      displayName: "GramOSS Maintainers",
      bio: "Open-source social platform engineering.\nNext.js + Expo + PostgreSQL + Redis.",
      website: "https://github.com/gramoss",
      avatarUrl: "https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?w=300&q=80",
      isVerified: true,
      isPrivate: false,
    },
  ];

  const users = [];
  for (const u of usersData) {
    const user = await prisma.user.upsert({
      where: { username: u.username },
      update: {},
      create: { ...u, passwordHash },
    });
    users.push(user);
  }

  const [alex, maya, kai, elena, dev] = users;
  if (!alex || !maya || !kai || !elena || !dev) {
    throw new Error("Failed to seed base users");
  }

  // Follow graph
  const followPairs: Array<[string, string]> = [
    [alex.id, maya.id],
    [alex.id, kai.id],
    [alex.id, elena.id],
    [maya.id, alex.id],
    [maya.id, elena.id],
    [kai.id, alex.id],
    [elena.id, alex.id],
    [dev.id, alex.id],
  ];

  for (const [followerId, followingId] of followPairs) {
    await prisma.follow.upsert({
      where: { followerId_followingId: { followerId, followingId } },
      update: {},
      create: { followerId, followingId, status: FollowStatus.ACCEPTED },
    });
  }

  // Sample Posts & Reels
  const existingPosts = await prisma.post.count();
  if (existingPosts === 0) {
    const post1 = await prisma.post.create({
      data: {
        authorId: maya.id,
        caption: "Golden hour reflections across Shibuya crossing. Shot on 35mm. #tokyo #streetphotography #goldenhour",
        location: "Shibuya, Tokyo",
        aspectRatio: "4:5",
        likesCount: 1284,
        commentsCount: 2,
        media: {
          create: [
            {
              url: "https://images.unsplash.com/photo-1540959733332-eab4deabeeaf?w=1080&q=85",
              type: MediaType.IMAGE,
              width: 1080,
              height: 1350,
              order: 0,
              altText: "Tokyo skyline at sunset",
            },
            {
              url: "https://images.unsplash.com/photo-1503899036084-c55de92a132d?w=1080&q=85",
              type: MediaType.IMAGE,
              width: 1080,
              height: 1350,
              order: 1,
              altText: "Neon alley in Tokyo",
            },
          ],
        },
        comments: {
          create: [
            { authorId: alex.id, text: "The color grading on slide 2 is unreal!" },
            { authorId: elena.id, text: "Need to visit Tokyo next spring." },
          ],
        },
      },
    });

    await prisma.post.create({
      data: {
        authorId: elena.id,
        caption: "Morning light inside the Kyoto studio. Quiet spaces inspire clean design. #minimalism #architecture",
        location: "Kyoto, Japan",
        aspectRatio: "1:1",
        likesCount: 842,
        commentsCount: 1,
        media: {
          create: [
            {
              url: "https://images.unsplash.com/photo-1513694203232-719a280e022f?w=1080&q=85",
              type: MediaType.IMAGE,
              width: 1080,
              height: 1080,
              order: 0,
              altText: "Minimalist sunlight interior",
            },
          ],
        },
        comments: {
          create: [{ authorId: maya.id, text: "Pure serenity." }],
        },
      },
    });

    await prisma.post.create({
      data: {
        authorId: kai.id,
        caption: "Night rain cinematography test — handheld 60fps. #reels #cinematography #nightwalk",
        location: "Seoul, South Korea",
        aspectRatio: "9:16",
        isReel: true,
        audioName: "Original Audio · kai.motion",
        likesCount: 4510,
        viewsCount: 48200,
        media: {
          create: [
            {
              url: "https://images.unsplash.com/photo-1519608487953-e999c86e7455?w=1080&q=85",
              type: MediaType.IMAGE,
              width: 1080,
              height: 1920,
              order: 0,
              altText: "Neon street scene",
            },
          ],
        },
      },
    });

    await prisma.post.create({
      data: {
        authorId: alex.id,
        caption: "Alpine ridge above Lake Como before sunrise. #mountains #travel #landscape",
        location: "Lake Como, Italy",
        aspectRatio: "1:1",
        likesCount: 2190,
        media: {
          create: [
            {
              url: "https://images.unsplash.com/photo-1506744038136-46273834b3fb?w=1080&q=85",
              type: MediaType.IMAGE,
              width: 1080,
              height: 1080,
              order: 0,
              altText: "Mountain lake sunrise",
            },
          ],
        },
      },
    });

    // Stories (valid for 24h)
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
    await prisma.story.createMany({
      data: [
        {
          authorId: maya.id,
          mediaUrl: "https://images.unsplash.com/photo-1480796927426-f609979314bd?w=900&q=85",
          mediaType: MediaType.IMAGE,
          caption: "Morning walk in Tokyo",
          expiresAt,
        },
        {
          authorId: kai.id,
          mediaUrl: "https://images.unsplash.com/photo-1514565131-fce0801e5785?w=900&q=85",
          mediaType: MediaType.IMAGE,
          caption: "Editing tonight's reel",
          expiresAt,
        },
        {
          authorId: elena.id,
          mediaUrl: "https://images.unsplash.com/photo-1505691938895-1758d7feb511?w=900&q=85",
          mediaType: MediaType.IMAGE,
          caption: "New studio corner",
          expiresAt,
        },
        {
          authorId: dev.id,
          mediaUrl: "https://images.unsplash.com/photo-1555066931-4365d14bab8c?w=900&q=85",
          mediaType: MediaType.IMAGE,
          caption: "GramOSS v0.1 open source release",
          expiresAt,
        },
      ],
    });

    // Direct message thread between Alex and Maya
    const convo = await prisma.conversation.create({
      data: {
        participants: {
          create: [{ userId: alex.id }, { userId: maya.id }],
        },
        messages: {
          create: [
            { senderId: maya.id, text: "Hey Alex! Loved your Lake Como shot." },
            { senderId: alex.id, text: "Thanks Maya! Are you still shooting on 35mm in Shibuya?" },
            { senderId: maya.id, text: "Yes! Just uploaded a new carousel.", sharedPostId: post1.id },
          ],
        },
      },
    });

    // Notification
    await prisma.notification.create({
      data: {
        recipientId: alex.id,
        actorId: maya.id,
        type: "LIKE",
        postId: post1.id,
        message: "liked your photo.",
      },
    });

    console.log(`Seeded conversation ${convo.id} and sample feed items.`);
  }

  console.log("Seed complete. Demo login: alex.studio / GramOSS#2026!");
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
