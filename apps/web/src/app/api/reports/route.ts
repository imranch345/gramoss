import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@gramoss/db";
import { createReportSchema, sanitizePlainText } from "@gramoss/shared";
import { guardMutation, parseBody } from "@/lib/api-helpers";

export async function POST(req: NextRequest) {
  const guard = await guardMutation(req, "write");
  if (!guard.ok) return guard.response;

  const parsed = await parseBody(req, createReportSchema);
  if (!parsed.ok) return parsed.response;

  const report = await prisma.report.create({
    data: {
      reporterId: guard.auth.user.id,
      targetType: parsed.data.targetType,
      targetId: parsed.data.targetId,
      reason: parsed.data.reason,
      details: parsed.data.details ? sanitizePlainText(parsed.data.details) : null,
    },
  });

  return NextResponse.json({ reportId: report.id, status: report.status }, { status: 201 });
}
