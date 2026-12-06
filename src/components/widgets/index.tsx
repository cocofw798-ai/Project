"use client";
import type { WidgetId } from "@/content/types";
import { BigOWidget } from "./BigO";
import { BinarySearchWidget } from "./BinarySearch";
import { BstWidget } from "./Bst";
import { LogicGatesWidget } from "./LogicGates";
import { SortingWidget } from "./Sorting";
import { StackQueueWidget } from "./StackQueue";
import { TruthTableWidget } from "./TruthTable";

export function Widget({ id, props, caption }: { id: WidgetId; props?: Record<string, unknown>; caption?: string }) {
  switch (id) {
    case "stack-queue": return <StackQueueWidget caption={caption} />;
    case "bst": return <BstWidget caption={caption} />;
    case "binary-search": return <BinarySearchWidget caption={caption} />;
    case "sorting": return <SortingWidget caption={caption} />;
    case "logic-gates": return <LogicGatesWidget caption={caption} />;
    case "big-o-chart": return <BigOWidget caption={caption} />;
    case "truth-table": return <TruthTableWidget caption={caption} expression={typeof props?.expression === "string" ? props.expression : undefined} />;
  }
}
