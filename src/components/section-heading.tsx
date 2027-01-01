"use client";

import { useRef, type ReactNode } from "react";
import { useInView } from "@/lib/use-in-view";
import { cn } from "@/lib/utils";

type SectionHeadingProps = {
  eyebrow?: string;
  num?: string;
  title: string;
  className?: string;
  children?: ReactNode;
};

export function SectionHeading({
  eyebrow,
  num,
  title,
  className,
  children,
}: SectionHeadingProps) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { threshold: 0.35 });

  return (
    <div
      ref={ref}
      className={cn(
        "section-heading flex flex-col gap-5 md:flex-row md:items-end md:justify-between",
        inView && "is-in",
        className,
      )}
    >
      <div className="max-w-2xl">
        {eyebrow ? (
          <p className="section-eyebrow mb-4 text-xs font-medium tracking-[0.18em] text-muted uppercase">
            {num ? <span className="text-fg">{num}/</span> : null}
            {eyebrow}
          </p>
        ) : null}
        <h2 className="font-display text-3xl font-semibold uppercase">
          <span className="mask-line">
            <span>{title}</span>
          </span>
        </h2>
      </div>
      {children ? <div className="shrink-0">{children}</div> : null}
    </div>
  );
}
