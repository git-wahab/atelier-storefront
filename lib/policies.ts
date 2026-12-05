/**
 * The shop's privacy policy and terms, as static copy.
 *
 * Kept here rather than in the admin: these change rarely, and a change to
 * them is a decision to review, not a field to edit. `components/PolicyDialog`
 * shows them. The brand name and contact email are filled in when shown, so a
 * change in `lib/config.ts` or the admin's Settings screen reaches them too.
 *
 * This is general template wording for a small clothing shop. Have it read
 * against the law where the shop trades before launch.
 */

export type PolicyKind = "privacy" | "terms";

export type PolicySection = { heading: string; body: string[] };

export type Policy = {
  /** The dialog's accessible name. */
  title: string;
  cap: string;
  lead: string;
  tail: string;
  updated: string;
  intro: string;
  sections: PolicySection[];
};

export type PolicyContext = {
  brand: string;
  /** The shop's contact email; empty when the admin has none set. */
  email: string;
};

/** Updated by hand whenever the wording below changes. */
export const POLICIES_UPDATED = "5 December 2026";

function contactLine(email: string): string {
  return email
    ? `Write to us at ${email}, or through the contact form on our Help page.`
    : "Write to us through the contact form on our Help page.";
}

function privacy({ brand, email }: PolicyContext): Policy {
  return {
    title: "Privacy policy",
    cap: "Privacy",
    lead: "Privacy",
    tail: "policy.",
    updated: POLICIES_UPDATED,
    intro: `This policy explains what ${brand} collects when you visit the shop, place an order or write to us, and what we do with it.`,
    sections: [
      {
        heading: "What we collect",
        body: [
          "When you order: your name, email address, delivery address, phone number, the pieces and sizes you chose, any discount code and any note you add.",
          "When you write to us: your name, email address and your message. When you join the letter: your email address.",
        ],
      },
      {
        heading: "How we use it",
        body: [
          "To make, pack and deliver your order, to tell you about it, and to answer your messages. We send the letter only to people who asked for it.",
          "We do not sell your details, and we do not share them for anyone else's marketing.",
        ],
      },
      {
        heading: "Who sees it",
        body: [
          "Only the people who help us fulfil your order: the courier who delivers it and the provider who handles your payment. We share details with others only where the law requires it.",
        ],
      },
      {
        heading: "Your cart",
        body: [
          "What you put in your cart is kept in your own browser, not on our servers, until you place the order.",
        ],
      },
      {
        heading: "How long we keep it",
        body: [
          "Order records are kept for as long as we need them for accounting and the law. Your letter address is kept until you ask to be taken off the list.",
        ],
      },
      {
        heading: "Your choices",
        body: [
          "You can ask for a copy of what we hold about you, ask us to correct it, or ask us to delete it where we are not required to keep it.",
          contactLine(email),
        ],
      },
    ],
  };
}

function terms({ brand, email }: PolicyContext): Policy {
  return {
    title: "Terms and conditions",
    cap: "Terms",
    lead: "Terms and",
    tail: "conditions.",
    updated: POLICIES_UPDATED,
    intro: `These terms apply when you use the ${brand} shop or place an order with us. Placing an order means you accept them.`,
    sections: [
      {
        heading: "The pieces",
        body: [
          "Each hoodie is embroidered individually, so the stitching on yours may differ slightly from the photographs. Colours can also look different from one screen to another.",
        ],
      },
      {
        heading: "Prices and payment",
        body: [
          "Prices are shown in the shop's currency. The total confirmed at checkout, with delivery and tax, is the amount you pay.",
          "If a price was shown wrongly, we will tell you before your order is sent and you can choose to cancel it.",
        ],
      },
      {
        heading: "Your order",
        body: [
          "Your order is accepted once we confirm it. We may cancel an order if a piece is no longer available or a price was wrong; any payment you made is refunded in full.",
        ],
      },
      {
        heading: "Delivery",
        body: [
          "Delivery times are estimates and are not guaranteed. The delivery details on each product page say what to expect.",
        ],
      },
      {
        heading: "Returns",
        body: [
          "The returns note on each product page sets out when and how a piece can be returned. Write to us before sending anything back.",
        ],
      },
      {
        heading: "Designs and photographs",
        body: [
          `The embroidery designs, artwork and photographs on this site belong to ${brand}. Please do not copy or reuse them without our permission.`,
        ],
      },
      {
        heading: "Our responsibility",
        body: [
          "Where the law allows, our responsibility for an order is limited to the amount you paid for it. Nothing here limits any right the law gives you as a customer.",
        ],
      },
      {
        heading: "Changes and contact",
        body: [
          "We may update these terms. The date at the top says when they last changed, and an order is governed by the terms in place when it was placed.",
          contactLine(email),
        ],
      },
    ],
  };
}

export function getPolicy(kind: PolicyKind, context: PolicyContext): Policy {
  return kind === "privacy" ? privacy(context) : terms(context);
}
