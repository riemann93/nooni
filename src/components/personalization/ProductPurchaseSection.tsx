/**
 * ProductPurchaseSection — wraps the personalization form, the live
 * preview (when supported for this handle), and the add-to-cart button
 * so they can share state.
 *
 * The form's values live here. They're:
 *   - rendered into a live SVG preview above the form (handle-scoped
 *     via PREVIEW_SUPPORTED_HANDLES — currently `dots-5stk` only)
 *   - converted to Shopify line item attributes via toLineItemAttributes
 *     and handed to AddToCartButton
 *
 * If the product has no schema, the form/preview don't render and the
 * button works in its bare form (no attributes attached).
 *
 * The button is disabled until every required field has a value.
 */

"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useCart } from "@/contexts/CartContext";
import type { ReactNode } from "react";
import PersonalizationForm from "@/components/personalization/PersonalizationForm";
import {
  toLineItemAttributes,
  type ColorOption,
  type FieldDef,
  type PersonalizationSchema,
} from "@/lib/shopify/personalization";
import Image from "next/image";
import type { Money, ProductVariant } from "@/lib/shopify/types";

function formatPrice(money: Money): string {
  return new Intl.NumberFormat("da-DK", {
    style: "currency",
    currency: money.currencyCode,
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(parseFloat(money.amount));
}

/** Pull the colour palette out of a schema (first colour field's options). */
function paletteFromSchema(
  schema: PersonalizationSchema | null,
): readonly ColorOption[] | undefined {
  if (!schema) return undefined;
  function find(fields: readonly FieldDef[]): readonly ColorOption[] | undefined {
    for (const f of fields) {
      if (f.type === "color" && f.options) return f.options;
      if (f.type === "choice") {
        for (const o of f.options) {
          const hit = find(o.fields);
          if (hit) return hit;
        }
      }
    }
    return undefined;
  }
  return find(schema.fields);
}

interface ProductPurchaseSectionProps {
  handle: string;
  variants: ProductVariant[];
  schema: PersonalizationSchema | null;
  onValuesChange?: (values: Record<string, string>) => void;
  addOnVariants?: { id: string; title: string; price: Money }[];
  addOnMinPrice?: Money;
  /** Text on the left of the mobile buy bar. Defaults to the price. */
  stickyLabel?: string;
  /** Show the mobile buy bar. Off while the section is hidden, e.g. the
   *  homepage designer before it is opened. */
  stickyBar?: boolean;
  /** Smaller form on desktop (the homepage designer only). */
  compactForm?: boolean;
  /** Extra button next to "Læg i kurv" (the homepage designer's "Mere"). */
  secondaryAction?: ReactNode;
}

export default function ProductPurchaseSection({
  handle,
  variants,
  schema,
  onValuesChange,
  addOnVariants,
  addOnMinPrice,
  stickyLabel,
  stickyBar = true,
  compactForm = false,
  secondaryAction,
}: ProductPurchaseSectionProps) {
  const { addLines, loading } = useCart();
  const [justAdded, setJustAdded] = useState(false);

  const [selectedVariantId, setSelectedVariantId] = useState<string>(
    variants[0]?.id ?? "",
  );
  const selectedVariant = variants.find((v) => v.id === selectedVariantId) ?? variants[0];
  // Show picture tiles instead of pills when most variants have an image.
  const showVariantTiles =
    variants.length > 1 &&
    variants.filter((v) => v.image).length >= Math.ceil(variants.length * 0.6);
  const availableForSale = selectedVariant?.availableForSale ?? false;

  const [values, setValues] = useState<Record<string, string>>({});
  const [isValid, setIsValid] = useState<boolean>(!schema);
  const [addOnSelected, setAddOnSelected] = useState(false);
  // Default to the first variant that has a real price; fall back to index 0
  const firstPricedVariant = addOnVariants?.find(
    (v) => parseFloat(v.price.amount) > 0,
  ) ?? addOnVariants?.[0];
  const [addOnVariantId, setAddOnVariantId] = useState<string>(
    firstPricedVariant?.id ?? "",
  );
  const addOnVariant = addOnVariants?.find((v) => v.id === addOnVariantId) ?? firstPricedVariant;

  // Use priceRange fallback if variant price comes back as 0 from Shopify
  const effectiveAddOnPrice: Money | undefined = (() => {
    if (!addOnVariant) return addOnMinPrice;
    const variantAmt = parseFloat(addOnVariant.price.amount);
    if (variantAmt > 0) return addOnVariant.price;
    return addOnMinPrice ?? addOnVariant.price;
  })();

  // Combined total: selected main variant + add-on when toggled on
  const totalPrice: Money | undefined = (() => {
    if (!selectedVariant || !addOnSelected || !effectiveAddOnPrice) return undefined;
    const mainAmt = parseFloat(selectedVariant.price.amount);
    const addOnAmt = parseFloat(effectiveAddOnPrice.amount);
    return {
      amount: (mainAmt + addOnAmt).toFixed(2),
      currencyCode: selectedVariant.price.currencyCode,
    };
  })();

  const handleFormChange = useCallback(
    (next: Record<string, string>, nextValid: boolean) => {
      setValues(next);
      setIsValid(nextValid);
      onValuesChange?.(next);
    },
    [onValuesChange],
  );

  const attributes = useMemo(
    () => (schema ? toLineItemAttributes(schema, values) : undefined),
    [schema, values],
  );

  const palette = paletteFromSchema(schema);

  async function addToCart() {
    try {
      const lines = [
        { variantId: selectedVariant?.id ?? "", quantity: 1, attributes },
        ...(addOnSelected && addOnVariant
          ? [{ variantId: addOnVariant.id, quantity: 1 }]
          : []),
      ];
      await addLines(lines);
      setJustAdded(true);
      window.setTimeout(() => setJustAdded(false), 1600);
    } catch (err) {
      console.error("Add to cart failed:", err);
    }
  }

  // Mobile buy bar: while the real "Læg i kurv" button is still below
  // the screen, a bar fixed to the bottom keeps the price and the
  // button in reach. It hides once the real button scrolls into view
  // (or has been scrolled past), so there is never two of them.
  const sectionRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLDivElement>(null);
  const [showBar, setShowBar] = useState(false);
  // With several variants (e.g. Juleby parts) the bar asks the visitor
  // to pick one first, so nobody buys the pre-selected one by accident.
  const [variantTouched, setVariantTouched] = useState(false);
  const mustPickVariant = variants.length > 1 && !variantTouched;
  useEffect(() => {
    const el = buttonRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([entry]) => {
      setShowBar(!entry.isIntersecting && entry.boundingClientRect.top > 0);
    });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const hasNameField = Boolean(schema?.fields.some((f) => f.type === "text"));
  const barPrice = totalPrice ?? selectedVariant?.price;
  const barLabel =
    stickyLabel && !(variants.length > 1)
      ? stickyLabel
      : mustPickVariant
        ? `Fra ${formatPrice(variants.reduce((m, v) => (parseFloat(v.price.amount) < parseFloat(m.price.amount) ? v : m)).price)}`
        : barPrice
        ? formatPrice(barPrice)
        : "";

  return (
    <div ref={sectionRef} className="scroll-mt-24">
      {variants.length > 1 && !showVariantTiles && (
        <div className="mt-5 border-t border-nooni-line-soft pt-5">
          <p className="mb-2 text-sm font-medium uppercase tracking-[0.18em] text-nooni-ink">
            Størrelse
          </p>
          <div className="flex flex-wrap gap-2">
            {variants.map((v) => (
              <button
                key={v.id}
                onClick={() => {
                  setSelectedVariantId(v.id);
                  setVariantTouched(true);
                }}
                disabled={!v.availableForSale}
                className={[
                  "rounded-full border px-5 py-2 text-sm transition-colors",
                  v.id === selectedVariantId
                    ? "border-nooni-ink bg-nooni-ink text-white"
                    : "border-nooni-line-soft bg-transparent text-nooni-ink hover:border-nooni-ink",
                  !v.availableForSale ? "cursor-not-allowed opacity-40" : "",
                ]
                  .filter(Boolean)
                  .join(" ")}
              >
                <span>{v.title}</span>
                <span className="block text-xs opacity-70">{formatPrice(v.price)}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {showVariantTiles && (
        // Picture tiles: used when (nearly) every variant has its own image
        // in Shopify, e.g. Juleby where each part is a different house.
        // Image + name + price on each tile so the price per part is clear.
        <div className="mt-5 border-t border-nooni-line-soft pt-5">
          <p className="mb-3 text-sm font-medium uppercase tracking-[0.18em] text-nooni-ink">
            Vælg
          </p>
          <div className="grid grid-cols-3 gap-2 sm:gap-3">
            {variants.map((v) => {
              const selected = v.id === selectedVariantId;
              return (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => {
                  setSelectedVariantId(v.id);
                  setVariantTouched(true);
                }}
                  disabled={!v.availableForSale}
                  aria-pressed={selected}
                  className={[
                    "group flex flex-col overflow-hidden rounded-xl border bg-white/60 text-left transition-all",
                    selected
                      ? "border-nooni-headline ring-2 ring-nooni-headline/40"
                      : "border-nooni-line-soft hover:border-nooni-headline/60",
                    !v.availableForSale ? "cursor-not-allowed opacity-40" : "",
                  ]
                    .filter(Boolean)
                    .join(" ")}
                >
                  <span className="relative block aspect-square w-full bg-nooni-bg-warm">
                    {v.image && (
                      <Image
                        src={v.image.url}
                        alt=""
                        fill
                        sizes="(min-width: 768px) 140px, 30vw"
                        className="object-cover"
                      />
                    )}
                  </span>
                  <span className="flex flex-1 flex-col px-2 py-2">
                    <span className="text-[13px] leading-snug text-nooni-ink">
                      {v.title}
                    </span>
                    <span
                      className={`mt-0.5 text-sm font-medium ${
                        selected ? "text-nooni-headline" : "text-nooni-ink-soft"
                      }`}
                    >
                      {formatPrice(v.price)}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {schema && (
        <div className={compactForm ? "mt-4 border-t border-nooni-line-soft pt-4 md:mt-3 md:pt-3" : "mt-5 border-t border-nooni-line-soft pt-5"}>
          <PersonalizationForm schema={schema} onChange={handleFormChange} compact={compactForm} />
        </div>
      )}

      {addOnVariants && addOnVariants.length > 0 && (
        <div className="mt-5 border-t border-nooni-line-soft pt-5">
          <label className="flex cursor-pointer items-center justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-nooni-ink">Tilføj pose</p>
              <p className="text-xs text-nooni-ink-soft">{effectiveAddOnPrice ? `+${formatPrice(effectiveAddOnPrice)}` : ""}</p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={addOnSelected}
              onClick={() => setAddOnSelected((v) => !v)}
              className={`relative h-6 w-11 flex-none overflow-hidden rounded-full transition-colors ${
                addOnSelected ? "bg-nooni-headline" : "bg-nooni-line"
              }`}
            >
              <span
                className={`absolute top-[2px] h-5 w-5 rounded-full bg-white shadow-sm transition-all duration-200 ${
                  addOnSelected ? "left-[22px]" : "left-[2px]"
                }`}
              />
            </button>
          </label>
          {addOnSelected && addOnVariants.length > 1 && (
            <div className="mt-3 flex flex-wrap gap-2">
              {addOnVariants.map((v) => (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => setAddOnVariantId(v.id)}
                  className={[
                    "rounded-full border px-4 py-1.5 text-sm transition-colors",
                    v.id === addOnVariantId
                      ? "border-nooni-ink bg-nooni-ink text-white"
                      : "border-nooni-line-soft text-nooni-ink hover:border-nooni-ink",
                  ].join(" ")}
                >
                  {v.title}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      <div className={compactForm ? "pf-actions mt-5 flex flex-wrap items-center gap-3 md:mt-5" : "mt-5"} ref={buttonRef}>
        {availableForSale ? (
          <button
            type="button"
            disabled={loading || !isValid}
            onClick={addToCart}
            className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-nooni-headline px-8 py-4 text-base text-white transition-colors hover:bg-[#9d6f6f] disabled:opacity-50 disabled:cursor-not-allowed sm:w-auto sm:py-3 sm:text-sm"
          >
            {loading ? "Tilføjer…" : justAdded ? "Tilføjet ✓" : totalPrice
                    ? `Læg i kurv – ${formatPrice(totalPrice)}`
                    : variants.length > 1 && selectedVariant
                      ? `Læg i kurv – ${formatPrice(selectedVariant.price)}`
                      : "Læg i kurv"}
          </button>
        ) : (
          <button type="button" disabled className="inline-flex items-center justify-center rounded-full bg-nooni-line px-8 py-3 text-sm text-nooni-ink-soft cursor-not-allowed">
            Udsolgt
          </button>
        )}
        {secondaryAction}
        {schema && !isValid && !compactForm && (
          <p className="mt-3 text-xs text-nooni-ink-soft/70">
            Udfyld dine valg for at lægge i kurv.
          </p>
        )}
      </div>

      {availableForSale && stickyBar && (
        <div
          aria-hidden={!showBar}
          className={`fixed inset-x-0 bottom-0 z-[5] flex items-center gap-3 border-t border-nooni-line bg-nooni-bg/95 px-4 pt-3 pb-[max(12px,env(safe-area-inset-bottom))] shadow-[0_-4px_14px_rgba(61,50,40,0.08)] backdrop-blur transition-transform duration-300 md:hidden ${
            showBar ? "translate-y-0" : "pointer-events-none translate-y-full"
          }`}
        >
          <p className="min-w-0 flex-none text-lg font-medium text-nooni-ink">{barLabel}</p>
          <button
            type="button"
            tabIndex={showBar ? 0 : -1}
            disabled={loading}
            onClick={() => {
              if (isValid && !mustPickVariant) addToCart();
              else sectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
            }}
            className="flex-1 rounded-full bg-nooni-headline px-5 py-3.5 text-base font-medium text-white disabled:opacity-60"
          >
            {loading ? "Tilføjer…" : justAdded ? "Tilføjet ✓" : mustPickVariant ? "Vælg ›" : isValid ? "Læg i kurv" : hasNameField ? "Skriv navn ›" : "Vælg farver ›"}
          </button>
        </div>
      )}
    </div>
  );
}
