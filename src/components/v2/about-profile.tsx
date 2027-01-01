"use client";

import { usePortfolioPaths } from "@/lib/portfolio-paths";
import { MaskedLines } from "@/components/v2/masked-lines";
import { useRef } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowDown, ArrowUpRight, Asterisk } from "lucide-react";
import { motion, useScroll, useTransform } from "motion/react";
import { designer, education, experience } from "@/lib/portfolio";
import { useReducedMotion } from "@/lib/use-reduced-motion";

export function AboutProfile({ v2 = false }: { v2?: boolean } = {}) {
  const reduce = useReducedMotion();
  const { project: workRoute, resume: resumeHref } = usePortfolioPaths();
  const compositionRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: compositionRef,
    offset: ["start 90%", "center 55%"],
  });
  const posterY = useTransform(scrollYProgress, [0, 1], [28, 0]);
  const noteY = useTransform(scrollYProgress, [0, 1], [64, 0]);
  const rotation = useTransform(scrollYProgress, [0, 1], [-2, 0]);

  return (
    <section id="about" className="about-section relative" aria-labelledby="about-heading">
      <div className="folio-shell relative">
        <div ref={compositionRef} className="about-composition">
          <motion.div
            className="about-poster"
            style={reduce || v2 ? undefined : { y: posterY, rotate: rotation }}
          >
            {!v2 && <Asterisk className="about-asterisk" strokeWidth={1.25} aria-hidden />}
            <h2 id="about-heading">
              {v2 ? (
                <MaskedLines
                  lines={["Product", "mind.", "Maker’s", <>eye<span>.</span></>]}
                />
              ) : (
                <>
                  Product
                  <br />
                  mind.
                  <br />
                  Maker’s
                  <br />
                  <span>eye.</span>
                </>
              )}
            </h2>
            {!v2 && (
              <div className="about-origin">
                <p>
                  {designer.name}
                  <br />
                  {designer.location}
                </p>
                <ArrowDown size={32} strokeWidth={1.5} aria-hidden />
              </div>
            )}
          </motion.div>
          <motion.div className="about-note" style={reduce || v2 ? undefined : { y: noteY }}>
            <div className="about-introduction">
              {v2 ? (
                <>
                  <h3>8+ years taking products from first sketch to shipped software.</h3>
                  <p>
                    Designing multi-product SaaS, brand systems, and production interfaces where
                    product thinking and engineering meet.
                  </p>
                </>
              ) : (
                <>
                  <h3>I’m Edwin.</h3>
                  <p>I work where product thinking, visual design, and the build meet.</p>
                </>
              )}
            </div>
            <div className="about-current">
              <div>
                <p className="career-date">2023 — Present</p>
                <h4>WorkSimpli</h4>
                <p>
                  Leading UX/UI across a family of SaaS products, from concept through
                  implementation.
                </p>
                <Link to={workRoute} params={{ slug: "pdf-editor" }} className="folio-text-link">
                  Explore the work <ArrowUpRight size={18} aria-hidden />
                </Link>
              </div>
              <div>
                <p className="career-date">2016 — Present</p>
                <h4>Win Collective</h4>
                <p>
                  {v2
                    ? "Independent practice. Brand systems, websites, and product experiences from concept to launch."
                    : "My independent practice. Brand systems, websites, and product experiences for teams in Puerto Rico and the US."}
                </p>
                <Link
                  to={workRoute}
                  params={{ slug: "win-collective" }}
                  className="folio-text-link"
                >
                  Inside the practice <ArrowUpRight size={18} aria-hidden />
                </Link>
              </div>
            </div>
            <div className="about-links">
              <a href={resumeHref} className="folio-text-link">
                View résumé <ArrowUpRight size={20} aria-hidden />
              </a>
              <a
                href={designer.linkedin}
                target="_blank"
                rel="noopener noreferrer"
                className="folio-text-link"
              >
                LinkedIn <ArrowUpRight size={18} aria-hidden />
              </a>
            </div>
          </motion.div>
        </div>
        <div className="career-history">
          {v2 ? (
            <>
              <div className="career-history-lead">
                <h3 className="career-history-heading">
                  <MaskedLines
                    lines={["Before product,", <>a foundation in craft<span>.</span></>]}
                  />
                </h3>
                <p className="career-history-copy">
                  Print taught me to spot a loose line of type or a gap in a grid. I bring that
                  same eye to interfaces.
                </p>
              </div>
              <div className="career-history-body">
                <div className="career-history-list">
                  {experience.slice(2).map((item) => (
                    <div key={item.org} className="career-history-item">
                      <p className="career-date">{item.dates}</p>
                      <h3>{item.org}</h3>
                      <p className="career-role">{item.role}</p>
                      <p className="career-proof">{item.summary}</p>
                    </div>
                  ))}
                </div>
                <div className="career-education">
                  {education.map((edu) => (
                    <div key={edu.org} className="career-education-item">
                      <p className="career-date">{edu.dates || "Certification"}</p>
                      <h4>{edu.org}</h4>
                      <p>{edu.role}</p>
                    </div>
                  ))}
                </div>
              </div>
            </>
          ) : (
            <>
              <p className="career-history-heading">
                Before product,
                <br />a foundation in craft.
              </p>
              {experience.slice(2).map((item) => (
                <div key={item.org} className="career-history-item">
                  <p className="career-date">{item.dates}</p>
                  <h3>{item.org}</h3>
                  <p>{item.role}</p>
                  {item.org === "Promo Express" && (
                    <p className="career-proof">Reduced production delivery time by 25%.</p>
                  )}
                </div>
              ))}
            </>
          )}
        </div>
      </div>
    </section>
  );
}
