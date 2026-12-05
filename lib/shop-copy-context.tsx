"use client";

import { createContext, useContext } from "react";
import { fallbackCopy, type ShopCopy } from "./shop-copy";

/**
 * The shop copy, for client components, which cannot fetch it themselves.
 *
 * The root layout reads the settings once on the server and provides them
 * here. Outside a provider — a component rendered on its own in a test — the
 * copy from `lib/config.ts` answers instead.
 */
const ShopCopyContext = createContext<ShopCopy>(fallbackCopy);

export function ShopCopyProvider({ copy, children }: { copy: ShopCopy; children: React.ReactNode }) {
  return <ShopCopyContext.Provider value={copy}>{children}</ShopCopyContext.Provider>;
}

export function useShopCopy(): ShopCopy {
  return useContext(ShopCopyContext);
}
