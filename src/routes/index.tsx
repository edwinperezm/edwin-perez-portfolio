"use client";

import { createFileRoute } from "@tanstack/react-router";
import { PortfolioHome } from "@/components/v2/portfolio-home";
import { designer } from "@/lib/portfolio";

export const Route = createFileRoute("/")({
  component: () => <PortfolioHome v2 v3 />,
  head: () => ({ meta: [{ title: `${designer.name} — Product designer` }] }),
});
