import { NextRequest, NextResponse } from "next/server";
import { getAuthContext } from "@/lib/security/session";

export async function GET(req: NextRequest) {
  const auth = await getAuthContext(req);
  if (!auth) {
    return NextResponse.json({ user: null }, { status: 200 });
  }
  const { user } = auth;
  return NextResponse.json({
    user: {
      id: user.id,
      username: user.username,
      email: user.email,
      displayName: user.displayName,
      bio: user.bio,
      website: user.website,
      avatarUrl: user.avatarUrl,
      isVerified: user.isVerified,
      isPrivate: user.isPrivate,
      twoFactorEnabled: user.twoFactorEnabled,
      hiddenWords: user.hiddenWords,
    },
  });
}
