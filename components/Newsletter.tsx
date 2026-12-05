"use client";

import { useState } from "react";
import { ApiError, NEWSLETTER_LIMITS, apiBase, fieldErrors, subscribeNewsletter } from "@/lib/api";

/**
 * Newsletter sign-up, sent to the admin's newsletter list (`POST /newsletter`)
 * when an API is configured. Without one the form only thanks the visitor,
 * which is how it behaves during design work and in the tests.
 *
 * `source` tells the admin where on the site the sign-up came from.
 */
export default function Newsletter({ source = "homepage" }: { source?: string }) {
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [failure, setFailure] = useState("");

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!apiBase()) {
      setStatus("sent");
      return;
    }
    const form = e.currentTarget;
    const data = Object.fromEntries(new FormData(form)) as Record<string, string>;
    setStatus("sending");
    try {
      const body: { email: string; source: string; website?: string } = {
        email: (data.email ?? "").trim(),
        source: source.slice(0, NEWSLETTER_LIMITS.source),
      };
      // The honeypot, sent only when something filled it: the API then accepts and discards.
      if (data.website) body.website = data.website;
      await subscribeNewsletter(body);
      form.reset();
      setStatus("sent");
    } catch (error) {
      const email = fieldErrors(error)?.email?.[0];
      if (email) setFailure(email);
      else if (error instanceof ApiError && error.status === 429)
        setFailure("Too many sign-ups from this connection. Please wait a few minutes and try again.");
      else setFailure("Could not sign you up. Please try again.");
      setStatus("error");
    }
  }

  if (status === "sent") {
    // One message whether or not the address was already on the list: the
    // API deliberately does not say, and neither does this.
    return (
      <div className="flex flex-col items-start gap-3.5">
        <span className="display text-[34px] leading-[1.1] text-bone">Thank you.</span>
        <p className="m-0 text-[15px] leading-[1.7] text-dark-soft">You are on the list.</p>
        <button type="button" className="btn-bone" onClick={() => setStatus("idle")}>Add another email</button>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="relative flex flex-col gap-3">
      <div className="flex flex-wrap gap-3">
        <label htmlFor="nl-email" className="sr-only">Email</label>
        <input
          id="nl-email"
          name="email"
          className="field-dark flex-[1_1_220px]"
          type="email"
          required
          maxLength={NEWSLETTER_LIMITS.email}
          placeholder="Your email"
          autoComplete="email"
          aria-invalid={status === "error" || undefined}
          aria-describedby={status === "error" ? "nl-error" : undefined}
        />
        <button type="submit" className="btn-bone" disabled={status === "sending"}>
          {status === "sending" ? "Subscribing…" : "Subscribe"}
        </button>
      </div>

      {/* The honeypot, as on the contact form: out of sight and out of the tab order. */}
      <div aria-hidden className="absolute -left-[10000px] top-auto h-px w-px overflow-hidden">
        <label>
          Website
          <input name="website" type="text" tabIndex={-1} autoComplete="off" defaultValue="" />
        </label>
      </div>

      {status === "error" && (
        <span id="nl-error" role="alert" className="cap text-dark-accent">{failure}</span>
      )}
    </form>
  );
}
