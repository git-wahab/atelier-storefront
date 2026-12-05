import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import CollectionSection from "@/components/home/CollectionSection";
import { products } from "@/lib/products";

const [crane, bloom] = products;
const card = (p: typeof crane, pair: string | null) => ({ ...p, hoodie: p.hoodie!, pair });

describe("collection cards on hover", () => {
  it("keeps the sleeve artwork mounted behind each card, hidden until hover", () => {
    render(<CollectionSection products={[card(crane, crane.pair), card(bloom, bloom.pair)]} />);
    for (const p of [crane, bloom]) {
      const link = screen.getByRole("link", { name: p.name });
      const art = [...link.querySelectorAll("img")].find((i) => i.getAttribute("src")?.includes(encodeURIComponent(p.pair!)) || i.getAttribute("src")?.includes(p.pair!));
      expect(art, p.name).toBeDefined();
      expect(art).toHaveAttribute("alt", "");
      expect(art!.parentElement!.className).toMatch(/opacity-0/);
      expect(art!.parentElement!.className).toMatch(/group-hover:opacity-100/);
    }
  });

  it("leaves the card as a plain photograph when there is no artwork", () => {
    render(<CollectionSection products={[card(crane, null)]} />);
    const link = screen.getByRole("link", { name: crane.name });
    expect(link.querySelectorAll("img")).toHaveLength(1);
    expect(screen.getByAltText(crane.hoodie!.alt)).toBeInTheDocument();
  });
});
