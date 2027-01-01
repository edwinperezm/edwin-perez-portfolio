"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { ArrowRight, ArrowUpRight, Check, Copy } from "lucide-react";
import { motion, useScroll, useTransform } from "motion/react";
import { closingPainter } from "@/components/ui/boxes";
import { ClosingPreview, previewMode, previewPainter } from "@/components/v2/closing-preview";
import { BookingFlow } from "@/components/v2/booking-flow";
import { ContactWizardV2 } from "@/components/v2/contact-wizard-v2";
import { FolioFooter } from "@/components/v2/folio-footer";
import { designer, navItems } from "@/lib/portfolio";
import { useContactForm } from "@/lib/use-contact-form";
import { useReducedMotion } from "@/lib/use-reduced-motion";

type ContactMode = "write" | "call";

export function ContactLetter({ v2 = false }: { v2?: boolean } = {}) {
  if (v2) return <V2ClosingSection />;
  return <LegacyContactLetter v2={false} />;
}

function V2ClosingSection() {
  const closingRef = useRef<HTMLDivElement>(null);
  const dotRef = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const [mode, select] = useState<ReturnType<typeof previewMode>>(null);
  useEffect(() => {
    if (location.pathname !== "/") select(previewMode());
  }, []);

  useEffect(() => {
    const node = closingRef.current;
    const scope = node?.closest(".v2-scope");
    if (!node || !scope) return;
    const canvas = scope.querySelector<HTMLCanvasElement>(".closing-pixels");
    if (!canvas) return;
    const paint = mode && !reduce ? previewPainter(canvas, mode) : closingPainter(canvas);
    const dot = dotRef.current;
    const source = scope.querySelector<HTMLElement>("#practice-heading .mlm-inner span");
    const end = scope.querySelector<HTMLElement>("#contact-heading .mlm-inner span");
    const clearDot = () => {
      if (dot) dot.hidden = true;
      if (source) source.style.visibility = "";
      if (end) end.style.visibility = "";
    };

    let frame = 0;
    const update = () => {
      frame = 0;
      const rect = node.getBoundingClientRect();
      // Carry the punctuation down the shared left column, without pinning
      // the page or tracking the contact heading's masked entrance.
      if (!mode && !reduce && dot && source && end) {
        const h = window.innerHeight;
        const t = 1 - rect.top / (h * 1.16);
        if (t > 0 && t < 0.97 && window.innerWidth >= 1024 && h >= 640) {
          const a = source.getBoundingClientRect();
          const b = end.getBoundingClientRect();
          const destination = end.closest(".mlm")!.getBoundingClientRect();
          const u = t / 0.97;
          const progress = u * u * (3 - 2 * u);
          const x = a.left + a.width / 2;
          const y = a.bottom - a.height * 0.23 + t * h * 1.16;
          const targetY = destination.bottom - b.height * 0.31;
          dot.style.transform = `translate(${x + (b.left + b.width / 2 - x) * progress}px, ${y + (targetY - y) * progress}px) translate(-50%, -50%)`;
          source.style.visibility = end.style.visibility = "hidden";
          dot.hidden = false;
        } else if (!dot.hidden) clearDot();
      }
      paint(rect.top, reduce);
      scope.toggleAttribute("data-closing-dark", rect.top <= window.innerHeight + 100);
      scope.toggleAttribute("data-closing-top", rect.top <= 60);
      scope.toggleAttribute("data-closing-scroll", rect.top < -1);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    update();
    const observer = new ResizeObserver(schedule);
    observer.observe(scope);
    observer.observe(canvas);
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      clearDot();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      scope.removeAttribute("data-closing-dark");
      scope.removeAttribute("data-closing-top");
      scope.removeAttribute("data-closing-scroll");
    };
  }, [reduce, mode]);

  return (
    <>
      <div ref={dotRef} className="preview-pixel" aria-hidden="true" hidden />
      {mode && <ClosingPreview mode={mode} select={select} />}
      <div ref={closingRef} className="closing-composition">
        <section id="contact" className="contact-section relative" aria-labelledby="contact-heading">
          <ContactWizardV2 />
        </section>
        <FolioFooter compact />
      </div>
    </>
  );
}

function LegacyContactLetter({ v2 }: { v2: boolean }) {
  const reduce = useReducedMotion();
  const { fields, setField, errors, status, onSubmit, editDraft, draftHref } = useContactForm({
    inquiry: "other",
  });
  const [copyStatus, setCopyStatus] = useState<"idle" | "copied" | "failed">("idle");
  const [mode, setMode] = useState<ContactMode>("write");
  const copiedTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const tabsRef = useRef<Array<HTMLButtonElement | null>>([]);
  const modesRef = useRef<HTMLDivElement>(null);
  const [chipBox, setChipBox] = useState<{ top: number; height: number } | null>(null);
  const [calActivated, setCalActivated] = useState(false);
  const stageRef = useRef<HTMLDivElement>(null);
  const [stageH, setStageH] = useState<number | null>(null);

  const letterRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: letterRef, offset: ["start 95%", "start 45%"] });
  const letterY = useTransform(scrollYProgress, [0, 1], [40, 0]);

  useEffect(() => () => clearTimeout(copiedTimer.current), []);

  /* Deep link support: /v2?mode=call#contact opens straight into booking. */
  useEffect(() => {
    if (!v2) return;
    const openRequestedMode = () => {
      if (
        window.location.hash === "#contact" &&
        new URLSearchParams(window.location.search).get("mode") === "call"
      ) {
        setMode("call");
      }
    };
    openRequestedMode();
    window.addEventListener("hashchange", openRequestedMode);
    return () => window.removeEventListener("hashchange", openRequestedMode);
  }, [v2]);

  /* The highlight and the ember square are single objects that travel
    between the two rows instead of appearing per row. */
  useEffect(() => {
    const measure = () => {
      const active = tabsRef.current[mode === "write" ? 0 : 1];
      const wrap = modesRef.current;
      if (!active || !wrap) return;
      const rowBox = active.getBoundingClientRect();
      const wrapBox = wrap.getBoundingClientRect();
      setChipBox({ top: rowBox.top - wrapBox.top, height: rowBox.height });
    };
    measure();
    const settle = setTimeout(measure, 60);
    window.addEventListener("resize", measure);
    return () => {
      clearTimeout(settle);
      window.removeEventListener("resize", measure);
    };
  }, [mode]);

  /* The card never changes size or position when the mode flips: its height
    is measured from the letter, and the booking scrolls inside the same box. */
  useEffect(() => {
    if (mode === "call") setCalActivated(true);
  }, [mode]);

  /* One fixed height for both modes, measured from the write letter: the
    card never changes size, so the footer never moves when switching.
    Content that needs more room scrolls inside its own panel. */
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const measure = () => {
      const scroller = stage.querySelector("#contact-panel-write .contact-slot-scroll");
      if (scroller) setStageH(scroller.scrollHeight);
    };
    measure();
    const settle = setTimeout(measure, 500);
    window.addEventListener("resize", measure);
    return () => {
      clearTimeout(settle);
      window.removeEventListener("resize", measure);
    };
  }, []);

  async function copyEmail() {
    try {
      await navigator.clipboard.writeText(designer.email);
      setCopyStatus("copied");
    } catch {
      setCopyStatus("failed");
    }
    clearTimeout(copiedTimer.current);
    copiedTimer.current = setTimeout(() => setCopyStatus("idle"), 2400);
  }

  function handleModeKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    const currentIndex = event.currentTarget.dataset.mode === "write" ? 0 : 1;
    let nextIndex: number | undefined;
    if (event.key === "ArrowDown") nextIndex = (currentIndex + 1) % 2;
    if (event.key === "ArrowUp") nextIndex = (currentIndex + 1) % 2;
    if (event.key === "Home") nextIndex = 0;
    if (event.key === "End") nextIndex = 1;
    if (nextIndex === undefined) return;

    event.preventDefault();
    const nextMode = nextIndex === 0 ? "write" : "call";
    setMode(nextMode);
    tabsRef.current[nextIndex]?.focus();
  }

  return (
    <div className="closing-composition">
      <section id="contact" className="contact-section relative" aria-labelledby="contact-heading">
          <div className="folio-shell relative">
          <div className="contact-title">
            <h2 id="contact-heading">
              Let’s build<span>.</span>
            </h2>
            <ArrowUpRight className="contact-title-arrow" strokeWidth={1} aria-hidden />
          </div>
          <div className="contact-layout" data-mode={mode}>
            <div className="contact-aside">
              <p className="contact-pitch">
                A role to fill.
                <br />
                An idea to ship.
              </p>
              <div
                ref={modesRef}
                className="contact-modes"
                role="tablist"
                aria-orientation="vertical"
                aria-label="How to reach me"
              >
                {chipBox && (
                  <>
                    <span
                      className="mode-chip"
                      aria-hidden
                      style={{
                        transform: `translateY(${chipBox.top}px)`,
                        height: `${chipBox.height}px`,
                      }}
                    />
                    <span
                      className="mode-square"
                      aria-hidden
                      style={{
                        transform: `translateY(${chipBox.top + chipBox.height / 2}px)`,
                      }}
                    />
                  </>
                )}
                <button
                  ref={(element) => {
                    tabsRef.current[0] = element;
                  }}
                  id="contact-tab-write"
                  type="button"
                  role="tab"
                  aria-selected={mode === "write"}
                  aria-controls="contact-panel-write"
                  tabIndex={mode === "write" ? 0 : -1}
                  data-mode="write"
                  className="contact-mode"
                  onClick={() => setMode("write")}
                  onKeyDown={handleModeKeyDown}
                >
                  Write a note
                </button>
                <button
                  ref={(element) => {
                    tabsRef.current[1] = element;
                  }}
                  id="contact-tab-call"
                  type="button"
                  role="tab"
                  aria-selected={mode === "call"}
                  aria-controls="contact-panel-call"
                  tabIndex={mode === "call" ? 0 : -1}
                  data-mode="call"
                  className="contact-mode"
                  onClick={() => setMode("call")}
                  onKeyDown={handleModeKeyDown}
                >
                  Book a 30-min call
                </button>
              </div>
              <div className="contact-email">
                <a href={`mailto:${designer.email}`}>{designer.email}</a>
                <button
                  type="button"
                  onClick={copyEmail}
                  className="folio-icon-button"
                  aria-label="Copy email address"
                >
                  {copyStatus === "copied" ? (
                    <Check size={20} aria-hidden />
                  ) : (
                    <Copy size={20} aria-hidden />
                  )}
                </button>
              </div>
              <p className="copy-status" aria-live="polite">
                {copyStatus === "copied"
                  ? "Email copied."
                  : copyStatus === "failed"
                    ? "Select the email address to copy it."
                    : ""}
              </p>
            </div>
            <motion.div
              ref={letterRef}
              className="contact-panel"
              style={reduce ? undefined : { y: letterY }}
            >
              <div
                ref={stageRef}
                className="contact-stage"
                data-mode={mode}
                style={!v2 && stageH ? { height: `${stageH}px` } : undefined}
              >
                <motion.div
                  id="contact-panel-write"
                  role="tabpanel"
                  aria-labelledby="contact-tab-write"
                  aria-hidden={mode !== "write"}
                  className="contact-slot"
                  data-pos={mode === "write" ? "active" : "above"}
                >
                  <div className="contact-slot-scroll">
                    <div className="contact-slot-content">
                      {status === "sent" ? (
                        <div className="contact-draft" role="status">
                          <Check size={40} strokeWidth={1.25} aria-hidden />
                          <h3>Your draft is ready.</h3>
                          <p>
                            Your email app should open with your message. Send it from there when
                            you’re ready.
                          </p>
                          <a href={draftHref} className="cta">
                            Open email draft <ArrowUpRight size={18} aria-hidden />
                          </a>
                          <button type="button" onClick={editDraft} className="folio-text-link">
                            Keep editing
                          </button>
                        </div>
                      ) : (
                        <form onSubmit={onSubmit} noValidate>
                          <h3>Hi Edwin,</h3>
                          <div className="letter-sender">
                            <div className="letter-field">
                              <label htmlFor="contact-name">I’m</label>
                              <input
                                id="contact-name"
                                name="name"
                                autoComplete="name"
                                placeholder="Your name"
                                value={fields.name}
                                onChange={(event) => setField("name", event.target.value)}
                                aria-invalid={Boolean(errors.name)}
                                aria-describedby={errors.name ? "contact-name-error" : undefined}
                                required
                              />
                              {errors.name && (
                                <p id="contact-name-error" className="field-error">
                                  {errors.name}
                                </p>
                              )}
                            </div>
                            <div className="letter-field">
                              <label htmlFor="contact-email">Write back to</label>
                              <input
                                id="contact-email"
                                name="email"
                                type="email"
                                autoComplete="email"
                                placeholder="you@company.com"
                                value={fields.email}
                                onChange={(event) => setField("email", event.target.value)}
                                aria-invalid={Boolean(errors.email)}
                                aria-describedby={errors.email ? "contact-email-error" : undefined}
                                required
                              />
                              {errors.email && (
                                <p id="contact-email-error" className="field-error">
                                  {errors.email}
                                </p>
                              )}
                            </div>
                          </div>
                          <div className="letter-field letter-message">
                            <label htmlFor="contact-message">Here’s what I have in mind</label>
                            <textarea
                              id="contact-message"
                              name="message"
                              placeholder="The role, the project, the idea."
                              rows={3}
                              value={fields.message}
                              onChange={(event) => setField("message", event.target.value)}
                              aria-invalid={Boolean(errors.message)}
                              aria-describedby={errors.message ? "contact-message-error" : undefined}
                              required
                            />
                            {errors.message && (
                              <p id="contact-message-error" className="field-error">
                                {errors.message}
                              </p>
                            )}
                          </div>
                          <div className="letter-actions">
                            <p>Opens your email app.</p>
                            <button type="submit" className="cta">
                              Create email <ArrowRight size={20} data-arrow aria-hidden />
                            </button>
                          </div>
                        </form>
                      )}
                    </div>
                  </div>
                </motion.div>
                <motion.div
                  id="contact-panel-call"
                  role="tabpanel"
                  aria-labelledby="contact-tab-call"
                  aria-hidden={mode !== "call"}
                  className="contact-slot"
                  data-pos={mode === "call" ? "active" : "below"}
                >
                  <div className="contact-slot-scroll contact-slot-scroll-booking">
                    <div className="contact-slot-content">
                      {calActivated && (
                        <>
                          <h3>Pick a time.</h3>
                          <BookingFlow onWriteInstead={() => setMode("write")} />
                        </>
                      )}
                    </div>
                  </div>
                </motion.div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>
      {v2 && (
        <div className="closing-wordmark" aria-hidden="true">
          <span>edwinpérez</span>
        </div>
      )}
      {v2 ? (
        <FolioFooter />
      ) : (
        <footer className="folio-footer relative">
        <div className="folio-shell relative">
              <div className="footer-topline">
            <p>
              © {new Date().getFullYear()} {designer.name}
            </p>
            <nav aria-label="Footer">
              {navItems.map((item) => (
                <a key={item.id} href={item.href} className="folio-text-link">
                  {item.label}
                </a>
              ))}
            </nav>
            <div className="footer-social">
              <a
                href={designer.linkedin}
                target="_blank"
                rel="noopener noreferrer"
                className="folio-text-link"
              >
                LinkedIn <ArrowUpRight size={16} aria-hidden />
              </a>
              <a href="/resume" className="folio-text-link">
                Résumé <ArrowUpRight size={16} aria-hidden />
              </a>
            </div>
          </div>
        </div>
      </footer>
      )}
    </div>
  );
}
