/**
 * HeroDots — homepage top: Camilla says hi, and the Dots name designer
 * sits right below so a visitor can type a name and buy straight away.
 *
 * Server part: fetches the Dots-with-name product, its Shopify colour
 * palette and the personalization schema (same recipe as the product
 * page), then hands everything to <HeroDotsClient />.
 *
 * If Shopify is unreachable or the product is missing, the section
 * still renders the greeting and links to the product page instead of
 * showing a broken designer.
 */

import Image from "next/image";
import Link from "next/link";
import HeroDotsClient from "@/components/HeroDotsClient";
import { getProductByHandle, getProductColors } from "@/lib/shopify/products";
import {
  getSchemaForHandle,
  markSoldOutColors,
  withColorOptions,
} from "@/lib/shopify/personalization";
import { getProductMeta } from "@/lib/product-meta";

const DOTS_HANDLE = "dots-med-navn-3stk";

async function loadDots() {
  try {
    const [product, colors] = await Promise.all([
      getProductByHandle(DOTS_HANDLE),
      getProductColors(DOTS_HANDLE),
    ]);
    if (!product) return null;
    const base = getSchemaForHandle(DOTS_HANDLE);
    const schema = base
      ? withColorOptions(
          base,
          markSoldOutColors(colors, getProductMeta(DOTS_HANDLE).soldOutColors),
        )
      : null;
    return { product, schema };
  } catch (err) {
    console.error("[HeroDots] could not load Dots:", err);
    return null;
  }
}

export default async function HeroDots() {
  const dots = await loadDots();

  return (
    <section className="relative" data-screen-label="01 Hero">
      <div className="mx-auto max-w-[1280px] px-4 pt-3 pb-5 md:px-10 md:pt-4 md:pb-8 lg:pt-6 lg:pb-[45px]">
        <div className="md:grid md:grid-cols-2 md:items-center md:gap-10">
          {/* 1 · Camilla says hi */}
          <div className="px-1 md:px-0">
            <div className="flex items-center gap-3">
              <Image
                src="/images/camilla-profil.png"
                alt="Camilla, der står bag Nooni"
                width={64}
                height={64}
                preload
                className="h-14 w-14 flex-none rounded-full border-2 border-white object-cover shadow-sm md:h-16 md:w-16"
              />
              <p className="text-[15px] leading-snug text-nooni-ink-soft md:text-base">
                <span className="font-medium text-nooni-headline-deep">
                  Hej, jeg er Camilla 💗
                </span>
                <br />
                Mor til to piger. Jeg printer alt hjemme i Borris.
              </p>
            </div>

            <h1
              className="mt-4 leading-[1.08] text-nooni-ink"
              style={{ fontSize: "var(--nooni-text-heading-lg)" }}
            >
              Lyn selv, og find din{" "}
              <em className="font-editorial italic text-nooni-headline">egen</em>{" "}
              jakke
            </h1>
            <p className="mt-2 text-[15px] leading-relaxed text-nooni-ink-soft md:text-lg">
              Skriv dit barns navn, og se dit Dots-mærke med det samme.
            </p>
          </div>

          {/* 2 + 3 · designer with add-to-cart */}
          <div className="mt-4 rounded-[26px] bg-nooni-bg-warm p-4 md:mt-0 md:p-6">
            {dots ? (
              <HeroDotsClient
                handle={DOTS_HANDLE}
                variants={dots.product.variants.nodes}
                schema={dots.schema}
                price={dots.product.priceRange.minVariantPrice}
              />
            ) : (
              <Link
                href={`/produkter/${DOTS_HANDLE}`}
                className="inline-flex w-full items-center justify-center rounded-full bg-nooni-headline px-8 py-4 text-base text-white"
              >
                Design dine Dots
              </Link>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
