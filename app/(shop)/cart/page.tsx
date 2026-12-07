import type { Metadata } from "next";
import CartView from "@/components/CartView";
import { listProducts } from "@/lib/catalogue";

export const metadata: Metadata = { title: "Cart · Embroidered Hoodies" };

export default async function CartPage() {
  // Live slugs: the sample fixture's slugs 404 against the real catalogue.
  const products = await listProducts().catch((error) => {
    console.warn("[cart] could not list products", error);
    return [];
  });
  return (
    <section className="gut pb-[clamp(72px,9vw,140px)] pt-[clamp(40px,5vw,72px)]">
      <div className="flex flex-col gap-[18px] pb-12">
        <span className="cap">Your cart</span>
        <h1 className="display text-[clamp(42px,5.6vw,84px)] leading-[0.95]">
          Almost <em>yours.</em>
        </h1>
      </div>
      <CartView products={products} />
    </section>
  );
}
