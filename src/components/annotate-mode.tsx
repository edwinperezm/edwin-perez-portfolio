"use client";

import { useEffect, useRef, useState } from "react";
import {
  loadAnnotations,
  saveAnnotations,
  type Annotation,
} from "@/lib/annotations";

type StylesMap = Record<string, string>;
type Target = Pick<
  Annotation,
  "selector" | "component" | "text" | "rect" | "styles"
>;

const SPACING_PROPS = [
  "marginTop",
  "marginRight",
  "marginBottom",
  "marginLeft",
  "paddingTop",
  "paddingRight",
  "paddingBottom",
  "paddingLeft",
  "gap",
] as const;

const LAYOUT_PROPS = [
  "display",
  "flexDirection",
  "alignItems",
  "justifyContent",
  "width",
  "height",
] as const;

const WIDTH_MODES = [
  { label: "Hug", value: "fit-content" },
  { label: "Fill", value: "100%" },
  { label: "Fixed", value: "__fixed" },
] as const;

const DISPLAY_OPTIONS = ["block", "flex", "inline-flex", "grid", "inline-block"] as const;

const boxCache = new WeakMap<Element, StylesMap>();

function boxStyles(el: Element, fresh = false): StylesMap {
  if (!fresh) {
    const cached = boxCache.get(el);
    if (cached) return cached;
  }
  const cs = getComputedStyle(el);
  const s: StylesMap = {
    display: cs.display,
    fontSize: cs.fontSize,
  };
  for (const k of SPACING_PROPS) s[k] = cs[k];
  for (const k of LAYOUT_PROPS) if (k !== "display") s[k] = cs[k];
  boxCache.set(el, s);
  return s;
}

function cssPath(el: Element): string {
  const parts: string[] = [];
  let node: Element | null = el;
  while (node && node !== document.body && parts.length < 6) {
    const tag = node.tagName.toLowerCase();
    const sel = node.id
      ? `${tag}#${node.id}`
      : `${tag}:nth-of-type(${Array.from(node.parentElement?.children ?? []).filter((c) => c.tagName === node?.tagName).indexOf(node) + 1})`;
    parts.unshift(sel);
    node = node.parentElement;
  }
  return parts.join(" > ");
}

function describe(el: Element): Target {
  const rect = el.getBoundingClientRect();
  const component =
    el.closest("[data-component-name]")?.getAttribute("data-component-name") ??
    "";
  const text = (el.textContent ?? "").trim().replace(/\s+/g, " ").slice(0, 60);
  return {
    selector: cssPath(el),
    component,
    text,
    rect: { x: rect.x, y: rect.y, w: rect.width, h: rect.height },
    styles: boxStyles(el),
  };
}

function px(v?: string) {
  return v ? Math.round(parseFloat(v) * 10) / 10 : 0;
}

function compactSpacing(s: StylesMap) {
  const m = `${px(s.marginTop)} ${px(s.marginRight)} ${px(s.marginBottom)} ${px(s.marginLeft)}`;
  const p = `${px(s.paddingTop)} ${px(s.paddingRight)} ${px(s.paddingBottom)} ${px(s.paddingLeft)}`;
  return { m, p };
}

function applyOverrides(el: HTMLElement, overrides: StylesMap) {
  for (const [k, v] of Object.entries(overrides)) {
    if (v === "") el.style.removeProperty(k.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`));
    else
      el.style.setProperty(
        k.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`),
        /^\d+$/.test(v) ? `${v}px` : v,
        "important",
      );
  }
}

function Field({
  label,
  prop,
  value,
  live,
  onChange,
}: {
  label: string;
  prop: string;
  value: string;
  live: string;
  onChange: (prop: string, v: string) => void;
}) {
  return (
    <label className="flex min-w-0 flex-1 flex-col items-center">
      <span className="text-[8px] uppercase text-neutral-400">{label}</span>
      <input
        value={value}
        placeholder={String(px(live))}
        onChange={(e) => onChange(prop, e.target.value)}
        className="w-full rounded border border-black/10 bg-white px-1 py-0.5 text-center text-[10px]"
      />
    </label>
  );
}

function Seg({
  label,
  value,
  options,
  onPick,
}: {
  label: string;
  value: string;
  options: readonly string[];
  onPick: (v: string) => void;
}) {
  return (
    <div className="flex min-w-0 flex-1 flex-col">
      <span className="text-[8px] uppercase text-neutral-400">{label}</span>
      <div className="flex overflow-hidden rounded border border-black/10">
        {options.map((o) => (
          <button
            key={o}
            onClick={() => onPick(o)}
            className={`min-w-0 flex-1 truncate px-1 py-0.5 text-[9px] capitalize ${
              value === o ? "bg-neutral-900 text-white" : "bg-white text-neutral-600"
            }`}
            title={o}
          >
            {o}
          </button>
        ))}
      </div>
    </div>
  );
}

export function AnnotateMode() {
  const [enabled, setEnabled] = useState(false);
  const [items, setItems] = useState<Annotation[]>([]);
  const [draft, setDraft] = useState<{ t: Target; el: Element; o: StylesMap } | null>(null);
  const [note, setNote] = useState("");
  const [status, setStatus] = useState("");
  const boxRef = useRef<HTMLDivElement>(null);
  const tipRef = useRef<HTMLDivElement>(null);
  const modelRef = useRef<HTMLDivElement>(null);
  const mTRef = useRef<HTMLDivElement>(null);
  const mRRef = useRef<HTMLDivElement>(null);
  const mBRef = useRef<HTMLDivElement>(null);
  const mLRef = useRef<HTMLDivElement>(null);
  const padRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const undoStack = useRef<Array<() => void>>([]);
  const lastUndoKey = useRef("");

  const pushUndo = (fn: () => void) => undoStack.current.push(fn);

  const undo = () => {
    const fn = undoStack.current.pop();
    if (fn) {
      lastUndoKey.current = "";
      fn();
      setStatus("undo");
      setTimeout(() => setStatus(""), 1500);
    }
  };

  useEffect(() => {
    if (!import.meta.env.DEV) return;
    loadAnnotations()
      .then((loaded) => {
        setItems(loaded);
        for (const a of loaded) {
          if (!a.overrides || !Object.keys(a.overrides).length) continue;
          try {
            const el = document.querySelector(a.selector);
            if (el instanceof HTMLElement) applyOverrides(el, a.overrides);
          } catch {
            /* selector inválido */
          }
        }
      })
      .catch(() => {});
  }, []);

  const paintModel = (el: Element) => {
    const model = modelRef.current;
    if (!model) return;
    const r = el.getBoundingClientRect();
    const cs = getComputedStyle(el);
    const num = (v: string) => parseFloat(v) || 0;
    const mt = num(cs.marginTop);
    const mr = num(cs.marginRight);
    const mb = num(cs.marginBottom);
    const ml = num(cs.marginLeft);
    const pt = num(cs.paddingTop);
    const pr = num(cs.paddingRight);
    const pb = num(cs.paddingBottom);
    const pl = num(cs.paddingLeft);
    const x = r.x;
    const y = r.y;
    const w = r.width;
    const h = r.height;
    const place = (
      node: HTMLDivElement | null,
      left: number,
      top: number,
      width: number,
      height: number,
    ) => {
      if (!node) return;
      node.style.display = width > 0.5 && height > 0.5 ? "block" : "none";
      node.style.left = `${left}px`;
      node.style.top = `${top}px`;
      node.style.width = `${Math.max(0, width)}px`;
      node.style.height = `${Math.max(0, height)}px`;
    };
    place(mTRef.current, x - ml, y - mt, w + ml + mr, mt);
    place(mBRef.current, x - ml, y + h, w + ml + mr, mb);
    place(mLRef.current, x - ml, y, ml, h);
    place(mRRef.current, x + w, y, mr, h);
    place(padRef.current, x, y, w, h);
    place(contentRef.current, x + pl, y + pt, w - pl - pr, h - pt - pb);
    model.style.display = "block";
  };

  useEffect(() => {
    if (!enabled) return;

    const move = (e: MouseEvent) => {
      const t = e.target as Element | null;
      if (!t || t.closest("[data-annotate-ui]")) {
        if (modelRef.current) modelRef.current.style.display = "none";
        return;
      }
      const r = t.getBoundingClientRect();
      const b = boxRef.current;
      if (b) {
        b.style.left = `${r.x}px`;
        b.style.top = `${r.y}px`;
        b.style.width = `${r.width}px`;
        b.style.height = `${r.height}px`;
      }
      paintModel(t);
      const tip = tipRef.current;
      if (tip) {
        const s = boxStyles(t);
        const { m, p } = compactSpacing(s);
        const name =
          t.closest("[data-component-name]")?.getAttribute("data-component-name") ??
          t.tagName.toLowerCase();
        tip.innerHTML =
          `<span class="text-sky-300">${name}</span> ${Math.round(r.width)}×${Math.round(r.height)}` +
          `<br><span class="text-orange-300">m ${m}</span> ` +
          `<span class="text-green-300">p ${p}</span>` +
          (s.gap && s.gap !== "normal" && s.gap !== "0px"
            ? ` <span class="text-purple-300">gap ${s.gap}</span>`
            : "");
        tip.style.left = `${Math.max(8, r.x)}px`;
        tip.style.top = `${Math.max(8, r.y - 40)}px`;
      }
    };

    const click = (e: MouseEvent) => {
      const t = e.target as Element | null;
      if (!t || t.closest("[data-annotate-ui]")) return;
      e.preventDefault();
      e.stopPropagation();
      e.stopImmediatePropagation();
      const existing = items.find((a) => {
        try {
          return document.querySelector(a.selector) === t;
        } catch {
          return false;
        }
      });
      lastUndoKey.current = "";
      paintModel(t);
      setDraft({ t: describe(t), el: t, o: existing?.overrides ?? {} });
      setNote(existing?.note ?? "");
    };

    const keys = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === "TEXTAREA" || t.tagName === "INPUT")) return;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        undo();
      }
    };

    document.addEventListener("mousemove", move, true);
    document.addEventListener("click", click, true);
    document.addEventListener("keydown", keys, true);
    return () => {
      document.removeEventListener("mousemove", move, true);
      document.removeEventListener("click", click, true);
      document.removeEventListener("keydown", keys, true);
    };
  }, [enabled, items]);

  const setProp = (prop: string, v: string) => {
    if (!draft) return;
    const el = draft.el as HTMLElement;
    const cssProp = prop.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);
    const key = `${draft.t.selector}|${prop}`;
    if (lastUndoKey.current !== key) {
      lastUndoKey.current = key;
      const prev = draft.o[prop];
      pushUndo(() => {
        if (prev === undefined) el.style.removeProperty(cssProp);
        else el.style.setProperty(cssProp, /^\d+$/.test(prev) ? `${prev}px` : prev, "important");
        setDraft((d) => {
          if (!d || d.el !== el) return d;
          const o = { ...d.o };
          if (prev === undefined) delete o[prop];
          else o[prop] = prev;
          return { ...d, o, t: { ...d.t, styles: boxStyles(el, true) } };
        });
      });
    }
    el.style.setProperty(
      prop.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`),
      /^\d+$/.test(v) ? `${v}px` : v || "0px",
      "important",
    );
    requestAnimationFrame(() => paintModel(el));
    setDraft((d) =>
      d
        ? {
            ...d,
            o: { ...d.o, [prop]: v },
            t: { ...d.t, styles: boxStyles(el, true) },
          }
        : d,
    );
  };

  const add = () => {
    if (!draft) return;
    const id = crypto.randomUUID();
    setItems((s) => {
      const filtered = s.filter((a) => {
        try {
          return document.querySelector(a.selector) !== draft.el;
        } catch {
          return true;
        }
      });
      return [
        ...filtered,
        {
          ...draft.t,
          note: note.trim(),
          overrides: draft.o,
          id,
          url: location.pathname,
          createdAt: Date.now(),
        },
      ];
    });
    pushUndo(() => {
      setItems((s) => s.filter((x) => x.id !== id));
    });
    lastUndoKey.current = "";
    setDraft(null);
    setNote("");
    setStatus("");
  };

  const revert = (a: Annotation) => {
    const prev = a.overrides ?? {};
    try {
      const el = document.querySelector(a.selector) as HTMLElement | null;
      if (el && a.overrides) {
        for (const k of Object.keys(a.overrides)) {
          el.style.removeProperty(
            k.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`),
          );
        }
      }
    } catch {
      /* ignore */
    }
    setItems((s) =>
      s.map((x) => (x.id === a.id ? { ...x, overrides: {} } : x)),
    );
    pushUndo(() => {
      try {
        const el = document.querySelector(a.selector);
        if (el instanceof HTMLElement) applyOverrides(el, prev);
      } catch {
        /* ignore */
      }
      setItems((s) =>
        s.map((x) => (x.id === a.id ? { ...x, overrides: prev } : x)),
      );
    });
  };

  const remove = (a: Annotation) => {
    setItems((s) => s.filter((x) => x.id !== a.id));
    pushUndo(() => setItems((s) => [...s, a]));
  };

  const save = async () => {
    setStatus("saving…");
    try {
      const r = await saveAnnotations({ data: items });
      setStatus(`saved ${r.count}`);
    } catch {
      setStatus("error");
    }
    setTimeout(() => setStatus(""), 2000);
  };

  if (!import.meta.env.DEV) return null;

  const draftStyles = draft?.t.styles ?? {};
  const { m: dm, p: dp } = compactSpacing(draftStyles);

  return (
    <>
      <div
        ref={modelRef}
        data-annotate-ui
        style={{ display: "none" }}
        className={`pointer-events-none fixed inset-0 z-[9997] ${
          enabled ? "" : "hidden"
        }`}
      >
        <div ref={mTRef} className="fixed bg-orange-400/40" />
        <div ref={mBRef} className="fixed bg-orange-400/40" />
        <div ref={mLRef} className="fixed bg-orange-400/40" />
        <div ref={mRRef} className="fixed bg-orange-400/40" />
        <div ref={padRef} className="fixed bg-green-400/35" />
        <div ref={contentRef} className="fixed bg-sky-200/40" />
      </div>
      <div
        ref={boxRef}
        className={`pointer-events-none fixed z-[9998] rounded border-2 border-sky-500 transition-none ${
          enabled ? "" : "hidden"
        }`}
      />
      <div
        ref={tipRef}
        data-annotate-ui
        className={`pointer-events-none fixed z-[9998] rounded-md bg-neutral-900/95 px-2 py-1 font-mono text-[10px] leading-4 text-neutral-200 whitespace-nowrap ${
          enabled ? "" : "hidden"
        }`}
      />

      <button
        data-annotate-ui
        onClick={() => setEnabled((s) => !s)}
        className={`fixed right-4 bottom-4 z-[9999] rounded-full px-4 py-2 text-xs font-medium shadow-lg transition-colors ${
          enabled ? "bg-sky-600 text-white" : "bg-neutral-900/80 text-white"
        }`}
      >
        {enabled ? "✓ Annotating…" : "Annotate"}
        {items.length > 0 ? ` (${items.length})` : ""}
      </button>

      <aside
        data-annotate-ui
        className={`fixed top-20 right-4 bottom-4 z-[9999] w-80 flex-col rounded-2xl border border-black/10 bg-white/95 p-4 shadow-xl backdrop-blur transition-all ${
          enabled ? "flex" : "hidden"
        }`}
      >
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold">Annotate & edit</h3>
          <div className="flex gap-2">
            <button
              onClick={undo}
              className="rounded-lg border border-black/10 bg-white px-3 py-1.5 text-xs font-medium text-neutral-600"
            >
              Undo
            </button>
            <button
              onClick={save}
              className="rounded-lg bg-black px-3 py-1.5 text-xs font-medium text-white"
            >
              Save{status ? ` · ${status}` : ""}
            </button>
          </div>
        </div>

        {draft && (
          <div className="mt-3 rounded-xl border border-sky-300 bg-sky-50 p-3">
            <p className="truncate text-[11px] text-neutral-500">
              {draft.t.component || draft.t.selector}
            </p>
            <p className="truncate text-[11px] italic text-neutral-400">
              “{draft.t.text}”
            </p>

            <div className="mt-2 overflow-hidden rounded-lg border border-black/10 text-[9px]">
              <div className="bg-orange-100 p-1.5">
                <div className="grid grid-cols-4 gap-1 text-orange-800">
                  {(["marginTop", "marginRight", "marginBottom", "marginLeft"] as const).map((prop, i) => (
                    <Field
                      key={prop}
                      label={["mt", "mr", "mb", "ml"][i]}
                      prop={prop}
                      value={draft.o[prop] ?? ""}
                      live={draftStyles[prop]}
                      onChange={setProp}
                    />
                  ))}
                </div>
                <div className="mt-1 grid grid-cols-4 gap-1 bg-green-100 p-1 rounded text-green-800">
                  {(["paddingTop", "paddingRight", "paddingBottom", "paddingLeft"] as const).map((prop, i) => (
                    <Field
                      key={prop}
                      label={["pt", "pr", "pb", "pl"][i]}
                      prop={prop}
                      value={draft.o[prop] ?? ""}
                      live={draftStyles[prop]}
                      onChange={setProp}
                    />
                  ))}
                </div>
              </div>
              <div className="flex items-center gap-2 bg-sky-100 px-2 py-1.5 text-sky-800">
                <Field
                  label="gap"
                  prop="gap"
                  value={draft.o.gap ?? ""}
                  live={draftStyles.gap}
                  onChange={setProp}
                />
                <span className="font-mono text-[9px] text-neutral-500">
                  {Math.round(draft.t.rect.w)}×{Math.round(draft.t.rect.h)}
                </span>
              </div>
            </div>

            <p className="mt-1 font-mono text-[9px] text-neutral-400">
              m {dm} · p {dp}
            </p>

            <div className="mt-2 space-y-1.5 rounded-lg border border-black/10 p-2">
              <p className="text-[8px] font-semibold uppercase tracking-wide text-neutral-400">
                Layout
              </p>
              {(["width", "height"] as const).map((dim) => {
                const ov = draft.o[dim];
                const live = draftStyles[dim];
                const mode =
                  ov === "fit-content"
                    ? "Hug"
                    : ov === "100%"
                      ? "Fill"
                      : ov
                        ? "Fixed"
                        : "";
                return (
                  <div key={dim} className="flex items-end gap-1">
                    <div className="flex min-w-0 flex-1 flex-col">
                      <span className="text-[8px] uppercase text-neutral-400">
                        {dim === "width" ? "W" : "H"}
                      </span>
                      <div className="flex overflow-hidden rounded border border-black/10">
                        {WIDTH_MODES.map((m) => (
                          <button
                            key={m.label}
                            onClick={() =>
                              setProp(
                                dim,
                                m.value === "__fixed"
                                  ? String(Math.round(parseFloat(live) || 0))
                                  : m.value,
                              )
                            }
                            className={`flex-1 px-1 py-0.5 text-[9px] ${
                              mode === m.label
                                ? "bg-neutral-900 text-white"
                                : "bg-white text-neutral-600"
                            }`}
                          >
                            {m.label}
                          </button>
                        ))}
                      </div>
                    </div>
                    {mode === "Fixed" && (
                      <input
                        value={ov}
                        onChange={(e) => setProp(dim, e.target.value)}
                        className="w-14 rounded border border-black/10 bg-white px-1 py-0.5 text-center text-[10px]"
                        placeholder={live}
                      />
                    )}
                  </div>
                );
              })}
              <div className="flex gap-1">
                <div className="flex min-w-0 flex-1 flex-col">
                  <span className="text-[8px] uppercase text-neutral-400">display</span>
                  <select
                    value={draft.o.display ?? draftStyles.display ?? "block"}
                    onChange={(e) => setProp("display", e.target.value)}
                    className="w-full rounded border border-black/10 bg-white px-1 py-0.5 text-[10px]"
                  >
                    {DISPLAY_OPTIONS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              {(draft.o.display ?? draftStyles.display ?? "").includes("flex") && (
                <div className="flex gap-1">
                  <Seg
                    label="dir"
                    value={draft.o.flexDirection ?? draftStyles.flexDirection ?? "row"}
                    options={["row", "column"]}
                    onPick={(v) => setProp("flexDirection", v)}
                  />
                  <Seg
                    label="align"
                    value={(draft.o.alignItems ?? draftStyles.alignItems ?? "stretch").replace(/^flex-/, "").replace(/^normal$/, "stretch")}
                    options={["start", "center", "end", "stretch", "baseline"]}
                    onPick={(v) =>
                      setProp(
                        "alignItems",
                        v === "start" || v === "end" ? `flex-${v}` : v,
                      )
                    }
                  />
                  <Seg
                    label="justify"
                    value={(draft.o.justifyContent ?? draftStyles.justifyContent ?? "start")
                      .replace(/^flex-/, "")
                      .replace(/^space-/, "")
                      .replace(/^normal$/, "start")}
                    options={["start", "center", "end", "between"]}
                    onPick={(v) =>
                      setProp(
                        "justifyContent",
                        v === "between"
                          ? "space-between"
                          : v === "start" || v === "end"
                            ? `flex-${v}`
                            : v,
                      )
                    }
                  />
                </div>
              )}
            </div>

            <textarea
              autoFocus
              value={note}
              onChange={(e) => setNote(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) add();
                if (e.key === "Escape") setDraft(null);
              }}
              placeholder="Note (optional)…"
              className="mt-2 h-12 w-full resize-none rounded-lg border border-black/10 bg-white p-2 text-xs"
            />
            <div className="mt-1.5 flex gap-2">
              <button
                onClick={add}
                className="rounded-lg bg-sky-600 px-3 py-1 text-xs font-medium text-white"
              >
                Add
              </button>
              <button
                onClick={() => setDraft(null)}
                className="rounded-lg px-2 py-1 text-xs text-neutral-500"
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        <ul className="mt-3 flex-1 space-y-2 overflow-y-auto">
          {items.length === 0 && !draft && (
            <li className="text-xs text-neutral-400">
              Click any element to inspect & edit it.
            </li>
          )}
          {items.map((a) => (
            <li
              key={a.id}
              className="rounded-xl border border-black/10 p-2.5 text-xs"
            >
              <p className="truncate text-[10px] text-neutral-400">
                {a.component || a.selector}
              </p>
              {a.note ? <p className="mt-0.5">{a.note}</p> : null}
              {a.overrides && Object.keys(a.overrides).length > 0 && (
                <p className="mt-0.5 font-mono text-[9px] text-sky-600">
                  {Object.entries(a.overrides)
                    .map(([k, v]) => `${k}:${v}`)
                    .join(" ")}
                </p>
              )}
              <div className="mt-1 flex gap-2">
                {a.overrides && Object.keys(a.overrides).length > 0 && (
                  <button
                    onClick={() => revert(a)}
                    className="text-[10px] text-amber-600"
                  >
                    revert
                  </button>
                )}
                <button
                  onClick={() => remove(a)}
                  className="text-[10px] text-red-500"
                >
                  delete
                </button>
              </div>
            </li>
          ))}
        </ul>
      </aside>
    </>
  );
}
