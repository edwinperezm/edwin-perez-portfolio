"use client";

import { type CSSProperties, useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowLeft, ArrowRight, ArrowUpRight, Check, ChevronLeft, ChevronRight, Copy } from "lucide-react";
import { createCalBooking, fetchCalAvailability } from "@/lib/cal";
import { designer } from "@/lib/portfolio";
import { emailPattern } from "@/lib/use-contact-form";
import { useReducedMotion } from "@/lib/use-reduced-motion";
import { MaskedLines } from "@/components/v2/masked-lines";

type SlotsByDay = Map<string, string[]>;
type ContactErrors = { name?: string; email?: string };
const labels = ["Contact", "Time", "Done"];

function dayKey(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function startOfWeek(date: Date) {
  const start = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 12);
  start.setDate(start.getDate() - start.getDay());
  return start;
}

function addDays(date: Date, amount: number) {
  const result = new Date(date);
  result.setDate(result.getDate() + amount);
  return result;
}

function formatTime(iso: string) {
  return new Date(iso).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", hour12: true });
}

function weekLabel(start: Date) {
  const end = addDays(start, 6);
  const month = (date: Date) => date.toLocaleDateString("en-US", { month: "short" }).toUpperCase();
  return `${month(start)} ${start.getDate()} – ${month(end)} ${end.getDate()}`;
}

export function ContactWizardV2() {
  const reduce = useReducedMotion();
  const [step, setStep] = useState(0);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [topic, setTopic] = useState("");
  const [contactErrors, setContactErrors] = useState<ContactErrors>({});
  const [slotsByDay, setSlotsByDay] = useState<SlotsByDay | null>(null);
  const [availability, setAvailability] = useState<"idle" | "loading" | "ready" | "error">("idle");
  const [attempt, setAttempt] = useState(0);
  const [week, setWeek] = useState(() => startOfWeek(new Date()));
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const [selectedSlot, setSelectedSlot] = useState<string | null>(null);
  const [bookingState, setBookingState] = useState<"idle" | "sending" | "error">("idle");
  const [copyStatus, setCopyStatus] = useState<"idle" | "copied" | "failed">("idle");
  const copyTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const navigated = useRef(false);
  const nameInput = useRef<HTMLInputElement | null>(null);
  const emailInput = useRef<HTMLInputElement | null>(null);
  const focusNameOnMount = useRef(false);
  const timeZone = useMemo(() => Intl.DateTimeFormat().resolvedOptions().timeZone, []);

  useEffect(() => () => clearTimeout(copyTimer.current), []);
  useEffect(() => {
    const requested = () => {
      if (window.location.hash !== "#contact") return;
      const mode = new URLSearchParams(window.location.search).get("mode");
      if (mode === "call") setStep(0);
    };
    requested();
    window.addEventListener("hashchange", requested);
    window.addEventListener("nav:intent", requested);
    return () => {
      window.removeEventListener("hashchange", requested);
      window.removeEventListener("nav:intent", requested);
    };
  }, []);
  useEffect(() => {
    if (step !== 1 || slotsByDay) return;
    let cancelled = false;
    setAvailability("loading");
    const now = new Date();
    const start = new Date(now.getFullYear(), now.getMonth(), 1);
    const end = new Date(now.getFullYear(), now.getMonth() + 2, 1);
    fetchCalAvailability({ data: { start: start.toISOString(), end: end.toISOString() } })
      .then((result) => {
        if (cancelled) return;
        const grouped: SlotsByDay = new Map();
        for (const iso of result.slots) {
          const date = new Date(iso);
          if (!Number.isFinite(date.getTime()) || date.getTime() <= Date.now()) continue;
          const key = dayKey(date);
          grouped.set(key, [...(grouped.get(key) ?? []), iso]);
        }
        for (const slots of grouped.values()) slots.sort();
        const firstDay = Array.from(grouped.keys()).sort()[0];
        if (firstDay) {
          setWeek(startOfWeek(new Date(`${firstDay}T12:00:00`)));
          setSelectedDay(firstDay);
        } else {
          setSelectedDay(dayKey(now));
        }
        setSlotsByDay(grouped);
        setAvailability("ready");
      })
      .catch(() => {
        if (!cancelled) setAvailability("error");
      });
    return () => { cancelled = true; };
  }, [step, slotsByDay, attempt]);

  const focusHeading = useCallback((node: HTMLHeadingElement | null) => {
    if (node && navigated.current) node.focus({ preventScroll: true });
  }, []);
  const setNameInput = useCallback((node: HTMLInputElement | null) => {
    nameInput.current = node;
    if (node && focusNameOnMount.current) {
      focusNameOnMount.current = false;
      requestAnimationFrame(() => {
        if (nameInput.current === node) node.focus();
      });
    }
  }, []);
  function goTo(next: number) {
    navigated.current = true;
    setStep(next);
  }
  function revisitStep(index: number) {
    if (index >= step || bookingState === "sending") return;
    if (step === 2) {
      setSelectedDay(null);
      setSelectedSlot(null);
      setSlotsByDay(null);
      setAvailability("idle");
    }
    goTo(index);
  }
  function shiftWeek(amount: number) {
    const next = addDays(week, amount * 7);
    const today = dayKey(new Date());
    const nextDay = Array.from({ length: 7 }, (_, index) => dayKey(addDays(next, index)))
      .find((key) => key >= today && Boolean(slotsByDay?.get(key)?.length));
    setWeek(next);
    setSelectedDay(nextDay ?? null);
    setSelectedSlot(null);
    setBookingState("idle");
  }
  function validateContact(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    handleContactContinue();
  }
  function handleContactContinue() {
    const errors: ContactErrors = {};
    if (!name.trim()) errors.name = "Please share your name.";
    if (!emailPattern.test(email.trim())) errors.email = "Please enter a valid email.";
    setContactErrors(errors);
    if (Object.keys(errors).length) {
      (errors.name ? nameInput.current : emailInput.current)?.focus();
      return;
    }
    goTo(1);
  }
  function selectStep(index: number) {
    if (index < step) revisitStep(index);
    else if (index === 1 && step === 0) handleContactContinue();
    else if (index === 0 && step === 0) nameInput.current?.focus();
  }
  async function confirmBooking() {
    if (!selectedSlot || !selectedDay || !slotsByDay?.get(selectedDay)?.includes(selectedSlot) ||
        !name.trim() || !emailPattern.test(email.trim()) || bookingState === "sending") return;
    setBookingState("sending");
    try {
      await createCalBooking({
        data: {
          start: selectedSlot,
          name: name.trim(),
          email: email.trim(),
          notes: topic.trim() || undefined,
          timeZone,
        },
      });
      setBookingState("idle");
      goTo(2);
    } catch {
      setBookingState("error");
    }
  }
  async function copyEmail() {
    try {
      await navigator.clipboard.writeText(designer.email);
      setCopyStatus("copied");
    } catch {
      setCopyStatus("failed");
    }
    clearTimeout(copyTimer.current);
    copyTimer.current = setTimeout(() => setCopyStatus("idle"), 2400);
  }
  function startOver() {
    setName("");
    setEmail("");
    setTopic("");
    setContactErrors({});
    setSlotsByDay(null);
    setAvailability("idle");
    setWeek(startOfWeek(new Date()));
    setSelectedDay(null);
    setSelectedSlot(null);
    setBookingState("idle");
    goTo(0);
  }
  function focusContact() {
    if (bookingState === "sending") return;
    if (step === 0) {
      nameInput.current?.focus();
      return;
    }
    focusNameOnMount.current = true;
    if (step === 2) startOver();
    else goTo(0);
  }
  const now = new Date();
  const firstWeek = startOfWeek(now);
  const lastWeek = startOfWeek(new Date(now.getFullYear(), now.getMonth() + 2, 0));
  const days = Array.from({ length: 7 }, (_, index) => addDays(week, index));
  const daySlots = selectedDay ? slotsByDay?.get(selectedDay) ?? [] : [];
  const doneDate = selectedSlot ? new Date(selectedSlot).toLocaleDateString("en-US", {
    weekday: "long", month: "long", day: "numeric", year: "numeric",
  }) : "";
  const stepTransition = reduce ? { duration: 0 } : { type: "spring" as const, stiffness: 420, damping: 32 };

  return (
    <div className="folio-shell contact-wizard">
      <div className="wizard-lead">
        <header className="wizard-header">
          <h2 id="contact-heading"><MaskedLines lines={[<>Let’s build<span>.</span></>]} /></h2>
          <p>A role to fill. An idea to ship.</p>
        </header>
        <div className="wizard-lead-actions">
          <button type="button" className="cta" onClick={focusContact} disabled={bookingState === "sending"}>
            Book a 30-min call <ArrowRight size={18} data-arrow aria-hidden />
          </button>
          <a href={designer.phoneHref} className="cta cta-outline">Just call me</a>
        </div>
        <div className="wizard-direct-email">
          <a href={`mailto:${designer.email}`}>{designer.email}</a>
          <button type="button" onClick={copyEmail} aria-label="Copy email address">{copyStatus === "copied" ? <Check size={18} aria-hidden /> : <Copy size={18} aria-hidden />}</button>
          <span className="wizard-copy-status" aria-live="polite">{copyStatus === "copied" ? "Copied" : copyStatus === "failed" ? "Select the email address to copy it." : ""}</span>
        </div>
      </div>
      <div className="wizard-content">
        <ol className="wizard-steps" aria-label="Contact progress">
          {labels.map((label, index) => (
            <li key={label} data-complete={index < step || undefined} data-active={index === step || undefined}>
              <button type="button" className="wizard-step-row" onClick={() => selectStep(index)} disabled={bookingState === "sending" || (index === 2 && step !== 2)} aria-current={index === step ? "step" : undefined}>
                <span className="wizard-step-copy">
                  <span className="wizard-step-label">{label}</span>
                </span>
                <span className="wizard-step-status" aria-hidden="true">
                  {index === step ? (
                    <motion.span layoutId="wizard-step-square" className="wizard-step-square" transition={stepTransition} />
                  ) : index < step ? <Check size={14} strokeWidth={2} /> : null}
                </span>
                {index < step && <span className="wizard-step-bar wizard-step-bar-complete" aria-hidden="true" />}
                {index === step && <motion.span layoutId="wizard-step-bar" className="wizard-step-bar wizard-step-bar-active" transition={stepTransition} aria-hidden="true" />}
              </button>
            </li>
          ))}
        </ol>
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={step}
          className="wizard-panel"
          initial={reduce ? false : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reduce ? undefined : { opacity: 0, y: -8 }}
          transition={{ duration: reduce ? 0 : 0.22, ease: [0.22, 1, 0.36, 1] }}
        >
          {step === 0 && (
            <form onSubmit={validateContact} noValidate>
              <h3 ref={focusHeading} tabIndex={-1}>How can I reach you?</h3>
              <div className="wizard-fields">
                <div className="wizard-field">
                  <label htmlFor="wizard-call-name">Name</label>
                  <input ref={setNameInput} id="wizard-call-name" name="name" autoComplete="name" placeholder="Your name" value={name} onChange={(event) => { setName(event.target.value); setContactErrors((errors) => ({ ...errors, name: undefined })); }} aria-invalid={Boolean(contactErrors.name)} aria-describedby={contactErrors.name ? "wizard-call-name-error" : undefined} required />
                  {contactErrors.name && <p id="wizard-call-name-error" className="wizard-error">{contactErrors.name}</p>}
                </div>
                <div className="wizard-field">
                  <label htmlFor="wizard-call-email">Email</label>
                  <input ref={emailInput} id="wizard-call-email" name="email" type="email" autoComplete="email" placeholder="you@company.com" value={email} onChange={(event) => { setEmail(event.target.value); setContactErrors((errors) => ({ ...errors, email: undefined })); }} aria-invalid={Boolean(contactErrors.email)} aria-describedby={contactErrors.email ? "wizard-call-email-error" : undefined} required />
                  {contactErrors.email && <p id="wizard-call-email-error" className="wizard-error">{contactErrors.email}</p>}
                </div>
                <div className="wizard-field">
                  <label htmlFor="wizard-call-topic">Project or topic <span>(optional)</span></label>
                  <textarea id="wizard-call-topic" name="topic" rows={2} placeholder="A little context for our call." value={topic} onChange={(event) => setTopic(event.target.value)} />
                </div>
              </div>
              <div className="wizard-actions">
                <button type="submit" className="cta wizard-primary">Pick a time <ArrowRight size={18} data-arrow aria-hidden /></button>
              </div>
            </form>
          )}

          {step === 1 && (
            <>
              <h3 ref={focusHeading} tabIndex={-1}>When works for your 30-min call?</h3>
              <div className="wizard-calendar">
                <div className="wizard-week-head">
                  <button type="button" onClick={() => shiftWeek(-1)} disabled={week <= firstWeek || bookingState === "sending"} aria-label="Previous week"><ChevronLeft size={18} aria-hidden /></button>
                  <p>{weekLabel(week)}</p>
                  <button type="button" onClick={() => shiftWeek(1)} disabled={week >= lastWeek || bookingState === "sending"} aria-label="Next week"><ChevronRight size={18} aria-hidden /></button>
                </div>
                <div className="wizard-days" aria-label="Choose a day">
                  {days.map((day) => {
                    const key = dayKey(day);
                    const hasSlots = Boolean(slotsByDay?.get(key)?.length);
                    return (
                      <button key={key} type="button" aria-label={`${day.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })}${hasSlots ? ", available" : ", no openings"}`} aria-pressed={selectedDay === key} disabled={key < dayKey(now) || bookingState === "sending"} data-available={hasSlots || undefined} onClick={() => { setSelectedDay(key); setSelectedSlot(null); setBookingState("idle"); }}>
                        <span>{day.toLocaleDateString("en-US", { weekday: "short" }).toUpperCase()}</span>
                        <strong>{day.getDate()}</strong>
                        <i aria-hidden="true" />
                      </button>
                    );
                  })}
                </div>
              </div>
              {availability === "loading" || availability === "idle" ? (
                <p className="wizard-availability" role="status">Checking availability…</p>
              ) : availability === "error" ? (
                <p className="wizard-availability" role="alert">Availability didn’t load. <button type="button" onClick={() => setAttempt((value) => value + 1)}>Try again</button> or open Cal.com below.</p>
              ) : daySlots.length ? (
                <div className="wizard-times" aria-label="Choose a time">
                  {daySlots.map((slot, slotIndex) => (
                    <button key={slot} type="button" style={{ "--slot-i": slotIndex } as CSSProperties} aria-pressed={selectedSlot === slot} disabled={bookingState === "sending"} onClick={() => { setSelectedSlot(slot); setBookingState("idle"); }}>{formatTime(slot)}</button>
                  ))}
                </div>
              ) : (
                <p className="wizard-empty">No openings this day — pick another date.</p>
              )}
              <div className="wizard-calendar-meta">
                <p>Times shown in {timeZone.replace(/_/g, " ")}.</p>
                <a href="https://cal.com/edwinperez/30min" className="folio-text-link" target="_blank" rel="noopener noreferrer">Open in Cal.com <ArrowUpRight size={15} aria-hidden /></a>
              </div>
              {bookingState === "error" && <p className="wizard-error" role="alert">The booking didn’t go through. Try again or open Cal.com directly.</p>}
              <div className="wizard-actions">
                <button type="button" className="folio-text-link wizard-back" disabled={bookingState === "sending"} onClick={() => goTo(0)}><ArrowLeft size={18} aria-hidden /> Back</button>
                <button type="button" className="cta wizard-primary" disabled={!selectedSlot || bookingState === "sending"} onClick={confirmBooking}>{bookingState === "sending" ? "Booking…" : "Confirm booking"} <ArrowRight size={18} data-arrow aria-hidden /></button>
              </div>
            </>
          )}

          {step === 2 && (
            <div className="wizard-done" role="status">
              <span className="wizard-done-mark"><Check size={24} aria-hidden /></span>
              <h3 ref={focusHeading} tabIndex={-1}>You’re booked.</h3>
              <div className="wizard-confirmation">
                <p>{doneDate}</p>
                <strong>{selectedSlot ? formatTime(selectedSlot) : ""} · 30 minutes</strong>
                <span>A confirmation and calendar invite are on their way to {email.trim()}.</span>
              </div>
              <div className="wizard-done-links"><button type="button" className="folio-text-link" onClick={focusContact}>Book another time</button></div>
            </div>
          )}
        </motion.div>
      </AnimatePresence>
      </div>
    </div>
  );
}
