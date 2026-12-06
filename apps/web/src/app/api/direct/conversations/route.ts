import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@gramoss/db";
import { guardMutation, jsonError, parseBody } from "@/lib/api-helpers";
import { toUserSummary } from "@/lib/queries";
import { getAuthContext } from "@/lib/security/session";

export async function GET(req: NextRequest) {
  const auth = await getAuthContext(req);
  if (!auth) return jsonError("Authentication required", 401);

  const memberships = await prisma.conversationParticipant.findMany({
    where: { userId: auth.user.id },
    include: {
      conversation: {
        include: {
          participants: {
            include: {
              user: {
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
          messages: {
            orderBy: { createdAt: "desc" },
            take: 1,
          },
        },
      },
    },
    orderBy: {
      conversation: { lastMessageAt: "desc" },
    },
  });

  return NextResponse.json({
    conversations: memberships.map((m) => {
      const last = m.conversation.messages[0] ?? null;
      const others = m.conversation.participants
        .filter((p) => p.userId !== auth.user.id)
        .map((p) => toUserSummary(p.user));

      const unreadCount =
        last &&
        last.senderId !== auth.user.id &&
        (!m.lastReadAt || last.createdAt > m.lastReadAt)
          ? 1
          : 0;

      return {
        id: m.conversation.id,
        isGroup: m.conversation.isGroup,
        title: m.conversation.title,
        isGeneral: m.isGeneral,
        isAccepted: m.isAccepted,
        unreadCount,
        lastMessageAt: m.conversation.lastMessageAt.toISOString(),
        participants: others,
        lastMessage: last
          ? {
              id: last.id,
              conversationId: last.conversationId,
              senderId: last.senderId,
              text: last.text,
              mediaUrl: last.mediaUrl,
              sharedPostId: last.sharedPostId,
              reaction: last.reaction,
              createdAt: last.createdAt.toISOString(),
            }
          : null,
      };
    }),
  });
}

const createConvoSchema = z.object({
  recipientUsername: z.string().trim().min(1),
});

export async function POST(req: NextRequest) {
  const guard = await guardMutation(req, "write");
  if (!guard.ok) return guard.response;

  const parsed = await parseBody(req, createConvoSchema);
  if (!parsed.ok) return parsed.response;

  const recipient = await prisma.user.findUnique({
    where: { username: parsed.data.recipientUsername.toLowerCase() },
  });
  if (!recipient) return jsonError("Recipient not found", 404);
  if (recipient.id === guard.auth.user.id) {
    return jsonError("Cannot start a direct conversation with yourself", 400);
  }

  // Check if 1:1 thread already exists
  const existing = await prisma.conversation.findFirst({
    where: {
      isGroup: false,
      AND: [
        { participants: { some: { userId: guard.auth.user.id } } },
        { participants: { some: { userId: recipient.id } } },
      ],
    },
  });

  if (existing) {
    return NextResponse.json({ conversationId: existing.id });
  }

  const created = await prisma.conversation.create({
    data: {
      isGroup: false,
      participants: {
        create: [
          { userId: guard.auth.user.id, isAccepted: true },
          { userId: recipient.id, isAccepted: true },
        ],
      },
    },
  });

  return NextResponse.json({ conversationId: created.id }, { status: 201 });
}

const updateMembershipSchema = z.object({
  conversationId: z.string().cuid(),
  isAccepted: z.boolean().optional(),
  isGeneral: z.boolean().optional(),
});

export async function PATCH(req: NextRequest) {
  const guard = await guardMutation(req, "write");
  if (!guard.ok) return guard.response;

  const parsed = await parseBody(req, updateMembershipSchema);
  if (!parsed.ok) return parsed.response;

  const updated = await prisma.conversationParticipant.updateMany({
    where: {
      conversationId: parsed.data.conversationId,
      userId: guard.auth.user.id,
    },
    data: {
      ...(parsed.data.isAccepted !== undefined && {
        isAccepted: parsed.data.isAccepted,
      }),
      ...(parsed.data.isGeneral !== undefined && {
        isGeneral: parsed.data.isGeneral,
      }),
    },
  });

  if (updated.count === 0) return jsonError("Conversation not found", 404);
  return NextResponse.json({ ok: true });
}
