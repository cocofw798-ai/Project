"use client";
import { toggleSaved } from "@/lib/actions";
import type { SavedItem } from "@/lib/state-types";
import { useAppState } from "@/lib/store";
import { Button, Icon } from "@/components/ui";

export function SaveButton({ item, className }: { item: Omit<SavedItem, "savedAt">; className?: string }) {
  const s = useAppState();
  const saved = s.saved.some((x) => x.kind === item.kind && x.id === item.id);
  return (
    <Button variant="ghost" aria-pressed={saved} onClick={() => toggleSaved(item)} className={className ?? "h-8 px-2.5 text-xs"}>
      <Icon name="bookmark" className={saved ? "h-4 w-4 fill-current text-accent-text" : "h-4 w-4"} />{saved ? "Saved" : "Save"}
    </Button>
  );
}
