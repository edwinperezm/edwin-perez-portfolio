"use client";

import { useRef, type CSSProperties } from "react";
import { useInView } from "@/lib/use-in-view";
import { cn } from "@/lib/utils";

type SplitWordsProps = {
  text: string;
  className?: string;
  delay?: number;
  as?: "p" | "h2" | "h3" | "span";
};

export function SplitWords({
  text,
  className,
  delay = 0,
  as = "p",
}: SplitWordsProps) {
  const ref = useRef<HTMLElement | null>(null);
  const inView = useInView(ref, { threshold: 0.3 });
  const words = text.split(/\s+/).filter(Boolean);
  const Comp = as;
  const style: CSSProperties | undefined = delay
    ? ({ "--d": `${delay}ms` } as CSSProperties)
    : undefined;

  return (
    <Comp
      ref={(node: HTMLElement | null) => {
        ref.current = node;
      }}
      className={cn("split-words", inView && "is-in", className)}
      style={style}
    >
      {words.map((word, index) => (
        <span key={`${word}-${index}`}>
          <span
            className="sw"
            style={{ "--i": index } as CSSProperties}
          >
            <span className="sw-i">{word}</span>
          </span>
          {index < words.length - 1 ? " " : null}
        </span>
      ))}
    </Comp>
  );
}
