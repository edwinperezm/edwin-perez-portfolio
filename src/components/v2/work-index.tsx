"use client";

import { usePortfolioPaths } from "@/lib/portfolio-paths";
import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowUpRight } from "lucide-react";
import { FolioFooter } from "@/components/v2/folio-footer";
import { designer, filters, projects, type FilterId } from "@/lib/portfolio";
import { imageSources } from "@/lib/images";

export function WorkIndex() {
  const paths = usePortfolioPaths();
  const [active, setActive] = useState<FilterId>("all");
  const visible = projects.filter((p) => active === "all" || p.category === active);

  return (
    <div className="v2-scope v3-scope min-h-screen bg-bg text-fg">
      <div className="v2-case-wrap mx-auto max-w-6xl px-5 pt-10 pb-4 sm:px-8">
        <Link to={paths.home} className="link-ul text-sm text-muted">
          ← {designer.wordmark}
        </Link>
        <h1 className="v2-page-title mt-8 font-display font-semibold tracking-[-0.04em]">
          Take a look<span>.</span>
        </h1>
        <div className="v2-filter-bar mt-8 flex flex-wrap items-center justify-between gap-4">
          <div className="v2-filters" role="group" aria-label="Filter projects">
            {filters.map((f) => (
              <button
                key={f.id}
                type="button"
                className="v2-filter"
                aria-pressed={active === f.id}
                onClick={() => setActive(f.id)}
              >
                <span aria-hidden="true" /> {f.label}
              </button>
            ))}
          </div>
        </div>
        <div className="v2-work-grid mt-10 pb-16">
          {visible.map((project) => {
            const cover = imageSources(project.image);
            return (
              <Link
                key={project.slug}
                to={paths.project}
                params={{ slug: project.slug }}
                className="v2-work-card group"
                aria-label={`View ${project.title} case study`}
                data-project-open
              >
                <div className="v2-work-image" data-project-media>
                  <picture>
                    <source type="image/webp" srcSet={cover.srcSet} sizes="(min-width: 640px) 44vw, 92vw" />
                    <img src={cover.fallback} alt={project.alt} loading="lazy" decoding="async" />
                  </picture>
                  <ArrowUpRight className="v2-card-arrow" size={22} aria-hidden />
                </div>
                <div className="v2-work-caption">
                  <div>
                    <h2>{project.title}</h2>
                    <p>{project.role}</p>
                  </div>
                  <span className="tabular-nums">{project.year}</span>
                </div>
              </Link>
            );
          })}
          {visible.length === 0 && <p className="v2-empty">Nothing in this category yet.</p>}
        </div>
      </div>
      <FolioFooter home={paths.home} />
    </div>
  );
}
