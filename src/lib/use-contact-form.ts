"use client";

import { useCallback, useState, type FormEvent } from "react";
import { designer } from "@/lib/portfolio";

export const inquiries = [
  { id: "role", label: "Full-time role" },
  { id: "product", label: "Product" },
  { id: "systems", label: "Systems" },
  { id: "brand", label: "Brand" },
  { id: "other", label: "Other" },
] as const;

export type InquiryId = (typeof inquiries)[number]["id"];

export type FormState = {
  name: string;
  email: string;
  inquiry: InquiryId;
  message: string;
};

export type FormErrors = Partial<Record<keyof FormState, string>>;

const empty: FormState = {
  name: "",
  email: "",
  inquiry: "product",
  message: "",
};

export const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validate(next: FormState): FormErrors {
  const nextErrors: FormErrors = {};
  if (next.name.trim().length < 2) nextErrors.name = "Please share your name.";
  if (!emailPattern.test(next.email.trim())) {
    nextErrors.email = "A valid email helps me write back.";
  }
  if (next.message.trim().length < 12) {
    nextErrors.message = "A little more context, please.";
  }
  return nextErrors;
}

/**
 * Compose a draft in the visitor's mail app. Opening a mailto link does not
 * confirm delivery; the UI leaves the send action to the mail client.
 */
export function useContactForm(initial?: Partial<FormState>) {
  const [fields, setFields] = useState<FormState>({ ...empty, ...initial });
  const [errors, setErrors] = useState<FormErrors>({});
  const [status, setStatus] = useState<"idle" | "sent">("idle");
  const [draftHref, setDraftHref] = useState(`mailto:${designer.email}`);

  const setField = useCallback(<K extends keyof FormState>(key: K, value: FormState[K]) => {
    setFields((current) => ({ ...current, [key]: value }));
  }, []);

  const onSubmit = useCallback(
    (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      const nextErrors = validate(fields);
      setErrors(nextErrors);
      if (Object.keys(nextErrors).length > 0) {
        const first = Object.keys(nextErrors)[0];
        event.currentTarget.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
        return;
      }

      const lane = inquiries.find((item) => item.id === fields.inquiry)?.label ?? "Other";
      const subject = `Project inquiry · ${lane} · ${fields.name.trim()}`;
      const body = [
        `Name: ${fields.name.trim()}`,
        `Email: ${fields.email.trim()}`,
        `Lane: ${lane}`,
        "",
        fields.message.trim(),
      ].join("\r\n");
      const href = `mailto:${designer.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
      setDraftHref(href);

      const anchor = document.createElement("a");
      anchor.href = href;
      anchor.rel = "noopener";
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();

      setStatus("sent");
    },
    [fields],
  );

  const editDraft = useCallback(() => setStatus("idle"), []);
  return { fields, setField, errors, status, onSubmit, editDraft, draftHref };
}
