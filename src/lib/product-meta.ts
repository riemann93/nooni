/**
 * Per-product display metadata that lives in code (not in Shopify).
 *
 * Shopify owns title, price, description, and images — everything that
 * a Camilla-edit needs to update without a deploy. Anything that's
 * really part of the design vocabulary (the italic tagline that sits
 * above the title, etc.) lives here instead so it can evolve with the
 * site rather than the catalogue.
 *
 * Add new handles as products go live.
 */

export interface ProductMeta {
  tagline?: string;
  /** Short note shown below the price, e.g. "5 stk. i sættet". */
  quantityNote?: string;
  /** Handle of an optional add-on product shown as a toggle on the product page. */
  addOnHandle?: string;
  /**
   * Colours that are temporarily out of stock for this product, by the
   * Danish colour name as shown on the site (e.g. "Oliven grøn"). They
   * stay visible as swatches but are marked "udsolgt" and can't be picked.
   */
  soldOutColors?: string[];
}

export const PRODUCT_META: Record<string, ProductMeta> = {
  "dots-5stk": { quantityNote: "5 stk. i sættet" },
  "dots-med-navn-3stk": { quantityNote: "3 stk. i sættet" },
  "loops-navn": { quantityNote: "3 stk. i sættet" },
  // Ikke nok Oliven grøn filament til flere Deks (dec 2026).
  "deks-single": { soldOutColors: ["Oliven grøn"] },
  "deks-duo": { soldOutColors: ["Oliven grøn"] },
  "tic-tac-take": { addOnHandle: "uden-titel-17-jun-_10-36-17" },
};

export function getProductMeta(handle: string): ProductMeta {
  return PRODUCT_META[handle] ?? {};
}
