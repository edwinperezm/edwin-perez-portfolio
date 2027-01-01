import { createServerFn } from "@tanstack/react-start";

const CAL_TRPC = "https://app.cal.com/api/trpc";
const CAL_USER = "edwinperez";
const CAL_SLUG = "30min";

export type CalAvailability = {
  /** ISO strings of bookable slot starts (UTC instant). */
  slots: string[];
  /** Event length in minutes. */
  length: number;
  /** Host timezone. */
  timeZone: string;
};

/**
 * Proxy Cal.com's public slots endpoint (same one the embed booker uses) and
 * decode its compressed slot list. `starts` is [firstSlotMinutesSinceEpoch,
 * ...cumulativeDeltasInMinutes].
 */
export const fetchCalAvailability = createServerFn({ method: "GET" })
  .inputValidator((data: { start: string; end: string }) => data)
  .handler(async ({ data }): Promise<CalAvailability> => {
    const input = {
      json: {
        isTeamEvent: false,
        usernameList: [CAL_USER],
        eventTypeSlug: CAL_SLUG,
        skipContactOwner: false,
        embedConnectVersion: "0",
        _isDryRun: false,
        startTime: data.start,
        endTime: data.end,
      },
    };
    const url = `${CAL_TRPC}/slots/getAvailabilityRanges?input=${encodeURIComponent(JSON.stringify(input))}`;
    const res = await fetch(url, { headers: { accept: "application/json" } });
    if (!res.ok) throw new Error(`Cal availability failed: ${res.status}`);
    const payload = (await res.json()) as {
      result?: { data?: { json?: { starts?: number[]; event?: { length?: number; timeZone?: string } } } };
    };
    const json = payload.result?.data?.json;
    const starts = json?.starts ?? [];
    const slots: string[] = [];
    if (starts.length > 0) {
      let cur = starts[0];
      slots.push(new Date(cur * 60000).toISOString());
      for (let i = 1; i < starts.length; i++) {
        cur += starts[i];
        slots.push(new Date(cur * 60000).toISOString());
      }
    }
    return {
      slots,
      length: json?.event?.length ?? 30,
      timeZone: json?.event?.timeZone ?? "America/Puerto_Rico",
    };
  });

export type CalBookingInput = {
  /** ISO start instant chosen by the visitor. */
  start: string;
  name: string;
  email: string;
  notes?: string;
  /** Visitor timezone (IANA). */
  timeZone: string;
};

export const createCalBooking = createServerFn({ method: "POST" })
  .inputValidator((data: CalBookingInput) => data)
  .handler(async ({ data }) => {
    const startMs = new Date(data.start).getTime();
    const end = new Date(startMs + 30 * 60000).toISOString();
    /* The booker's real REST endpoint. Contract proven against the live
      service with _isDryRun — same validation, no booking created. */
    const res = await fetch("https://app.cal.com/api/book/event", {
      method: "POST",
      headers: { "content-type": "application/json", accept: "application/json" },
      body: JSON.stringify({
        eventTypeId: 3182169,
        start: data.start,
        end,
        timeZone: data.timeZone,
        language: "en",
        user: CAL_USER,
        responses: {
          email: data.email,
          name: data.name,
          notes: data.notes ?? "",
          guests: [],
          title: `30-min intro call — ${data.name}`,
        },
        metadata: {},
      }),
    });
    const text = await res.text();
    let parsed: { uid?: string; status?: string; message?: string } = {};
    try {
      parsed = JSON.parse(text);
    } catch {
      throw new Error(`Cal booking failed (${res.status})`);
    }
    if (!res.ok || parsed.message) {
      throw new Error(parsed.message ?? `Cal booking failed (${res.status})`);
    }
    return { ok: true as const, uid: parsed.uid ?? null };
  });
