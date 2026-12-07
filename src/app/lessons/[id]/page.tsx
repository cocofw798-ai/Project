import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LESSONS, LESSON_BY_ID } from "@/content";
import { LessonView } from "./LessonView";

export function generateStaticParams() {
  return LESSONS.map((l) => ({ id: l.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  return { title: LESSON_BY_ID[id]?.title ?? "Lesson" };
}

export default async function LessonPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!LESSON_BY_ID[id]) notFound();
  return <LessonView key={id} id={id} />;
}
