import { ApiError, ApiUnreachable } from "./api";
import type { CartItem } from "./cart";
import type { CreateOrderRequest } from "./api-types";

/**
 * Reading the checkout form, checking it, and turning a failure into something
 * a shopper can read.
 *
 * This is the checkout's logic with no markup in it, so the page that renders
 * the form can be rewritten without the rules moving.
 */

/** The form fields that map to a field of the order; anything else is a line error. */
export const FORM_FIELDS = new Set([
  "email",
  "firstName",
  "lastName",
  "address1",
  "address2",
  "city",
  "postcode",
  "country",
  "phone",
  "customerNote",
]);

export function text(form: FormData, name: string): string {
  return String(form.get(name) ?? "").trim();
}

/**
 * Builds the request from the form.
 *
 * The cart sends what it displays — a slug and a size, never a variant id — so
 * a cart saved before a variant was rebuilt still checks out. No amounts are
 * sent either: the server prices the order.
 */
export function buildOrder(
  form: FormData,
  items: CartItem[],
  discountCode: string | null,
): CreateOrderRequest {
  const address2 = text(form, "address2");
  const phone = text(form, "phone");
  const customerNote = text(form, "customerNote");

  return {
    items: items.map(({ slug, size, qty }) => ({ slug, size, qty })),
    email: text(form, "email").toLowerCase(),
    firstName: text(form, "firstName"),
    lastName: text(form, "lastName"),
    address1: text(form, "address1"),
    city: text(form, "city"),
    postcode: text(form, "postcode"),
    country: text(form, "country"),
    ...(address2 ? { address2 } : {}),
    ...(phone ? { phone } : {}),
    ...(customerNote ? { customerNote } : {}),
    ...(discountCode ? { discountCode } : {}),
  };
}

/**
 * Catches an empty or obviously wrong form before it costs a request: orders
 * are limited to five a minute, so a round trip to be told the email is blank
 * is one the shopper cannot spare.
 */
export function validate(order: CreateOrderRequest): Record<string, string[]> | null {
  const errors: Record<string, string[]> = {};
  const required: [string, string, string][] = [
    ["email", order.email, "Email"],
    ["firstName", order.firstName, "First name"],
    ["lastName", order.lastName, "Last name"],
    ["address1", order.address1, "Address"],
    ["city", order.city, "City"],
    ["postcode", order.postcode, "Postcode"],
    ["country", order.country, "Country"],
  ];

  for (const [name, value, label] of required) {
    if (!value) errors[name] = [`${label} is required.`];
  }
  // The server checks the domain really takes mail; this only catches a typo
  // early, so it stays deliberately loose.
  if (order.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(order.email)) {
    errors.email = ["That does not look like an email address."];
  }

  return Object.keys(errors).length > 0 ? errors : null;
}

export function describeFailure(error: unknown): string {
  if (error instanceof ApiUnreachable) {
    return "We could not reach the shop to place your order. Nothing was charged — please try again.";
  }
  if (error instanceof ApiError && error.status === 429) {
    return "That is a few too many attempts in a row. Please wait a minute and try again.";
  }
  return "Something went wrong placing your order. Nothing was charged — please try again.";
}
