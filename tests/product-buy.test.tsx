import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import ProductBuy from "@/components/ProductBuy";
import { MAX_CART_LINES, MAX_LINE_QTY } from "@/lib/api";
import { CartProvider } from "@/lib/cart";
import { money, notes, priceOf, sizes } from "@/lib/config";
import { products } from "@/lib/products";

const product = products[0];

function setup(p = product) {
  const user = userEvent.setup();
  const view = render(
    <CartProvider>
      <ProductBuy product={p} />
    </CartProvider>,
  );
  const live = () => view.container.querySelector('[aria-live="polite"]')!;
  const sizeButton = (s: string) => screen.getByRole("button", { name: s });
  const addButton = () => screen.getByRole("button", { name: "Add to cart" });
  return { user, live, sizeButton, addButton, ...view };
}

function savedCart() {
  return JSON.parse(window.localStorage.getItem("luxCart") ?? "[]");
}

beforeEach(() => window.localStorage.clear());

describe("product information", () => {
  it("shows the design number and fleece colour", () => {
    setup();
    expect(
      screen.getByText(`Design ${product.number} · ${product.fleece} fleece`),
    ).toBeInTheDocument();
  });

  it("renders the name as a level-one heading", () => {
    setup();
    const heading = screen.getByRole("heading", { level: 1 });
    expect(heading).toHaveTextContent(product.name);
  });

  it("sets the tail of the name apart for the italic accent", () => {
    const { container } = setup();
    // `nameTail` is nullable in the API; this fixture has one, and the italic
    // accent only exists when it does.
    expect(product.nameTail).not.toBeNull();
    expect(container.querySelector("h1 em")).toHaveTextContent(product.nameTail ?? "");
  });

  it("shows the formatted price", () => {
    setup();
    expect(screen.getByText(money(priceOf(product.slug)))).toBeInTheDocument();
  });

  it("shows the thread colours and a dot in the thread colour", () => {
    const { container } = setup();
    expect(screen.getByText(product.threads)).toBeInTheDocument();
    const dot = container.querySelector("i");
    expect(dot).toHaveStyle({ background: product.dot });
  });

  it("shows the short description right under the price", () => {
    setup();
    const short = screen.getByText(product.short);
    const priceRow = screen.getByText(money(priceOf(product.slug))).closest("div")!.parentElement!;
    expect(priceRow.nextElementSibling).toBe(short);
  });

  it("shows the full description inside the open Details panel", () => {
    setup();
    const panel = screen.getByRole("region", { name: /Details/ });
    expect(within(panel).getByText(product.description)).toBeInTheDocument();
  });

  it("shows the shipping and returns note", () => {
    setup();
    expect(screen.getByText(`${notes.shipping} · ${notes.returns}`)).toBeInTheDocument();
  });

  it("renders the second product's own details too", () => {
    setup(products[1]);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(products[1].name);
    expect(screen.getByText(products[1].threads)).toBeInTheDocument();
  });
});

describe("size picker", () => {
  it("offers every configured size", () => {
    setup();
    for (const s of sizes) expect(screen.getByRole("button", { name: s })).toBeInTheDocument();
  });

  it("starts with no size selected", () => {
    setup();
    for (const s of sizes) expect(screen.getByRole("button", { name: s })).toHaveAttribute("aria-pressed", "false");
  });

  it("marks the chosen size as pressed", async () => {
    const { user, sizeButton } = setup();
    await user.click(sizeButton("M"));
    expect(sizeButton("M")).toHaveAttribute("aria-pressed", "true");
  });

  it("keeps only one size pressed at a time", async () => {
    const { user, sizeButton } = setup();
    await user.click(sizeButton("M"));
    await user.click(sizeButton("L"));
    expect(sizeButton("L")).toHaveAttribute("aria-pressed", "true");
    expect(sizeButton("M")).toHaveAttribute("aria-pressed", "false");
  });

  it("labels the group so the control is announced", () => {
    setup();
    expect(screen.getByText("Size")).toBeInTheDocument();
  });
});

describe("add to cart", () => {
  it("refuses to add without a size and says why", async () => {
    const { user, addButton, live } = setup();
    await user.click(addButton());
    expect(live()).toHaveTextContent("Choose a size first");
    expect(savedCart()).toEqual([]);
  });

  it("clears the warning once a size is chosen", async () => {
    const { user, addButton, sizeButton, live } = setup();
    await user.click(addButton());
    expect(live()).toHaveTextContent("Choose a size first");
    await user.click(sizeButton("M"));
    expect(live()).not.toHaveTextContent("Choose a size first");
  });

  it("adds the chosen size to the cart", async () => {
    const { user, addButton, sizeButton } = setup();
    await user.click(sizeButton("L"));
    await user.click(addButton());
    expect(savedCart()).toEqual([{ slug: product.slug, size: "L", qty: 1 }]);
  });

  it("confirms the addition with the running cart count", async () => {
    const { user, addButton, sizeButton, live } = setup();
    await user.click(sizeButton("L"));
    await user.click(addButton());
    expect(live()).toHaveTextContent("Added");
    expect(live()).toHaveTextContent("1 in cart");
  });

  it("updates the count when the same size is added again", async () => {
    const { user, addButton, sizeButton, live } = setup();
    await user.click(sizeButton("L"));
    await user.click(addButton());
    await user.click(addButton());
    expect(live()).toHaveTextContent("2 in cart");
    expect(savedCart()).toEqual([{ slug: product.slug, size: "L", qty: 2 }]);
  });

  it("adds a second line when the size changes", async () => {
    const { user, addButton, sizeButton } = setup();
    await user.click(sizeButton("S"));
    await user.click(addButton());
    await user.click(sizeButton("L"));
    await user.click(addButton());
    expect(savedCart()).toEqual([
      { slug: product.slug, size: "S", qty: 1 },
      { slug: product.slug, size: "L", qty: 1 },
    ]);
  });

  it("offers a link to the cart after adding", async () => {
    const { user, addButton, sizeButton } = setup();
    await user.click(sizeButton("M"));
    await user.click(addButton());
    expect(screen.getByRole("link", { name: "View cart" })).toHaveAttribute("href", "/cart");
  });

  it("shows no confirmation before anything is added", () => {
    const { live } = setup();
    expect(live()).toBeEmptyDOMElement();
  });

  it("never shows the warning and the confirmation together", async () => {
    const { user, addButton, sizeButton, live } = setup();
    await user.click(addButton());
    await user.click(sizeButton("M"));
    await user.click(addButton());
    expect(live()).toHaveTextContent("Added");
    expect(live()).not.toHaveTextContent("Choose a size first");
  });
});

describe("details accordion", () => {
  const titles = ["Details", "Size and fit", "Delivery and returns"];

  it("renders a toggle for each section", () => {
    setup();
    for (const t of titles) expect(screen.getByRole("button", { name: new RegExp(t) })).toBeInTheDocument();
  });

  it("opens the first section by default", () => {
    setup();
    expect(screen.getByRole("button", { name: /Details/ })).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("button", { name: /Size and fit/ })).toHaveAttribute("aria-expanded", "false");
  });

  it("closes the open section when it is clicked again", async () => {
    const { user } = setup();
    await user.click(screen.getByRole("button", { name: /Details/ }));
    expect(screen.getByRole("button", { name: /Details/ })).toHaveAttribute("aria-expanded", "false");
  });

  it("keeps only one section open at a time", async () => {
    const { user } = setup();
    await user.click(screen.getByRole("button", { name: /Size and fit/ }));
    expect(screen.getByRole("button", { name: /Size and fit/ })).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("button", { name: /Details/ })).toHaveAttribute("aria-expanded", "false");
  });

  it("shows the open section's body and hides the others", async () => {
    const { user } = setup();
    expect(screen.getByText(product.description)).toBeInTheDocument();
    expect(screen.queryByText(notes.sizeGuide)).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /Size and fit/ }));
    expect(screen.getByText(notes.sizeGuide)).toBeInTheDocument();
  });

  it("shows the delivery note in its own section", async () => {
    const { user } = setup();
    await user.click(screen.getByRole("button", { name: /Delivery and returns/ }));
    expect(screen.getByText(notes.delivery)).toBeInTheDocument();
  });

  it("falls back to naming the product and fleece when there is no description", () => {
    setup({ ...product, description: "" });
    const body = screen.getByText(new RegExp(`${product.name} in ${product.fleece.toLowerCase()} fleece`));
    expect(body).toBeInTheDocument();
  });

  it("swaps the + and – affordance as a section opens and closes", async () => {
    const { user } = setup();
    const details = screen.getByRole("button", { name: /Details/ });
    expect(details).toHaveTextContent("–");
    await user.click(details);
    expect(screen.getByRole("button", { name: /Details/ })).toHaveTextContent("+");
  });
});

// The API takes 1-20 lines with a quantity of 1-10. When the cart refuses a
// line for either reason, the live region has to say which — otherwise the
// button looks broken.
describe("the cart's limits", () => {
  function seedCart(items: { slug: string; size: string; qty: number }[]) {
    window.localStorage.setItem("luxCart", JSON.stringify(items));
  }

  it("says when a size is already at the most one order can carry", async () => {
    seedCart([{ slug: product.slug, size: "M", qty: MAX_LINE_QTY }]);
    const { user, sizeButton, addButton, live } = setup();
    await user.click(sizeButton("M"));
    await user.click(addButton());
    expect(live()).toHaveTextContent(`${MAX_LINE_QTY} is the most of one size`);
  });

  it("does not claim the line was added when it was refused", async () => {
    seedCart([{ slug: product.slug, size: "M", qty: MAX_LINE_QTY }]);
    const { user, sizeButton, addButton, live } = setup();
    await user.click(sizeButton("M"));
    await user.click(addButton());
    expect(live()).not.toHaveTextContent("Added");
    expect(savedCart()).toEqual([{ slug: product.slug, size: "M", qty: MAX_LINE_QTY }]);
  });

  it("says when the cart holds as many lines as an order can", async () => {
    seedCart(
      Array.from({ length: MAX_CART_LINES }, (_, n) => ({
        slug: `design-${n}`,
        size: "M",
        qty: 1,
      })),
    );
    const { user, sizeButton, addButton, live } = setup();
    await user.click(sizeButton("L"));
    await user.click(addButton());
    expect(live()).toHaveTextContent("Your cart is full");
    expect(savedCart()).toHaveLength(MAX_CART_LINES);
  });

  it("clears the refusal once a line goes through", async () => {
    seedCart([{ slug: product.slug, size: "M", qty: MAX_LINE_QTY }]);
    const { user, sizeButton, addButton, live } = setup();
    await user.click(sizeButton("M"));
    await user.click(addButton());
    expect(live()).toHaveTextContent("is the most of one size");
    await user.click(sizeButton("S"));
    await user.click(addButton());
    expect(live()).not.toHaveTextContent("is the most of one size");
    expect(live()).toHaveTextContent("Added");
  });
});

describe("size guide", () => {
  const guide = () => screen.getByRole("button", { name: "Size guide" });
  const panel = () => screen.getByRole("region", { name: /Size and fit/ });

  it("opens the size and fit section", async () => {
    const { user } = setup();
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
    await user.click(guide());
    expect(screen.getByRole("table")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Size and fit/ })).toHaveAttribute("aria-expanded", "true");
  });

  it("moves focus into the section, so the press is not silent off screen", async () => {
    const { user } = setup();
    await user.click(guide());
    expect(panel()).toHaveFocus();
    expect(panel()).toContainElement(screen.getByRole("table"));
  });

  it("leaves the section open when pressed again, rather than closing it", async () => {
    const { user } = setup();
    await user.click(guide());
    await user.click(guide());
    expect(screen.getByRole("table")).toBeInTheDocument();
  });

  it("charts every size the picker offers", async () => {
    const { user } = setup();
    await user.click(guide());
    for (const s of sizes) {
      expect(screen.getByRole("columnheader", { name: s })).toBeInTheDocument();
    }
  });

  it("keeps the fit note above the chart", async () => {
    const { user } = setup();
    await user.click(guide());
    expect(screen.getByText(notes.sizeGuide)).toBeInTheDocument();
  });
});
