"use client";

import { createFileRoute } from "@tanstack/react-router";
import { PortfolioHome } from "@/components/v2/portfolio-home";
import { designer } from "@/lib/portfolio";

export const Route = createFileRoute("/v2/")({
  component: () => <PortfolioHome v2 />,
  head: () => ({ meta: [{ title: `${designer.name} — Product designer` }] }),
});
