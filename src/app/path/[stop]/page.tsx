import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LESSONS, LESSON_BY_ID, lessonExercises } from "@/content";
import { StopSession } from "@/components/path/StopSession";
import { parseStopId, stopId } from "@/lib/path";

export function generateStaticParams() {
  const ids = ["review"];
  for (const l of LESSONS) {
    const ex = lessonExercises(l);
    if (ex.some((e) => !e.mastery)) ids.push(stopId(l.id, "practice"));
    if (ex.some((e) => e.mastery)) ids.push(stopId(l.id, "checkpoint"));
  }
  return ids.map((stop) => ({ stop }));
}

export async function generateMetadata({ params }: { params: Promise<{ stop: string }> }): Promise<Metadata> {
  const { stop } = await params;
  const p = parseStopId(stop);
  if (!p) return { title: "Trail" };
  return { title: p.lessonId ? `${p.kind === "checkpoint" ? "Checkpoint" : "Practice"}: ${LESSON_BY_ID[p.lessonId].title}` : "Review" };
}

export default async function StopPage({ params }: { params: Promise<{ stop: string }> }) {
  const { stop } = await params;
  if (!parseStopId(stop)) notFound();
  return <StopSession id={stop} />;
}
