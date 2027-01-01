import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { CaseStudyV2 } from "@/components/v2/case-study-v2";
import { projects } from "@/lib/portfolio";

export const Route = createFileRoute("/work/$slug")({
  loader: ({ params }) => {
    const project = projects.find((p) => p.slug === params.slug);
    if (!project) throw notFound();
    return { project };
  },
  head: ({ loaderData }) =>
    loaderData
      ? {
          meta: [
            { title: `${loaderData.project.title} — Edwin Pérez` },
            { name: "description", content: loaderData.project.description },
          ],
        }
      : {},
  component: CaseRoute,
  notFoundComponent: CaseNotFound,
});

function CaseRoute() {
  const { project } = Route.useLoaderData();
  return <CaseStudyV2 key={project.slug} project={project} v3 />;
}

function CaseNotFound() {
  return (
    <div className="flex min-h-svh flex-col items-center justify-center gap-6 bg-bg px-6 text-center text-fg">
      <p className="font-display text-2xl font-semibold uppercase sm:text-3xl">
        This project isn’t here.
      </p>
      <Link to="/work" className="cta">
        Back to work <span data-arrow>→</span>
      </Link>
    </div>
  );
}
