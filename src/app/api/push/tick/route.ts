import { timingSafeEqual } from "node:crypto";
import { connection, type NextRequest } from "next/server";
import { pushConfigured, sendDue } from "@/server/push/db";

/** Sends whatever cat messages are due. Called every 15 minutes by the scheduled job (with its token). */
export async function POST(req: NextRequest) {
  await connection();
  const want = process.env.AMPLE_JOB_TOKEN ?? "";
  const got = req.headers.get("ample-job-token") ?? "";
  const ok = want.length > 0 && got.length === want.length && timingSafeEqual(Buffer.from(got), Buffer.from(want));
  if (!ok) return Response.json({ ok: false }, { status: 401 });
  if (!pushConfigured()) return Response.json({ ok: false, code: "not_configured" }, { status: 503 });
  return Response.json({ ok: true, ...(await sendDue()) }, { headers: { "Cache-Control": "no-store" } });
}
