import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SUBJECTS, SUBJECT_BY_ID } from "@/content";
import { SubjectView } from "./SubjectView";

export function generateStaticParams() { return SUBJECTS.map((s) => ({ id: s.id })); }

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  return { title: SUBJECT_BY_ID[id]?.title ?? "Subject" };
}

export default async function SubjectPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!SUBJECT_BY_ID[id]) notFound();
  return <SubjectView id={id} />;
}
