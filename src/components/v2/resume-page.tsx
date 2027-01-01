"use client";

import { usePortfolioPaths } from "@/lib/portfolio-paths";
import { Link } from "@tanstack/react-router";
import { designer, education, experience, projects, tools } from "@/lib/portfolio";
import { cn } from "@/lib/utils";

const sectionTitle = "text-xs font-medium tracking-[0.18em] text-muted uppercase";

export function ResumePage({ v2 = false, v3 = false }: { v2?: boolean; v3?: boolean } = {}) {
  const { home, project: workTo } = usePortfolioPaths();

  return (
    <div className={cn("min-h-screen bg-bg text-fg print:bg-white", v2 && "v2-scope", v3 && "v3-scope")}>
      <div className="mx-auto flex max-w-3xl items-center justify-between px-5 pt-8 print:hidden">
        <Link to={home} className="link-ul text-sm text-muted">
          ← {designer.wordmark}
        </Link>
        <button type="button" onClick={() => window.print()} className="cta w-fit">
          Download / Print
        </button>
      </div>

      <main className="mx-auto max-w-3xl px-5 py-12 sm:py-16">
        <header className="border-b border-fg pb-8">
          <h1 className="font-display text-3xl font-semibold uppercase">
            {designer.name}
            {v2 && <span className="v2-accent">.</span>}
          </h1>
          <p className="mt-3 text-base text-fg">
            {designer.role} · {designer.location}
          </p>
          <p className="mt-4 text-sm text-muted">
            <a href={`mailto:${designer.email}`} className="link-ul">
              {designer.email}
            </a>
            {" · "}
            <a href={designer.phoneHref} className="link-ul">
              {designer.phone}
            </a>
            {" · "}
            <a href={designer.linkedin} target="_blank" rel="noopener noreferrer" className="link-ul">
              {designer.linkedinLabel}
            </a>
          </p>
          <p className="mt-2 text-xs tracking-[0.14em] text-muted uppercase">ES · EN — Native · fluent</p>
        </header>

        <section className="mt-10">
          <h2 className={sectionTitle}>Experience</h2>
          <ul className="mt-6 space-y-7">
            {experience.map((item) => (
              <li key={item.org}>
                <div className="flex flex-wrap items-baseline justify-between gap-x-4">
                  <h3 className="font-display text-lg font-medium uppercase">{item.org}</h3>
                  <p className="text-xs tabular-nums tracking-[0.12em] text-muted uppercase">{item.dates}</p>
                </div>
                <p className="mt-1 text-sm text-muted">
                  {item.role} · {item.place}
                </p>
                <p className="mt-2 max-w-2xl text-sm text-fg">{item.summary}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className="mt-10 border-t border-border pt-10">
          <h2 className={sectionTitle}>Selected work</h2>
          <ul className="mt-6 space-y-3">
            {projects.map((project) => (
              <li key={project.slug} className="flex flex-wrap items-baseline justify-between gap-x-4">
                <p className="text-sm text-fg">
                  {v2 ? (
                    <Link
                      to={workTo}
                      params={{ slug: project.slug }}
                      className="link-ul font-medium"
                    >
                      {project.title}
                    </Link>
                  ) : (
                    project.title
                  )}
                  <span className="text-subtle"> — {project.client}</span>
                </p>
                <p className="text-xs tabular-nums tracking-[0.12em] text-muted uppercase">{project.year}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className="mt-10 border-t border-border pt-10">
          <h2 className={sectionTitle}>Education</h2>
          <ul className="mt-6 space-y-5">
            {education.map((item) => (
              <li key={item.org}>
                <div className="flex flex-wrap items-baseline justify-between gap-x-4">
                  <h3 className="font-display text-lg font-medium uppercase">{item.org}</h3>
                  {item.dates ? (
                    <p className="text-xs tabular-nums tracking-[0.12em] text-muted uppercase">{item.dates}</p>
                  ) : null}
                </div>
                <p className="mt-1 text-sm text-muted">{item.role}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className="mt-10 border-t border-border pt-10">
          <h2 className={sectionTitle}>Tools</h2>
          <p className="mt-4 text-sm text-muted">{tools.join(" · ")}</p>
        </section>
      </main>
    </div>
  );
}
