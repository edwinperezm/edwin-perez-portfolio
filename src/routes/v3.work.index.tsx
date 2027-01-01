import { createFileRoute } from "@tanstack/react-router";
import { WorkIndex } from "@/components/v2/work-index";
import { designer } from "@/lib/portfolio";

export const Route = createFileRoute("/v3/work/")({
  component: WorkIndex,
  head: () => ({ meta: [{ title: `${designer.name} — Take a look` }] }),
});
