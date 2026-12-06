import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DISCIPLINES, DISCIPLINE_BY_ID } from "@/content";
import { FieldView } from "./FieldView";

export function generateStaticParams() { return DISCIPLINES.map((d) => ({ field: d.id })); }

export async function generateMetadata({ params }: { params: Promise<{ field: string }> }): Promise<Metadata> {
  const { field } = await params;
  return { title: DISCIPLINE_BY_ID[field as keyof typeof DISCIPLINE_BY_ID]?.name ?? "Explore" };
}

export default async function FieldPage({ params }: { params: Promise<{ field: string }> }) {
  const { field } = await params;
  if (!(field in DISCIPLINE_BY_ID)) notFound();
  return <FieldView field={field} />;
}
