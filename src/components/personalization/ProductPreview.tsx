"use client";

import {
  NOONI_COLORS,
  type ColorOption,
} from "@/lib/shopify/personalization";
import MotifRenderer, { hasMotifRenderer } from "./motifs";

export const PREVIEW_SUPPORTED_HANDLES = new Set<string>([
  "dots-5stk",
  "dots-med-navn-3stk",
  "loops",
  "loops-navn",
  "emblem",
]);

export const NEUTRAL_MAIN_HEX = "#EFE6D8";
export const NEUTRAL_SECONDARY_HEX = "#B48383";

export interface ProductPreviewProps {
  handle: string;
  values: Record<string, string>;
  colors?: readonly ColorOption[];
  fullSize?: boolean;
  onSave?: () => void;
}

export default function ProductPreview({
  handle,
  values,
  colors = NOONI_COLORS,
  fullSize = false,
  onSave,
}: ProductPreviewProps) {
  const mainHex = resolveColor(colors, values.main_color, NEUTRAL_MAIN_HEX);
  const secondaryHex = resolveColor(colors, values.secondary_color, NEUTRAL_SECONDARY_HEX);
  const motifKey = values.motif;
  const showMotif = Boolean(motifKey && hasMotifRenderer(motifKey));
  const nameText = values.name?.trim() ?? "";
  const isPill = handle === "dots-med-navn-3stk" || handle === "loops-navn" || handle === "emblem";
  const nameFontSize = nameFontSizeFor(handle, nameText);

  const productSvg = (
    <svg
      viewBox="0 0 100 100"
      overflow="visible"
      role="img"
      aria-label="Forhåndsvisning af dit produkt"
      className={fullSize ? "h-[62%] w-[62%]" : "h-[140px] w-[140px]"}
    >
      <defs>
        <filter id="motif-shadow" x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="2" stdDeviation="3" floodColor="rgba(0,0,0,0.3)" />
        </filter>
        <filter id="shape-shadow" filterUnits="userSpaceOnUse" x="-15" y="-15" width="130" height="130">
          <feDropShadow dx="0" dy="4" stdDeviation="6" floodColor="rgba(80,45,30,0.45)" />
        </filter>
      </defs>

      <ProductShape handle={handle} fill={mainHex} filter="url(#shape-shadow)" />

      {showMotif && motifKey && (
        // Centred, and small enough that a square motif's corners stay inside the dot.
        <g transform="translate(15 15) scale(0.7)" filter="url(#motif-shadow)">
          <MotifRenderer motifKey={motifKey} color={secondaryHex} />
        </g>
      )}
      {nameText && (
        <text
          x={handle === "dots-med-navn-3stk" ? DOTS_TEXT_X : "50"}
          y={isPill ? (/[gjpqy]/i.test(nameText) ? "48" : "50") : "50"}
          textAnchor="middle"
          dominantBaseline="central"
          fill={secondaryHex}
          fontSize={nameFontSize}
          fontFamily="Fredoka, system-ui, sans-serif"
          fontWeight="bold"
          filter="url(#motif-shadow)"
        >
          {nameText}
        </text>
      )}
    </svg>
  );

  if (fullSize) {
    return (
      <div className="relative flex aspect-square w-full items-center justify-center overflow-hidden rounded-2xl bg-nooni-bg-warm">
        {productSvg}
        {onSave && (
          <button
            type="button"
            onClick={onSave}
            aria-label="Gem forhåndsvisning"
            className="absolute bottom-4 left-1/2 -translate-x-1/2 flex h-9 items-center gap-1.5 rounded-full bg-white/70 px-4 text-sm text-nooni-ink shadow-sm backdrop-blur-sm transition-all hover:bg-white hover:scale-105"
          >
            <span>Gem</span>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <polyline points="6 9 12 15 18 9" />
            </svg>
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="inline-flex items-center justify-center rounded-2xl border border-white/40 bg-white/20 p-5 shadow-[0_8px_32px_rgba(61,50,40,0.12)] backdrop-blur-md">
      {productSvg}
    </div>
  );
}

/** Where the name sits on a Dots: a little toward the flat end, as on the model. */
export const DOTS_TEXT_X = "47.5";

/** Font size that fills the shape: width budget / chars, capped by height.
 *  0.58 ≈ average char-width ratio for Fredoka Bold. */
export function nameFontSizeFor(handle: string, name: string): number {
  if (name.length === 0) return 0;
  if (handle === "dots-med-navn-3stk") return Math.min(21, Math.round(72 / (name.length * 0.58)));
  if (handle === "loops-navn" || handle === "emblem") return Math.min(26, Math.round(84 / (name.length * 0.58)));
  return Math.min(34, Math.round(76 / (name.length * 0.58)));
}

export function resolveColor(
  palette: readonly ColorOption[],
  value: string | undefined,
  fallback: string,
): string {
  if (!value) return fallback;
  return palette.find((c) => c.value === value)?.hex ?? fallback;
}

/** Returns the SVG shape element for a given product handle. */
export function ProductShape({
  handle,
  fill,
  filter,
}: {
  handle: string;
  fill: string;
  filter?: string;
}) {
  if (handle === "dots-med-navn-3stk") {
    // Camilla's model is 30 × 10 mm: a full half circle on the right
    // (r=14) and a flat left end with rounded corners (r≈9.3, a third of
    // the height).
    return (
      <path
        d="M 17.3,36 L 78,36 A 14,14 0 0,1 92,50 A 14,14 0 0,1 78,64 L 17.3,64 A 9.3,9.3 0 0,1 8,54.7 L 8,45.3 A 9.3,9.3 0 0,1 17.3,36 Z"
        fill={fill}
        filter={filter}
      />
    );
  }
  if (handle === "loops-navn") {
    // Pill with equal rounding on all corners (r=12)
    return <rect x="8" y="33" width="84" height="34" rx="12" fill={fill} filter={filter} />;
  }
  if (handle === "emblem") {
    // Wide rounded rectangle (half height of width)
    return <rect x="6" y="29" width="88" height="42" rx="21" fill={fill} filter={filter} />;
  }
  return <circle cx="50" cy="50" r="48" fill={fill} filter={filter} />;
}
