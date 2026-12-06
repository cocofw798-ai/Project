import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PROJECTS, PROJECT_BY_ID } from "@/content";
import { ProjectView } from "./ProjectView";

export function generateStaticParams() { return PROJECTS.map((p) => ({ id: p.id })); }

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  return { title: PROJECT_BY_ID[id]?.title ?? "Project" };
}

export default async function ProjectPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!PROJECT_BY_ID[id]) notFound();
  return <ProjectView id={id} />;
}
