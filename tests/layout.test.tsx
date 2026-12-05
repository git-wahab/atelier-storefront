import { describe, expect, it } from "vitest";
import ShopLayout from "@/app/(shop)/layout";
import RootLayout, { metadata } from "@/app/layout";

/** The element tree as JSON, with component functions reduced to their names. */
function shape(tree: React.ReactElement): string {
  return JSON.stringify(tree, (_k, v) =>
    typeof v === "function" ? (v.name || "anonymous") : v,
  );
}

describe("root metadata", () => {
  it("sets a default title and description for every page", () => {
    expect(metadata.title).toBe("Embroidered Hoodies");
    expect(String(metadata.description)).toMatch(/shoulder to cuff/);
  });
});

describe("root layout", () => {
  // Rendering <html>/<body> into jsdom's existing document is not meaningful,
  // so the returned element tree is inspected directly.
  const tree = RootLayout({ children: <p>page content</p> }) as React.ReactElement<{
    lang: string;
    children: React.ReactNode;
  }>;

  it("declares the document language for screen readers", () => {
    expect(tree.type).toBe("html");
    expect(tree.props.lang).toBe("en");
  });

  it("wraps every page in the cart provider, checkout included", () => {
    expect(shape(tree)).toContain("CartProvider");
  });

  // The chrome moved into (shop) so that /checkout can render without it: a
  // layout cannot remove what its parent rendered. These assert the removal.
  it("renders no shop header or footer of its own", () => {
    const json = shape(tree);
    expect(json).not.toContain("SiteHeader");
    expect(json).not.toContain("SiteFooter");
  });

  it("passes the page through as children", () => {
    expect(JSON.stringify(tree)).toContain("page content");
  });
});

describe("shop layout", () => {
  const tree = ShopLayout({ children: <p>page content</p> }) as React.ReactElement;

  it("wraps the page in the header, main and footer", () => {
    const json = shape(tree);
    for (const name of ["SiteHeader", "SiteFooter", "main"]) {
      expect(json, name).toContain(name);
    }
  });

  it("keeps a #top anchor for the back-to-top link", () => {
    expect(JSON.stringify(tree)).toContain('"id":"top"');
  });

  it("passes the page through as children", () => {
    expect(JSON.stringify(tree)).toContain("page content");
  });
});
