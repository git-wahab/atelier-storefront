"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Heading from "@/components/Heading";
import { brandName } from "@/lib/config";
import { getPolicy, type PolicyKind } from "@/lib/policies";
import { useShopCopy } from "@/lib/shop-copy-context";

/**
 * A text button that opens the privacy policy or the terms in a modal dialog.
 *
 * The button takes its look from where it sits (`className`): the footer's
 * copyright bar and the checkout's policy list style it differently.
 */
export default function PolicyLink({
  policy,
  className = "",
  children,
}: {
  policy: PolicyKind;
  className?: string;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  return (
    <>
      <button
        ref={trigger}
        type="button"
        aria-haspopup="dialog"
        className={className}
        onClick={() => setOpen(true)}
      >
        {children}
      </button>
      {open && (
        <PolicyDialog
          policy={policy}
          onClose={() => {
            setOpen(false);
            trigger.current?.focus();
          }}
        />
      )}
    </>
  );
}

/**
 * The policy itself, in the browser's own modal `<dialog>`: Escape closes it,
 * focus stays inside it, and the page behind is inert.
 *
 * Rendered into `<body>` through a portal. Left where the button is, it would
 * inherit the footer's dark band (a bone focus ring on a paper panel) or the
 * checkout's skin; from the body it reads the same wherever it was opened.
 */
function PolicyDialog({ policy, onClose }: { policy: PolicyKind; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const { contact } = useShopCopy();
  const doc = getPolicy(policy, { brand: brandName, email: contact.email });

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    // `showModal` is missing where the platform has no dialog support (jsdom
    // among them); the open attribute still shows it, without the backdrop.
    if (typeof dialog.showModal === "function") {
      if (!dialog.open) dialog.showModal();
    } else {
      dialog.setAttribute("open", "");
    }
    // The page behind must not scroll under the dialog.
    const root = document.documentElement;
    const previous = root.style.overflow;
    root.style.overflow = "hidden";
    return () => {
      root.style.overflow = previous;
    };
  }, []);

  /** Closes through the dialog where it can, so its own `close` event reports it once. */
  const close = () => {
    const dialog = ref.current;
    if (dialog && typeof dialog.close === "function" && dialog.open) dialog.close();
    else onClose();
  };

  return createPortal(
    <dialog
      ref={ref}
      aria-label={doc.title}
      onClose={onClose}
      // A click on the dialog element itself, not its panel, is a click on the backdrop.
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
      className="m-auto max-h-[min(85vh,900px)] w-[min(720px,calc(100vw-32px))] overflow-y-auto border border-line bg-paper p-0 font-sans text-ink backdrop:bg-ink/60"
    >
      <div className="flex flex-col gap-8 p-[clamp(24px,4vw,48px)]">
        <div className="flex items-start justify-between gap-6">
          <Heading cap={doc.cap} lead={doc.lead} tail={doc.tail} size="side" />
          <button type="button" className="tlink flex-none" onClick={close} autoFocus>
            Close
          </button>
        </div>
        <div className="flex flex-col gap-3">
          <span className="cap">Last updated {doc.updated}</span>
          <p className="copy">{doc.intro}</p>
        </div>
        {doc.sections.map((s) => (
          <section key={s.heading} className="flex flex-col gap-3 border-t border-line pt-6">
            <h3 className="display text-[28px] leading-[1.1]">{s.heading}</h3>
            {s.body.map((p) => (
              <p key={p} className="copy text-[15px]">{p}</p>
            ))}
          </section>
        ))}
      </div>
    </dialog>,
    document.body,
  );
}
