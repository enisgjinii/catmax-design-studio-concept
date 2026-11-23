import { useMemo } from "react";
import { validateDesign, type Validation } from "@/lib/config/validate";
import type { DesignConfig } from "@/lib/config/types";
import { buildModel, type EnclosureModel } from "@/lib/geometry/model";
import { buildQuote, type QuoteSummary } from "@/lib/quote/quote";

export interface Derived {
  model: EnclosureModel;
  validation: Validation;
  quote: QuoteSummary;
}

const cache = new WeakMap<DesignConfig, Derived>();

/** Pure + memoised on config identity: model, validation and quote are computed once per state. */
export function derive(config: DesignConfig): Derived {
  let d = cache.get(config);
  if (!d) {
    const model = buildModel(config);
    d = { model, validation: validateDesign(config, model), quote: buildQuote(config, model) };
    cache.set(config, d);
  }
  return d;
}

export function useDerived(config: DesignConfig): Derived {
  return useMemo(() => derive(config), [config]);
}
