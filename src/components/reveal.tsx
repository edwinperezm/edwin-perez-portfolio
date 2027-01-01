"use client";

import { useRef, type CSSProperties, type ReactNode } from "react";
import { useInView } from "@/lib/use-in-view";
import { cn } from "@/lib/utils";

type RevealProps = {
  children: ReactNode;
  className?: string;
  delay?: number;
  as?: "div" | "article" | "li";
};

export function Reveal({ children, className, delay = 0, as = "div" }: RevealProps) {
  const ref = useRef<HTMLElement | null>(null);
  const shown = useInView(ref, { threshold: 0.14, rootMargin: "0px 0px -8% 0px" });

  const style: CSSProperties | undefined = delay ? { animationDelay: `${delay}ms` } : undefined;
  const Comp = as;

  return (
    <Comp
      ref={(node: HTMLElement | null) => {
        ref.current = node;
      }}
      className={cn(shown ? "rise" : "opacity-0", className)}
      style={style}
    >
      {children}
    </Comp>
  );
}
