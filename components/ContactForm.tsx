"use client";

import { useState } from "react";
import {
  ApiError,
  CONTACT_LIMITS,
  apiBase,
  fieldErrors,
  sendContactMessage,
  type ContactMessage,
} from "@/lib/api";

type Field = "name" | "email" | "topic" | "order" | "message";

/**
 * Sends to the admin's Messages screen (`POST /contact`) when an API is
 * configured, and to the local `/api/contact` route when it is not.
 */
export default function ContactForm() {
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");
  /** Why the last send failed, in words for the shopper. */
  const [failure, setFailure] = useState("Could not send. Please try again.");
  /** The server's own field errors from a 422, keyed by field. */
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = Object.fromEntries(new FormData(form)) as Record<string, string>;
    setStatus("sending");
    setErrors({});
    try {
      if (apiBase()) {
        const body: ContactMessage = {
          name: data.name?.trim() ?? "",
          email: data.email?.trim() ?? "",
          topic: data.topic?.trim() ?? "",
          message: data.message?.trim() ?? "",
        };
        if (data.order?.trim()) body.order = data.order.trim();
        // Sent as typed, even when empty: the API decides what a filled one means.
        if (data.website) body.website = data.website;
        await sendContactMessage(body);
      } else {
        // The local route has no honeypot to judge, so the field stays out of its body.
        const { website: _honeypot, ...fields } = data;
        const res = await fetch("/api/contact", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(fields),
        });
        if (!res.ok) throw new Error();
      }
      form.reset();
      setStatus("sent");
    } catch (error) {
      const fields = fieldErrors(error);
      if (fields) {
        // First message per field; the keys are the field names this form posts.
        setErrors(
          Object.fromEntries(
            Object.entries(fields).map(([k, v]) => [k, v[0]]),
          ) as Partial<Record<Field, string>>,
        );
        setFailure("Please check the highlighted fields.");
      } else if (error instanceof ApiError && error.status === 429) {
        setFailure("Too many messages from this connection. Please wait a few minutes and try again.");
      } else {
        setFailure("Could not send. Please try again.");
      }
      setStatus("error");
    }
  }

  /** The aria wiring and message for one field's server error. */
  const invalid = (f: Field) =>
    errors[f] ? { "aria-invalid": true, "aria-describedby": `contact-${f}-error` } : {};
  const errorFor = (f: Field) =>
    errors[f] && (
      <span id={`contact-${f}-error`} className="cap text-bronze">{errors[f]}</span>
    );

  if (status === "sent") {
    return (
      <div className="flex flex-col items-start gap-4">
        <span className="display text-[44px] leading-[1.05]">Thank you.</span>
        <p className="copy">Your message is on its way. We will reply to the email you gave.</p>
        <button type="button" className="btn-out" onClick={() => setStatus("idle")}>Write another</button>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="relative flex flex-col gap-5">
      <div className="grid gap-5 [grid-template-columns:repeat(auto-fit,minmax(min(100%,220px),1fr))]">
        <label className="flex flex-col gap-2"><span className="cap">Name</span><input name="name" className="field" required maxLength={CONTACT_LIMITS.name} autoComplete="name" {...invalid("name")} />{errorFor("name")}</label>
        <label className="flex flex-col gap-2"><span className="cap">Email</span><input name="email" className="field" type="email" required maxLength={CONTACT_LIMITS.email} autoComplete="email" {...invalid("email")} />{errorFor("email")}</label>
      </div>
      <label className="flex flex-col gap-2"><span className="cap">Subject</span><input name="topic" className="field" required maxLength={CONTACT_LIMITS.topic} placeholder="Sizing, an order, something else" {...invalid("topic")} />{errorFor("topic")}</label>
      <label className="flex flex-col gap-2"><span className="cap">Order number (optional)</span><input name="order" className="field" maxLength={CONTACT_LIMITS.order} {...invalid("order")} />{errorFor("order")}</label>
      <label className="flex flex-col gap-2"><span className="cap">Message</span><textarea name="message" className="field min-h-[150px] resize-y leading-[1.6]" required minLength={CONTACT_LIMITS.messageMin} maxLength={CONTACT_LIMITS.messageMax} {...invalid("message")} />{errorFor("message")}</label>

      {/*
        The honeypot. People never see or reach it; a bot filling every field
        fills this too, and the API then accepts the message and discards it.
        Hidden with CSS rather than type="hidden", which a bot would skip.
      */}
      <div aria-hidden className="absolute -left-[10000px] top-auto h-px w-px overflow-hidden">
        <label>
          Website
          <input name="website" type="text" tabIndex={-1} autoComplete="off" defaultValue="" />
        </label>
      </div>

      <div className="flex flex-wrap items-center gap-5">
        <button type="submit" className="btn-ink" disabled={status === "sending"}>
          {status === "sending" ? "Sending…" : "Send message"}
        </button>
        {status === "error" && <span role="alert" className="cap text-bronze">{failure}</span>}
      </div>
    </form>
  );
}
