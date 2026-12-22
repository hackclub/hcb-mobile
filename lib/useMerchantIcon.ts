import { useMemo } from "react";

import { Merchant } from "./yellowpages";

/** The SVG logo of a merchant HCB knows, by its card network ID. */
export function useMerchantIcon(
  networkId: string | undefined,
): string | undefined {
  return useMemo(
    () => (networkId ? Merchant.lookup({ networkId }).getIcon() : undefined),
    [networkId],
  );
}
