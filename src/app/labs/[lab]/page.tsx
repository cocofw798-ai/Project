import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LabView } from "./LabView";

const LABS = { "data-structures": "Data structures lab", algorithms: "Algorithms lab", logic: "Digital logic lab", architecture: "Computer architecture lab", "operating-systems": "Operating systems lab", networking: "Networking lab" } as const;

export function generateStaticParams() { return Object.keys(LABS).map((lab) => ({ lab })); }

export async function generateMetadata({ params }: { params: Promise<{ lab: string }> }): Promise<Metadata> {
  const { lab } = await params;
  return { title: LABS[lab as keyof typeof LABS] ?? "Lab" };
}

export default async function LabPage({ params }: { params: Promise<{ lab: string }> }) {
  const { lab } = await params;
  if (!(lab in LABS)) notFound();
  return <LabView lab={lab as keyof typeof LABS} title={LABS[lab as keyof typeof LABS]} />;
}
