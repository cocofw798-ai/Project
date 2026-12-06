import type { Metadata } from "next";
import { TrailView } from "@/components/path/Trail";

export const metadata: Metadata = { title: "Your trail" };

export default function TrailPage() {
  return <TrailView />;
}
