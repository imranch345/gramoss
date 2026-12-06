import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@gramoss/db";
import { createStorySchema, sanitizePlainText } from "@gramoss/shared";
import { guardMutation, parseBody } from "@/lib/api-helpers";
import { getActiveStoryGroups } from "@/lib/queries";
import { getAuthContext } from "@/lib/security/session";

export async function GET(req: NextRequest) {
  const auth = await getAuthContext(req);
  const groups = await getActiveStoryGroups(auth?.user.id ?? null);
  return NextResponse.json({ stories: groups });
}

export async function POST(req: NextRequest) {
  const guard = await guardMutation(req, "write");
  if (!guard.ok) return guard.response;

  const parsed = await parseBody(req, createStorySchema);
  if (!parsed.ok) return parsed.response;

  const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
  const story = await prisma.story.create({
    data: {
      authorId: guard.auth.user.id,
      mediaUrl: parsed.data.mediaUrl,
      mediaType: parsed.data.mediaType,
      caption: parsed.data.caption ? sanitizePlainText(parsed.data.caption) : null,
      closeFriends: parsed.data.closeFriends,
      expiresAt,
    },
  });

  return NextResponse.json({ story }, { status: 201 });
}
