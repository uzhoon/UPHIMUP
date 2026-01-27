import { NextResponse } from "next/server";
import { processMentorJobs } from "@/server/actions/mentor-async";

/**
 * 멘토 큐 작업 처리 API (크론/스케줄러용)
 * TODO: 실제 큐/스케줄러로 교체
 */
export async function POST(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (secret) {
    const header = req.headers.get("x-cron-secret");
    if (header !== secret) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
  }

  const { searchParams } = new URL(req.url);
  const limitParam = Number(searchParams.get("limit") ?? "5");
  const limit = Number.isFinite(limitParam) ? Math.max(1, limitParam) : 5;

  try {
    const result = await processMentorJobs(limit);
    return NextResponse.json(result);
  } catch (error) {
    console.error("Mentor job process failed:", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}
