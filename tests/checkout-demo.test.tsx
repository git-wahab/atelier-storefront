import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import CheckoutView from "@/components/checkout/CheckoutView";
import { CartProvider, type CartItem } from "@/lib/cart";
import { notes } from "@/lib/config";
import { products } from "@/lib/products";

// No NEXT_PUBLIC_API_URL in the test environment, so `apiBase()` is null and
// this exercises the demo checkout: the form and its shape, and an order that
// charges nothing and writes nothing. The API-backed paths are in
// tests/checkout.test.tsx.

const [crane] = products;

function setup(items: CartItem[] = [{ slug: crane.slug, size: "M", qty: 1 }]) {
  window.localStorage.setItem("luxCart", JSON.stringify(items));
  const user = userEvent.setup();
  const view = render(
    <CartProvider>
      <CheckoutView />
    </CartProvider>,
  );
  return { user, ...view };
}

beforeEach(() => {
  window.localStorage.clear();
  vi.stubGlobal("scrollTo", vi.fn());
});

describe("checkout form", () => {
  it("asks for contact and delivery details", () => {
    setup();
    for (const label of [
      "Email",
      "First name",
      "Last name",
      "Address",
      "City",
      "Postcode",
      "Country",
    ]) {
      expect(screen.getByLabelText(label), label).toBeRequired();
    }
  });

  it("offers autofill hints on every delivery field", () => {
    setup();
    const expected: Record<string, string> = {
      Email: "email",
      "First name": "given-name",
      "Last name": "family-name",
      // Two address lines now, so the pair is address-line1/2 rather than the
      // single `street-address` a one-line field would use.
      Address: "address-line1",
      "Address line 2": "address-line2",
      City: "address-level2",
      Postcode: "postal-code",
      Country: "country-name",
    };
    for (const [label, value] of Object.entries(expected)) {
      expect(screen.getByLabelText(label), label).toHaveAttribute("autocomplete", value);
    }
  });

  // The numbered 01/02/03 steps are gone: this checkout names its parts the
  // way Shopify's does, and says where the shopper is in a trail instead.
  it("names each part of the checkout", () => {
    setup();
    for (const title of ["Contact", "Delivery", "Shipping method", "Payment"]) {
      expect(screen.getByRole("heading", { name: title }), title).toBeInTheDocument();
    }
  });

  it("says where the shopper is, and offers the way back", () => {
    setup();
    const trail = within(screen.getByRole("navigation", { name: "Checkout" }));
    expect(trail.getByRole("link", { name: "Cart" })).toHaveAttribute("href", "/cart");
    expect(trail.getByText("Information")).toHaveAttribute("aria-current", "step");
    expect(screen.getByRole("link", { name: /Return to cart/ })).toHaveAttribute("href", "/cart");
  });

  it("keeps the label reachable once it has risen into the field", () => {
    setup();
    // The label rises on :placeholder-shown, which needs a placeholder of one
    // space. It must not become the field's accessible name.
    const email = screen.getByLabelText("Email");
    expect(email).toHaveAttribute("placeholder", " ");
    expect(email).toHaveAccessibleName("Email");
  });

  // There is no online payment in this API by design: an order is created
  // `awaiting_payment` and its `paymentInstructions` say how to pay. A "connect
  // your provider here" placeholder would describe a checkout that is not the
  // one being built.
  it("says plainly that nothing is charged at this step", () => {
    setup();
    expect(screen.getByText("Cash on delivery")).toBeInTheDocument();
    expect(screen.getByText(/Nothing is charged online/)).toBeInTheDocument();
    expect(screen.queryByText(/bank transfer/i)).toBeNull();
  });

  it("offers the optional fields the API accepts", () => {
    setup();
    for (const label of ["Phone", "Address line 2", "Order notes"]) {
      expect(screen.getByLabelText(label), label).not.toBeRequired();
    }
  });

  it("shows the delivery methods note", () => {
    setup();
    expect(screen.getByText(notes.deliveryMethods)).toBeInTheDocument();
  });

  it("offers a discount code field, which the server judges", () => {
    setup();
    expect(screen.getByLabelText("Discount code")).toBeInTheDocument();
    // Nothing typed yet, so there is nothing to send.
    expect(screen.getByRole("button", { name: "Apply" })).toBeDisabled();
  });
});

describe("the order summary", () => {
  it("shows what is being bought, with the quantity on the thumbnail", () => {
    setup([{ slug: crane.slug, size: "L", qty: 3 }]);
    const summary = within(screen.getByRole("region", { name: "Order summary" }));
    expect(summary.getByText(crane.name)).toBeInTheDocument();
    expect(summary.getByText("3")).toBeInTheDocument();
  });

  it("can be opened and closed on a small screen", async () => {
    const { user } = setup();
    const toggle = screen.getByRole("button", { name: /Show order summary/ });
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    await user.click(toggle);
    expect(screen.getByRole("button", { name: /Hide order summary/ })).toHaveAttribute(
      "aria-expanded",
      "true",
    );
  });
});

describe("placing the order", () => {
  async function placeOrder(user: ReturnType<typeof userEvent.setup>) {
    await user.type(screen.getByLabelText("Email"), "ada@example.com");
    await user.type(screen.getByLabelText("First name"), "Ada");
    await user.type(screen.getByLabelText("Last name"), "Lovelace");
    await user.type(screen.getByLabelText("Address"), "1 Analytical Way");
    await user.type(screen.getByLabelText("City"), "London");
    await user.type(screen.getByLabelText("Postcode"), "W1 1AA");
    await user.type(screen.getByLabelText("Country"), "UK");
    await user.click(screen.getByRole("button", { name: "Place order" }));
  }

  it("confirms the order", async () => {
    const { user } = setup();
    await placeOrder(user);
    expect(screen.getByText("Order received")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Thank you." })).toBeInTheDocument();
  });

  it("says plainly that nothing was charged", async () => {
    const { user } = setup();
    await placeOrder(user);
    expect(screen.getByText(/nothing was charged/)).toBeInTheDocument();
  });

  it("empties the saved cart", async () => {
    const { user } = setup();
    await placeOrder(user);
    expect(JSON.parse(window.localStorage.getItem("luxCart")!)).toEqual([]);
  });

  it("scrolls back to the top", async () => {
    const { user } = setup();
    await placeOrder(user);
    expect(window.scrollTo).toHaveBeenCalledWith({ top: 0, behavior: "smooth" });
  });

  it("offers a way back to the collection", async () => {
    const { user } = setup();
    await placeOrder(user);
    expect(screen.getByRole("link", { name: "Keep browsing" })).toHaveAttribute(
      "href",
      "/#collection",
    );
  });

  it("shows the confirmation rather than the empty-cart message", async () => {
    const { user } = setup();
    await placeOrder(user);
    expect(screen.queryByRole("heading", { name: "Your cart is empty." })).not.toBeInTheDocument();
  });
});

describe("with nothing in the cart", () => {
  it("says so rather than showing an order form", () => {
    setup([]);
    expect(screen.getByRole("heading", { name: "Your cart is empty." })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Place order" })).not.toBeInTheDocument();
  });
});
