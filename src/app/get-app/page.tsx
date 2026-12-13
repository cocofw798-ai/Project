import type { Metadata } from "next";
import { GetApp } from "./GetApp";

export const metadata: Metadata = { title: "Get the app", description: "Install Pawprint on your Android phone." };

export default function Page() {
  return <GetApp />;
}
