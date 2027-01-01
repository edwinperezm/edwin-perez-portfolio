"use client";

import { createFileRoute } from "@tanstack/react-router";
import { ResumePage } from "@/components/v2/resume-page";
import { designer } from "@/lib/portfolio";

export const Route = createFileRoute("/v3/resume")({
  component: () => <ResumePage v2 v3 />,
  head: () => ({ meta: [{ title: `${designer.name} — Résumé` }] }),
});
