import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@gramoss/db";
import { sanitizePlainText, upsertNoteSchema, type NoteDTO } from "@gramoss/shared";
import { guardMutation, jsonError, parseBody } from "@/lib/api-helpers";
import {
  USER_SUMMARY_SELECT,
  getAcceptedFollowingIds,
  getBlockedUserIds,
  toUserSummary,
} from "@/lib/queries";
import { getAuthContext } from "@/lib/security/session";

const NOTE_TTL_MS = 24 * 60 * 60 * 1000;

function toNoteDTO(
  note: {
    id: string;
    userId: string;
    text: string;
    createdAt: Date;
    expiresAt: Date;
    user: {
      id: string;
      username: string;
      displayName: string;
      avatarUrl: string | null;
      isVerified: boolean;
      isPrivate: boolean;
    };
  },
  viewerId: string
): NoteDTO {
  return {
    id: note.id,
    userId: note.userId,
    text: note.text,
    createdAt: note.createdAt.toISOString(),
    expiresAt: note.expiresAt.toISOString(),
    author: toUserSummary(note.user, note.userId === viewerId ? null : "ACCEPTED"),
  };
}

export async function GET(req: NextRequest) {
  const auth = await getAuthContext(req);
  if (!auth) return jsonError("Authentication required", 401);

  const [blocked, following, mutes] = await Promise.all([
    getBlockedUserIds(auth.user.id),
    getAcceptedFollowingIds(auth.user.id),
    prisma.mute.findMany({
      where: { muterId: auth.user.id },
      select: { mutedId: true },
    }),
  ]);

  const excluded = new Set([...blocked, ...mutes.map((m) => m.mutedId)]);
  const visibleUserIds = [
    auth.user.id,
    ...Array.from(following).filter((id) => !excluded.has(id)),
  ];

  const rows = await prisma.note.findMany({
    where: {
      userId: { in: visibleUserIds },
      expiresAt: { gt: new Date() },
    },
    include: { user: { select: USER_SUMMARY_SELECT } },
    orderBy: { updatedAt: "desc" },
    take: 50,
  });

  const notes = rows.map((row) => toNoteDTO(row, auth.user.id));
  notes.sort((a, b) => (a.userId === auth.user.id ? -1 : b.userId === auth.user.id ? 1 : 0));

  return NextResponse.json({ notes });
}

export async function POST(req: NextRequest) {
  const guard = await guardMutation(req, "write");
  if (!guard.ok) return guard.response;

  const parsed = await parseBody(req, upsertNoteSchema);
  if (!parsed.ok) return parsed.response;

  const cleanText = sanitizePlainText(parsed.data.text);
  const expiresAt = new Date(Date.now() + NOTE_TTL_MS);

  const note = await prisma.note.upsert({
    where: { userId: guard.auth.user.id },
    update: { text: cleanText, expiresAt },
    create: { userId: guard.auth.user.id, text: cleanText, expiresAt },
    include: { user: { select: USER_SUMMARY_SELECT } },
  });

  return NextResponse.json({ note: toNoteDTO(note, guard.auth.user.id) });
}

export async function DELETE(req: NextRequest) {
  const guard = await guardMutation(req, "write");
  if (!guard.ok) return guard.response;

  await prisma.note.deleteMany({ where: { userId: guard.auth.user.id } });
  return NextResponse.json({ ok: true });
}
