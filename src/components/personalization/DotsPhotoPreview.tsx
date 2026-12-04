"use client";

/**
 * DotsPhotoPreview — a real photo of a Dots med navn on a zipper, with
 * the customer's colours and name painted onto the tag live.
 *
 * The photo (public/images/dots-anne-jakke-ud.jpg, 2000 × 1333) is
 * Camilla's own wide shot of a strawberry-print jacket, the zipper
 * running down and a white Dots ("Anne" in pink) hanging from it,
 * tilted. It
 * fills whatever box it is given, like object-fit: cover, anchored on
 * the tag so the tag stays in view at any width. An SVG laid exactly
 * over the photo repaints the tag in the chosen main colour, writes the
 * chosen name in Fredoka Bold in the secondary colour, and adds a soft
 * highlight and edge shade so the tag keeps the look of printed
 * plastic.
 *
 * While designing (`active`), the photo zooms in on the tag and the
 * overlay shows; at rest the bare photo is shown.
 *
 * Cover layout is computed in JS (not object-fit) so photo, overlay and
 * zoom origin share one set of numbers. Until the box is measured, the
 * photo falls back to plain object-cover on the same anchor.
 *
 * TAG geometry is measured on the photo in its own pixels: the centre
 * of the tag's front face, its length and height as if it lay flat
 * (text reading left to right), its corner radius, and the angle it is
 * turned by on the photo. A new photo needs new numbers here.
 */

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import Image from "next/image";
import type { ColorOption } from "@/lib/shopify/personalization";
import { resolveColor } from "@/components/personalization/ProductPreview";

export const DOTS_PHOTO = {
  src: "/images/dots-anne-jakke-ud.jpg",
  alt: "Dots med navn i hvid og lyserød på lynlåsen af en børnejakke",
  width: 2000,
  height: 1333,
} as const;

/** The tag on the photo, in photo pixels. `angle` is in degrees,
 *  clockwise: the tag lies flat, so the name reads left to right. */
const TAG_CX = 1308;
const TAG_CY = 667;
const TAG = {
  x: TAG_CX - 120,
  y: TAG_CY - 40,
  width: 240,
  height: 80,
  radius: 40,
  angle: 0.8,
} as const;
/** Dots are not round at both ends: the left end is flat with rounded
 *  corners (Camilla's model: 30 × 10 mm, corner radius about 3.3 mm),
 *  the right end is a full half circle. */
const LEFT_RADIUS = TAG.height * 0.33;
const TAG_PATH = (() => {
  const { x, y, width: w, height: h, radius: r } = TAG;
  const l = LEFT_RADIUS;
  return [
    `M ${x + l} ${y}`,
    `H ${x + w - r}`,
    `A ${r} ${r} 0 0 1 ${x + w - r} ${y + h}`,
    `H ${x + l}`,
    `A ${l} ${l} 0 0 1 ${x} ${y + h - l}`,
    `V ${y + l}`,
    `A ${l} ${l} 0 0 1 ${x + l} ${y}`,
    "Z",
  ].join(" ");
})();
/** On the model the name sits a little toward the flat end. */
const TEXT_SHIFT = -TAG.width * 0.03;
/** How tall the turned tag stands on the photo (its on-screen extent). */
const TAG_SPAN_Y =
  Math.abs(TAG.width * Math.sin((TAG.angle * Math.PI) / 180)) +
  Math.abs(TAG.height * Math.cos((TAG.angle * Math.PI) / 180));
/** How wide the turned tag lies on the photo. */
const TAG_SPAN_X =
  Math.abs(TAG.width * Math.cos((TAG.angle * Math.PI) / 180)) +
  Math.abs(TAG.height * Math.sin((TAG.angle * Math.PI) / 180));
/** Default cap on the zoomed tag's share of the box width. */
const MAX_TAG_WIDTH = 0.8;

/** What the photo shows before any choice: white tag, pink "Anne". */
const PHOTO_MAIN_HEX = "#F7F6F2";
const PHOTO_SECONDARY_HEX = "#C98B86";
const PHOTO_NAME = "Anne";

/** Room for the name along the tag, and the tallest the letters may get. */
const TEXT_BUDGET = TAG.width * 0.8;
const MAX_FONT_SIZE = TAG.height * 0.95;

interface Box {
  width: number;
  height: number;
}

interface DotsPhotoPreviewProps {
  values: Record<string, string>;
  colors?: readonly ColorOption[];
  /** Zoom in and paint the overlay. False shows the bare photo. */
  active: boolean;
  /** Where the tag sits at rest, as fractions of the box (the photo's
   *  edges may keep it from getting all the way there). */
  restFocus?: Focus;
  /** Where the tag lands when zoomed, and how tall and wide it may get,
   *  as fractions of the box. */
  zoomFocus?: Focus & { tagHeight: number; tagWidth?: number };
  priority?: boolean;
  sizes?: string;
}

export interface Focus {
  x: number;
  y: number;
}

const MAX_ZOOM = 4.5;

/** Slow start, long soft landing: reads as a camera move, not a jump. */
const ZOOM_EASING = "cubic-bezier(0.65, 0, 0.35, 1)";
export const ZOOM_MS = 1400;

export default function DotsPhotoPreview({
  values,
  colors = [],
  active,
  restFocus = { x: 0.5, y: 0.5 },
  zoomFocus = { x: 0.5, y: 0.5, tagHeight: 0.7 },
  priority = false,
  sizes,
}: DotsPhotoPreviewProps) {
  const boxRef = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState<Box | null>(null);
  // Only the zoom in and out are animated. When the box itself changes
  // size (the form grows, the window resizes) the photo and the colour
  // layer follow at once and together; animating that too would leave
  // the photo drifting under a layer that has already moved.
  const [animating, setAnimating] = useState(false);
  const [prevActive, setPrevActive] = useState(active);
  // Set during render (React's "adjust state on prop change" pattern), so
  // the very render that flips `active` already carries the transition.
  if (active !== prevActive) {
    setPrevActive(active);
    setAnimating(true);
  }
  useEffect(() => {
    if (!animating) return;
    const id = window.setTimeout(() => setAnimating(false), ZOOM_MS + 50);
    return () => window.clearTimeout(id);
  }, [animating, active]);

  useLayoutEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    const measure = () => setBox({ width: el.clientWidth, height: el.clientHeight });
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const mainHex = resolveColor(colors, values.main_color, PHOTO_MAIN_HEX);
  const secondaryHex = resolveColor(colors, values.secondary_color, PHOTO_SECONDARY_HEX);
  const name = values.name?.trim() || PHOTO_NAME;
  // 0.6 ≈ average glyph width of Fredoka Bold, in ems.
  const fontSize = Math.min(MAX_FONT_SIZE, TEXT_BUDGET / (name.length * 0.6));

  // Cover the box, then shift the photo so the tag sits as close to
  // restFocus as the photo's edges allow.
  const anchorX = TAG_CX / DOTS_PHOTO.width;
  const anchorY = TAG_CY / DOTS_PHOTO.height;
  let layer: React.CSSProperties | null = null;
  // Zoomed state as translate + scale from the top-left corner, so the
  // move and the zoom animate together along one smooth path.
  let zoomTransform = "translate(0px, 0px) scale(1)";
  // Where the tag ends up once zoomed, in box pixels. The colour layer is
  // drawn there at full size, outside the scaled photo: browsers paint a
  // scaled layer from a bitmap at its original size, which would blur
  // the name.
  let tagBox: React.CSSProperties | null = null;
  if (box && box.width > 0 && box.height > 0) {
    // Cover the box, and enlarge a little more if needed so the tag can
    // actually reach restFocus (the portrait photo is narrow on a wide
    // desktop hero). Capped, so the wide view stays wide.
    const cover = Math.max(box.width / DOTS_PHOTO.width, box.height / DOTS_PHOTO.height);
    const reach = Math.max(
      (restFocus.x * box.width) / TAG_CX,
      ((1 - restFocus.x) * box.width) / (DOTS_PHOTO.width - TAG_CX),
      (restFocus.y * box.height) / TAG_CY,
      ((1 - restFocus.y) * box.height) / (DOTS_PHOTO.height - TAG_CY),
    );
    const scale = Math.min(Math.max(cover, reach), cover * 1.3);
    const w = DOTS_PHOTO.width * scale;
    const h = DOTS_PHOTO.height * scale;
    const left = clamp(restFocus.x * box.width - TAG_CX * scale, box.width - w, 0);
    const top = clamp(restFocus.y * box.height - TAG_CY * scale, box.height - h, 0);
    layer = { position: "absolute", left, top, width: w, height: h };

    const target = zoomFocus;
    const zoom = clamp(
      Math.min(
        (target.tagHeight * box.height) / (TAG_SPAN_Y * scale),
        ((target.tagWidth ?? MAX_TAG_WIDTH) * box.width) / (TAG_SPAN_X * scale),
      ),
      1,
      MAX_ZOOM,
    );
    const tagX = left + TAG_CX * scale;
    const tagY = top + TAG_CY * scale;
    // Move the tag to its target, but never so far that the photo's edge
    // comes into view.
    const tx = clamp(target.x * box.width - zoom * tagX, box.width - zoom * (left + w), -zoom * left);
    const ty = clamp(target.y * box.height - zoom * tagY, box.height - zoom * (top + h), -zoom * top);
    if (active) zoomTransform = `translate(${tx}px, ${ty}px) scale(${zoom})`;
    tagBox = {
      position: "absolute",
      left: tx + zoom * (left + TAG.x * scale),
      top: ty + zoom * (top + TAG.y * scale),
      width: zoom * TAG.width * scale,
      height: zoom * TAG.height * scale,
    };
  }

  return (
    <div ref={boxRef} className="absolute inset-0 overflow-hidden">
      <div
        className="absolute inset-0 motion-reduce:!transition-none"
        style={{
          transform: zoomTransform,
          transformOrigin: "0 0",
          // No will-change: it makes the browser keep the layer as a
          // bitmap at rest size, so the zoomed name comes out blurry.
          transition: animating ? `transform ${ZOOM_MS}ms ${ZOOM_EASING}` : "none",
        }}
      >
        <div style={layer ?? { position: "absolute", inset: 0 }}>
          <Image
            src={DOTS_PHOTO.src}
            alt={DOTS_PHOTO.alt}
            fill
            priority={priority}
            sizes={sizes}
            className="object-cover"
            style={layer ? undefined : { objectPosition: `${anchorX * 100}% ${anchorY * 100}%` }}
          />
        </div>
      </div>

      {tagBox && (
            <svg
              viewBox={`${TAG.x} ${TAG.y} ${TAG.width} ${TAG.height}`}
              overflow="visible"
              style={{
                ...tagBox,
                transform: `rotate(${TAG.angle}deg)`,
                transformOrigin: "50% 50%",
                // The layer sits at the zoomed position, so show it only as
                // the camera arrives; drop it at once when zooming out.
                transitionDelay: active && animating ? `${ZOOM_MS - 250}ms` : "0ms",
              }}
              className={`transition-opacity ${active ? "opacity-100 duration-300" : "opacity-0 duration-150"}`}
              role={active ? "img" : undefined}
              aria-label={active ? `Din Dots med navnet ${name}` : undefined}
              aria-hidden={active ? undefined : true}
            >
              <defs>
                <clipPath id="dots-photo-tag">
                  <path d={TAG_PATH} />
                </clipPath>
                {/* Light from the top, like the photo. */}
                <linearGradient id="dots-photo-light" x1="0" y1="0" x2="0.25" y2="1">
                  <stop offset="0" stopColor="#fff" stopOpacity="0.35" />
                  <stop offset="0.45" stopColor="#fff" stopOpacity="0" />
                  <stop offset="1" stopColor="#000" stopOpacity="0.16" />
                </linearGradient>
                <filter id="dots-photo-emboss" x="-10%" y="-10%" width="120%" height="120%">
                  <feDropShadow dx="0.5" dy="0.8" stdDeviation="0.45" floodColor="#000" floodOpacity="0.28" />
                </filter>
              </defs>

              <g clipPath="url(#dots-photo-tag)">
                <rect x={TAG.x} y={TAG.y} width={TAG.width} height={TAG.height} fill={mainHex} />
                <text
                  x={TAG_CX + TEXT_SHIFT}
                  y={TAG_CY}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fill={secondaryHex}
                  fontSize={fontSize}
                  fontWeight="bold"
                  style={{ fontFamily: "var(--font-display)" }}
                  filter="url(#dots-photo-emboss)"
                >
                  {name}
                </text>
                <rect
                  x={TAG.x}
                  y={TAG.y}
                  width={TAG.width}
                  height={TAG.height}
                  fill="url(#dots-photo-light)"
                  style={{ mixBlendMode: "soft-light" }}
                />
              </g>

              {/* Edge, so the tag reads as a solid object on the fabric. */}
              <path
                d={TAG_PATH}
                fill="none"
                stroke="#000"
                strokeOpacity="0.18"
                strokeWidth="1"
                vectorEffect="non-scaling-stroke"
              />
            </svg>
      )}
    </div>
  );
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}
