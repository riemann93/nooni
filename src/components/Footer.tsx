/**
 * Footer — the closing element. Site-wide.
 *
 * Mounted in src/app/layout.tsx so it appears at the bottom of every
 * page.
 *
 * Shape: the same pill silhouette used by HowItWorks, Story and
 * BlogTeaser — top corners rounded with `2rem`, bottom corners square,
 * full content width. The flat bottom edge sits flush against the
 * viewport bottom so the footer reads as the page's actual end.
 *
 * We tried a true 2:1 semi-circle dome here and it didn't survive
 * Camilla's review — too theatrical, didn't match the other sections.
 * The pill shape keeps the footer cohesive with everything above.
 *
 * Below the contact row: site links, the store policies (rendered
 * from Shopify on our own pages), payment methods, and the legal line
 * with CVR. A Danish webshop must show its CVR and terms, and Google
 * reads the footer as a trust signal on every page.
 *
 * Backlog (accepted minor flaws, not blocking soft launch):
 *   - On /kontakt itself, the "Skriv til os" CTA loops back to the
 *     current page. Hide the CTA conditionally on that route when we
 *     touch this again.
 */

import Link from "next/link";
import Logo from "./Logo";
import { CONTACT_EMAIL } from "@/lib/seo";

const SITE_LINKS = [
  { href: "/produkter", label: "Produkter" },
  { href: "/om-os", label: "Min historie" },
  { href: "/blog", label: "Blog" },
  { href: "/kontakt", label: "Kontakt" },
];

const POLICY_LINKS = [
  { href: "/handelsbetingelser", label: "Handelsbetingelser" },
  { href: "/levering", label: "Levering og fragt" },
  { href: "/returnering", label: "Fortrydelsesret og returnering" },
  { href: "/privatlivspolitik", label: "Privatlivspolitik" },
];

export default function Footer() {
  return (
    <footer
      className="relative z-[1] bg-nooni-bg pt-[45px]"
      data-screen-label="Footer"
    >
      <div className="mx-auto max-w-[1280px] px-6 md:px-10">
        <div
          className="bg-nooni-bg-warm px-8 py-14 text-center shadow-sm md:px-16 md:py-18"
          style={{ borderRadius: "2rem 2rem 0 0" }}
        >
          <Link
            href="/"
            aria-label="Nooni, til forsiden"
            className="inline-block py-2"
          >
            <Logo className="text-3xl md:text-4xl" />
          </Link>

          <p className="mx-auto mt-6 max-w-[460px] font-editorial text-base leading-relaxed text-nooni-ink-soft md:text-lg">
            Spørgsmål, særlige ønsker, eller bare en god idé? Vi svarer hurtigt.
          </p>

          <div className="mt-7 flex flex-wrap items-center justify-center gap-x-8 gap-y-3">
            <Link
              href="/kontakt"
              className="inline-flex items-center gap-2 rounded-full bg-nooni-headline px-6 py-3 text-sm text-white transition-colors hover:bg-[#9d6f6f]"
            >
              Skriv til os
              
            </Link>

            <a
              href={`mailto:${CONTACT_EMAIL}`}
              className="flex items-center gap-2 text-nooni-ink-soft transition-colors hover:text-nooni-headline"
            >
              <MailIcon />
              <span className="font-sans text-[14px]">{CONTACT_EMAIL}</span>
            </a>

            <a
              href="https://www.instagram.com/hej.nooni/"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 text-nooni-ink-soft transition-colors hover:text-nooni-headline"
            >
              <InstagramIcon />
              <span className="font-sans text-[14px]">@hej.nooni</span>
            </a>
          </div>

          <nav aria-label="Sider" className="mt-10 border-t border-nooni-line pt-8">
            <ul className="flex flex-wrap justify-center gap-x-7 gap-y-2 text-[15px] text-nooni-ink">
              {SITE_LINKS.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className="transition-colors hover:text-nooni-headline">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <nav aria-label="Vilkår" className="mt-4">
            <ul className="flex flex-wrap justify-center gap-x-6 gap-y-2 text-[13px] text-nooni-ink-soft">
              {POLICY_LINKS.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className="underline-offset-4 transition-colors hover:text-nooni-headline hover:underline">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <p className="mt-6 text-[13px] text-nooni-ink-soft">
            Fast fragt 55 kr. · Sendes inden for 1–4 hverdage · Levering 1–5 hverdage
            <br />
            Betal med Visa, Mastercard, MobilePay, Apple Pay, Google Pay, Shop Pay og Klarna
          </p>

          <div className="mt-8 space-y-1 text-xs tracking-[0.12em] text-nooni-ink-soft">
            <p>Nooni v/Camilla Riemann Sinnbeck · Storegade 47, Borris · 6900 Skjern · CVR 46558804</p>
            <p>© {new Date().getFullYear()} Nooni · lavet med kærlighed i Danmark</p>
          </div>
        </div>
      </div>
    </footer>
  );
}

function MailIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <rect x="2" y="4" width="20" height="16" rx="3" />
      <path d="M2 7l10 7 10-7" />
    </svg>
  );
}

function InstagramIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <rect x="2" y="2" width="20" height="20" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.5" cy="6.5" r="0.5" fill="currentColor" />
    </svg>
  );
}
