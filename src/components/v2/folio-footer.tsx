"use client";

import { usePortfolioPaths } from "@/lib/portfolio-paths";
import { useEffect, useState } from "react";
import { ArrowUp, ArrowUpRight } from "lucide-react";
import { designer, navItems } from "@/lib/portfolio";
import { scrollToY } from "@/lib/smooth-scroll";

/* Live clock in the site's own timezone — a small sign of life in the footer. */
function LocalTime() {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    setNow(new Date());
    const id = window.setInterval(() => setNow(new Date()), 20_000);
    return () => window.clearInterval(id);
  }, []);
  if (!now) return null;
  const time = new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
    timeZone: "America/Puerto_Rico",
  }).format(now);
  return (
    <p className="footer-localtime" aria-label={`Local time in Puerto Rico: ${time}`}>
      <i aria-hidden="true" />
      {time} — local time
    </p>
  );
}

/** One footer for the whole V2 build — home, index and case pages share it. */
export function FolioFooter({
  home,
  compact = false,
}: {
  home?: string;
  compact?: boolean;
} = {}) {
  const paths = usePortfolioPaths();
  return (
    <footer className="folio-footer relative">
      <div className="folio-shell relative">
        <div className="footer-topline">
          <p>
            © {new Date().getFullYear()} {designer.name}
          </p>
          <LocalTime />
          {!compact && (
            <nav aria-label="Footer">
              {navItems.map((item) => (
                <a key={item.id} href={`${home ?? paths.home}${item.href}`} className="folio-text-link">
                  {item.label}
                </a>
              ))}
            </nav>
          )}
          <div className="footer-social">
            <a
              href={designer.linkedin}
              target="_blank"
              rel="noopener noreferrer"
              className="folio-text-link"
            >
              LinkedIn <ArrowUpRight size={16} aria-hidden />
            </a>
            <a href={paths.resume} className="folio-text-link">
              Résumé <ArrowUpRight size={16} aria-hidden />
            </a>
            <button type="button" className="footer-top-btn" onClick={() => {
              if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
                window.scrollTo({ top: 0, behavior: "instant" });
              } else void scrollToY(0);
            }}>
              Back to top <ArrowUp size={15} aria-hidden />
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
