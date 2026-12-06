import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@gramoss/db";
import { sanitizePlainText, sendMessageSchema } from "@gramoss/shared";
import { guardMutation, jsonError, parseBody } from "@/lib/api-helpers";
import { getAuthContext } from "@/lib/security/session";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await getAuthContext(req);
  if (!auth) return jsonError("Authentication required", 401);

  const { id: conversationId } = await context.params;
  const participant = await prisma.conversationParticipant.findUnique({
    where: {
      conversationId_userId: { conversationId, userId: auth.user.id },
    },
  });
  if (!participant) return jsonError("Conversation not found", 404);

  const messages = await prisma.message.findMany({
    where: { conversationId },
    orderBy: { createdAt: "asc" },
    take: 100,
  });

  await prisma.conversationParticipant.update({
    where: { id: participant.id },
    data: { lastReadAt: new Date() },
  });

  return NextResponse.json({
    messages: messages.map((m) => ({
      id: m.id,
      conversationId: m.conversationId,
      senderId: m.senderId,
      text: m.text,
      mediaUrl: m.mediaUrl,
      sharedPostId: m.sharedPostId,
      reaction: m.reaction,
      createdAt: m.createdAt.toISOString(),
    })),
  });
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const guard = await guardMutation(req, "write");
  if (!guard.ok) return guard.response;

  const { id: conversationId } = await context.params;
  const participant = await prisma.conversationParticipant.findUnique({
    where: {
      conversationId_userId: { conversationId, userId: guard.auth.user.id },
    },
  });
  if (!participant) return jsonError("Conversation not found", 404);

  const parsed = await parseBody(req, sendMessageSchema);
  if (!parsed.ok) return parsed.response;

  const [message] = await prisma.$transaction([
    prisma.message.create({
      data: {
        conversationId,
        senderId: guard.auth.user.id,
        text: parsed.data.text ? sanitizePlainText(parsed.data.text) : null,
        mediaUrl: parsed.data.mediaUrl ?? null,
        sharedPostId: parsed.data.sharedPostId ?? null,
      },
    }),
    prisma.conversation.update({
      where: { id: conversationId },
      data: { lastMessageAt: new Date() },
    }),
  ]);

  return NextResponse.json(
    {
      message: {
        id: message.id,
        conversationId: message.conversationId,
        senderId: message.senderId,
        text: message.text,
        mediaUrl: message.mediaUrl,
        sharedPostId: message.sharedPostId,
        reaction: message.reaction,
        createdAt: message.createdAt.toISOString(),
      },
    },
    { status: 201 }
  );
}

const reactSchema = z.object({
  messageId: z.string().cuid(),
  reaction: z.string().max(10).nullable(),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const guard = await guardMutation(req, "write");
  if (!guard.ok) return guard.response;

  const { id: conversationId } = await context.params;
  const participant = await prisma.conversationParticipant.findUnique({
    where: {
      conversationId_userId: { conversationId, userId: guard.auth.user.id },
    },
  });
  if (!participant) return jsonError("Conversation not found", 404);

  const parsed = await parseBody(req, reactSchema);
  if (!parsed.ok) return parsed.response;

  const updated = await prisma.message.updateMany({
    where: { id: parsed.data.messageId, conversationId },
    data: { reaction: parsed.data.reaction },
  });

  if (updated.count === 0) return jsonError("Message not found", 404);
  return NextResponse.json({ ok: true });
}
