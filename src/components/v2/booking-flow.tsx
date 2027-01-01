"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, ArrowRight, Check } from "lucide-react";
import { fetchCalAvailability, createCalBooking } from "@/lib/cal";

type Step = 0 | 1 | 2 | 3;

type DaySlots = Map<string, string[]>;

function dayKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function formatTime(iso: string): string {
  return new Date(iso)
    .toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", hour12: true })
    .replace(/\s/g, "")
    .toLowerCase();
}

const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];
const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

export function BookingFlow({ onWriteInstead }: { onWriteInstead?: () => void }) {
  const [step, setStep] = useState<Step>(0);
  const [slotsByDay, setSlotsByDay] = useState<DaySlots | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [cursor, setCursor] = useState(() => {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() };
  });
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const [selectedSlot, setSelectedSlot] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [notes, setNotes] = useState("");
  const [submitState, setSubmitState] = useState<"idle" | "sending" | "error">("idle");
  const [doneSummary, setDoneSummary] = useState<string>("");

  const timeZone = useMemo(() => Intl.DateTimeFormat().resolvedOptions().timeZone, []);

  useEffect(() => {
    let cancelled = false;
    const now = new Date();
    const start = new Date(now.getFullYear(), now.getMonth(), 1);
    /* Cal caps the window at the end of the month after the start month. */
    const end = new Date(now.getFullYear(), now.getMonth() + 2, 1);
    fetchCalAvailability({
      data: { start: start.toISOString(), end: end.toISOString() },
    })
      .then((result) => {
        if (cancelled) return;
        const grouped: DaySlots = new Map();
        for (const iso of result.slots) {
          const key = dayKey(new Date(iso));
          const list = grouped.get(key) ?? [];
          list.push(iso);
          grouped.set(key, list);
        }
        setSlotsByDay(grouped);
        /* Open on the first month that actually has openings. */
        const keys = Array.from(grouped.keys()).sort();
        if (keys.length > 0) {
          const [y, m] = keys[0].split("-").map(Number);
          const nowD = new Date();
          if (y !== nowD.getFullYear() || m - 1 !== nowD.getMonth()) {
            setCursor({ year: y, month: m - 1 });
          }
        }
      })
      .catch(() => {
        if (!cancelled) setLoadError(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  /* ---- month grid math ---- */
  const todayKey = dayKey(new Date());
  const firstOfMonth = new Date(cursor.year, cursor.month, 1);
  const startWeekday = firstOfMonth.getDay();
  const daysInMonth = new Date(cursor.year, cursor.month + 1, 0).getDate();
  const cells: Array<{ key: string; day: number } | null> = [];
  for (let i = 0; i < startWeekday; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) {
    cells.push({ key: dayKey(new Date(cursor.year, cursor.month, d)), day: d });
  }
  while (cells.length % 7 !== 0) cells.push(null);

  const now = new Date();
  const atCurrentMonth = cursor.year === now.getFullYear() && cursor.month === now.getMonth();
  const maxDate = new Date(now);
  maxDate.setDate(maxDate.getDate() + 45);
  const atMaxMonth =
    cursor.year === maxDate.getFullYear() && cursor.month === maxDate.getMonth();

  function shiftMonth(delta: number) {
    setCursor((c) => {
      const next = new Date(c.year, c.month + delta, 1);
      return { year: next.getFullYear(), month: next.getMonth() };
    });
  }

  function pickDay(key: string) {
    setSelectedDay(key);
    setStep(1);
  }

  function pickSlot(iso: string) {
    setSelectedSlot(iso);
    setStep(2);
  }

  const monthHasOpenings = cells.some(
    (cell) => cell && cell.key >= todayKey && Boolean(slotsByDay?.get(cell.key)?.length)
  );
  /* Current month + next month count as open — the "haven't opened yet"
    message is only for months beyond those. */
  const lastOpen = new Date(now.getFullYear(), now.getMonth() + 1, 1);
  const viewingFutureMonth =
    cursor.year > lastOpen.getFullYear() ||
    (cursor.year === lastOpen.getFullYear() && cursor.month > lastOpen.getMonth());
  const selectedSlots = selectedDay ? slotsByDay?.get(selectedDay) ?? [] : [];
  const selectedDateLabel = selectedSlot
    ? new Date(`${selectedDay}T12:00:00`).toLocaleDateString("en-US", {
        weekday: "long",
        month: "long",
        day: "numeric",
      })
    : "";

  const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
  const canConfirm = name.trim().length > 1 && emailValid && submitState !== "sending";

  async function confirm() {
    if (!selectedSlot || !canConfirm) return;
    setSubmitState("sending");
    try {
      await createCalBooking({
        data: {
          start: selectedSlot,
          name: name.trim(),
          email: email.trim(),
          notes: notes.trim() || undefined,
          timeZone,
        },
      });
      const dateLabel = new Date(selectedSlot).toLocaleDateString("en-US", {
        weekday: "long",
        month: "long",
        day: "numeric",
      });
      setDoneSummary(`${dateLabel} · ${formatTime(selectedSlot)}`);
      setStep(3);
      setSubmitState("idle");
    } catch {
      setSubmitState("error");
    }
  }

  function reset() {
    setStep(0);
    setSelectedDay(null);
    setSelectedSlot(null);
    setNotes("");
    setSubmitState("idle");
  }

  function panelPos(index: number): "prev" | "active" | "next" {
    if (index === step) return "active";
    return index < step ? "prev" : "next";
  }

  return (
    <div className="bk">
      <div className="bk-panels">
        {/* Step 0 — pick a date */}
        <section className="bk-panel" data-pos={panelPos(0)} aria-hidden={step !== 0}>
          <div className="bk-month-head">
            <button
              type="button"
              className="bk-nav"
              onClick={() => shiftMonth(-1)}
              disabled={atCurrentMonth}
              aria-label="Previous month"
            >
              <ArrowLeft size={16} aria-hidden />
            </button>
            <p className="bk-month-label">
              {MONTHS[cursor.month]} {cursor.year}
            </p>
            <button
              type="button"
              className="bk-nav"
              onClick={() => shiftMonth(1)}
              disabled={atMaxMonth}
              aria-label="Next month"
            >
              <ArrowRight size={16} aria-hidden />
            </button>
          </div>
          <div className="bk-weekdays">
            {WEEKDAYS.map((w) => (
              <span key={w}>{w}</span>
            ))}
          </div>
          <div className="bk-grid" data-loading={slotsByDay === null && !loadError || undefined}>
            {cells.map((cell, i) => {
              if (!cell) return <span key={`x${i}`} className="bk-cell bk-cell-empty" />;
              const available = Boolean(slotsByDay?.get(cell.key)?.length) && cell.key >= todayKey;
              return (
                <button
                  key={cell.key}
                  type="button"
                  className="bk-cell"
                  data-available={available || undefined}
                  data-selected={selectedDay === cell.key || undefined}
                  disabled={!available}
                  onClick={() => pickDay(cell.key)}
                >
                  {cell.day}
                </button>
              );
            })}
          </div>
          {slotsByDay !== null && !monthHasOpenings && !loadError && (
            <div className="bk-month-veil">
              <p>
                {viewingFutureMonth
                  ? `${MONTHS[cursor.month]}’s dates haven’t opened yet.`
                  : `No openings left in ${MONTHS[cursor.month]}.`}
              </p>
              {onWriteInstead ? (
                <button type="button" className="cta bk-veil-cta" onClick={onWriteInstead}>
                  Write a note <ArrowRight size={20} data-arrow aria-hidden />
                </button>
              ) : null}
            </div>
          )}
          {slotsByDay === null && !loadError && <p className="bk-note">Checking availability…</p>}
          {loadError && (
            <p className="bk-note bk-note-error">
              Availability didn’t load. <a href="https://cal.com/edwinperez/30min" target="_blank" rel="noopener noreferrer">Open in Cal.com</a>
            </p>
          )}

        </section>

        {/* Step 1 — pick a time */}
        <section className="bk-panel" data-pos={panelPos(1)} aria-hidden={step !== 1}>
          <div className="bk-step-head">
            <button type="button" className="bk-nav" onClick={() => setStep(0)} aria-label="Back to calendar">
              <ArrowLeft size={16} aria-hidden />
            </button>
            <div>
              <p className="bk-step-title">{selectedDay ? new Date(`${selectedDay}T12:00:00`).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" }) : ""}</p>
              <p className="bk-step-sub">Times in {timeZone.replace(/_/g, " ")}</p>
            </div>
          </div>
          <div className="bk-times">
            {selectedSlots.map((iso) => (
              <button
                key={iso}
                type="button"
                className="bk-time"
                data-selected={selectedSlot === iso || undefined}
                onClick={() => pickSlot(iso)}
              >
                {formatTime(iso)}
              </button>
            ))}
          </div>
        </section>

        {/* Step 2 — details */}
        <section className="bk-panel" data-pos={panelPos(2)} aria-hidden={step !== 2}>
          <div className="bk-step-head">
            <button type="button" className="bk-nav" onClick={() => setStep(1)} aria-label="Back to times">
              <ArrowLeft size={16} aria-hidden />
            </button>
            <div>
              <p className="bk-step-title">{selectedDateLabel}</p>
              <p className="bk-step-sub">{selectedSlot ? `${formatTime(selectedSlot)} · 30 min` : ""}</p>
            </div>
          </div>
          <div className="bk-form">
            <div className="letter-sender">
              <div className="letter-field">
                <label htmlFor="bk-name">Your name</label>
                <input
                  id="bk-name"
                  autoComplete="name"
                  placeholder="Jane Appleseed"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>
              <div className="letter-field">
                <label htmlFor="bk-email">Email</label>
                <input
                  id="bk-email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@company.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
            </div>
            <div className="letter-field">
              <label htmlFor="bk-notes">Anything I should know? <span className="bk-optional">(optional)</span></label>
              <textarea
                id="bk-notes"
                rows={1}
                placeholder="Context for the call."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>
            {submitState === "error" && (
              <p className="bk-note bk-note-error">
                The booking didn’t go through. Try again or use{" "}
                <a href="https://cal.com/edwinperez/30min" target="_blank" rel="noopener noreferrer">Cal.com directly</a>.
              </p>
            )}
            <div className="letter-actions">
              <p>Confirmation goes to your email.</p>
              <button type="button" className="cta" disabled={!canConfirm} onClick={confirm}>
                {submitState === "sending" ? "Booking…" : "Confirm booking"}{" "}
                <ArrowRight size={20} data-arrow aria-hidden />
              </button>
            </div>
          </div>
        </section>

        {/* Step 3 — confirmed */}
        <section className="bk-panel" data-pos={panelPos(3)} aria-hidden={step !== 3}>
          <div className="bk-done" role="status">
            <Check size={40} strokeWidth={1.25} aria-hidden />
            <h3>You’re booked.</h3>
            <p className="bk-done-when">{doneSummary}</p>
            <p className="bk-note">
              A confirmation and calendar invite are on their way to {email.trim()}.
            </p>
            <button type="button" className="folio-text-link" onClick={reset}>
              Book another time
            </button>
          </div>
        </section>
      </div>
      <p className="bk-fallback">
        <a href="https://cal.com/edwinperez/30min" target="_blank" rel="noopener noreferrer">
          Open in Cal.com
        </a>
      </p>
    </div>
  );
}
