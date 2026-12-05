"use client";

import { useId } from "react";

/**
 * Shopify's field: the label sits inside the box and rises once there is a
 * value in it.
 *
 * The rise is CSS only (`app/globals.css`, the checkout skin) and needs
 * `placeholder=" "`, which is what makes `:placeholder-shown` mean "empty".
 *
 * The message sits outside the `<label>` on purpose: inside, it would become
 * part of the field's accessible name. It is tied on with `aria-describedby`
 * instead, so it is announced after the label rather than as part of it.
 */
export default function FloatingField({
  label,
  name,
  errors,
  type = "text",
  autoComplete,
  maxLength,
  required = false,
  area = false,
}: {
  label: string;
  name: string;
  errors?: string[];
  type?: string;
  autoComplete?: string;
  maxLength?: number;
  required?: boolean;
  area?: boolean;
}) {
  const id = useId();
  const errorId = `${id}-error`;
  const invalid = !!errors?.length;

  const shared = {
    id,
    name,
    required,
    maxLength,
    autoComplete,
    placeholder: " ",
    "aria-invalid": invalid || undefined,
    "aria-describedby": invalid ? errorId : undefined,
  } as const;

  return (
    <div className="sc-field">
      {area ? (
        <textarea {...shared} className="sc-input sc-area" rows={3} />
      ) : (
        <input {...shared} type={type} className="sc-input" />
      )}
      <label htmlFor={id} className="sc-label">
        {label}
      </label>
      {invalid && (
        <p id={errorId} className="sc-error">
          <svg width="13" height="13" viewBox="0 0 16 16" aria-hidden="true" focusable="false">
            <circle cx="8" cy="8" r="8" fill="currentColor" />
            <path d="M8 4v5M8 11.2v.8" stroke="#fff" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
          {errors!.join(" ")}
        </p>
      )}
    </div>
  );
}
