"use client";

import { useEffect, useState } from "react";

export function PrClock({ className }: { className?: string }) {
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    const tick = () => setNow(new Date());
    tick();
    const id = window.setInterval(tick, 30_000);
    return () => window.clearInterval(id);
  }, []);

  if (!now) {
    return <span className={className}>Puerto Rico</span>;
  }

  const label = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Puerto_Rico",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).format(now);

  return (
    <time className={className} dateTime={now.toISOString()}>
      {label} AST
    </time>
  );
}
