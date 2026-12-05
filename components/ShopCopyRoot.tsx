import { getShopCopy } from "@/lib/catalogue";
import { ShopCopyProvider } from "@/lib/shop-copy-context";

/**
 * Reads the shop settings once, on the server, and hands them to every client
 * component below. Kept out of the root layout itself so that layout stays a
 * plain synchronous tree.
 */
export default async function ShopCopyRoot({ children }: { children: React.ReactNode }) {
  return <ShopCopyProvider copy={await getShopCopy()}>{children}</ShopCopyProvider>;
}
