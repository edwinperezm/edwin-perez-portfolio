"use client";

import { createFileRoute, notFound } from "@tanstack/react-router";
import { CaseStudyV2 } from "@/components/v2/case-study-v2";
import { projects, designer } from "@/lib/portfolio";

export const Route = createFileRoute("/v3/work/$slug")({
  component: CaseRouteV3,
  head: ({ params }) => {
    const project = projects.find((p) => p.slug === params.slug);
    return { meta: [{ title: `${project?.title ?? "Case study"} — ${designer.name}` }] };
  },
});

function CaseRouteV3() {
  const { slug } = Route.useParams();
  const project = projects.find((p) => p.slug === slug);
  if (!project) throw notFound();
  return <CaseStudyV2 project={project} v3 />;
}
