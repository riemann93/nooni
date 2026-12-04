"use client";

/**
 * HeroDotsClient — the live Dots preview on a jacket photo, plus the
 * regular purchase section (name, colours, "Læg i kurv"). Keeps the
 * form values so the preview follows what the visitor types.
 */

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import ProductPreview from "@/components/personalization/ProductPreview";
import ProductPurchaseSection from "@/components/personalization/ProductPurchaseSection";
import type { ColorOption, PersonalizationSchema } from "@/lib/shopify/personalization";
import type { Money, ProductVariant } from "@/lib/shopify/types";

function paletteFromSchema(schema: PersonalizationSchema | null): readonly ColorOption[] | undefined {
  if (!schema) return undefined;
  for (const f of schema.fields) if (f.type === "color" && f.options) return f.options;
  return undefined;
}

function formatPrice(money: Money): string {
  return new Intl.NumberFormat("da-DK", {
    style: "currency",
    currency: money.currencyCode,
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(parseFloat(money.amount));
}

interface HeroDotsClientProps {
  handle: string;
  variants: ProductVariant[];
  schema: PersonalizationSchema | null;
  price: Money;
}

export default function HeroDotsClient({ handle, variants, schema, price }: HeroDotsClientProps) {
  const [values, setValues] = useState<Record<string, string>>({});
  const previewValues = values.name?.trim() ? values : { ...values, name: "Dit navn" };

  return (
    <>
      <div className="grid h-[200px] grid-cols-2 gap-3 md:h-[280px]">
        <div className="relative overflow-hidden rounded-[18px]">
          <Image
            src="/images/dots-anne-jakke.jpg"
            alt="Dots med navnet Anne i lynlåsen på en børnejakke med jordbær"
            fill
            preload
            sizes="(min-width: 768px) 300px, 45vw"
            className="object-cover object-[20%_45%]"
          />
        </div>
        <div className="flex flex-col items-center justify-center rounded-[18px] bg-nooni-bg">
          <p className="text-xs uppercase tracking-[0.18em] text-nooni-sub">Dit mærke</p>
          <div className="mt-1 w-full max-w-[170px]">
            <ProductPreview plain handle={handle} values={previewValues} colors={paletteFromSchema(schema)} />
          </div>
        </div>
      </div>

      <div className="mt-1 flex items-baseline justify-between px-1">
        <p className="text-sm text-nooni-ink-soft">Dots med navn · 3 stk.</p>
        <p className="font-editorial text-2xl font-medium text-nooni-ink">{formatPrice(price)}</p>
      </div>

      <ProductPurchaseSection
        handle={handle}
        variants={variants}
        schema={schema}
        onValuesChange={setValues}
        stickyLabel={formatPrice(price)}
      />

      <Link
        href={`/produkter/${handle}`}
        className="mt-4 inline-block px-1 text-[15px] text-nooni-sub underline-offset-4 hover:underline"
      >
        Se billeder og flere detaljer ›
      </Link>
    </>
  );
}
