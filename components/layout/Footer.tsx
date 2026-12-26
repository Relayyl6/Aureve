import type { CSSProperties } from "react";
import Link from "next/link";
import { copy } from "@/lib/copy";
import { siteConfig } from "@/lib/site-config";

type EmberSpark = {
  cx: number;
  cy: number;
  r: number;
  fill: "#FFF8EB" | "#F2C97D" | "#E5983F";
  duration: number;
  delay: number;
  driftX: number;
  peakOpacity: number;
};

const LEGAL_LINKS = [
  { label: "Art Gallery", href: "/gallery" },
  { label: copy.footer.privacyLabel, href: "/privacy" },
  { label: copy.footer.termsLabel, href: "/terms" },
  { label: "Credits", href: "/credits" },
] as const;

/**
 * Deterministic rising ember sparks fanning upward from the hearth flame
 * (pure SSR, zero Math.random).
 */
function buildEmbers(count: number): readonly EmberSpark[] {
  const embers: EmberSpark[] = [];
  let seed = 48271;

  const nextUnit = (): number => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < count; i += 1) {
    const u1 = nextUnit();
    const u2 = nextUnit();
    const u3 = nextUnit();
    const u4 = nextUnit();

    // Concentrate embers over the central & flanking flame tongues
    const band = i % 4;
    let centerX = 720;
    let halfSpread = 210;
    if (band === 1) {
      centerX = 520;
      halfSpread = 140;
    } else if (band === 2) {
      centerX = 920;
      halfSpread = 140;
    } else if (band === 3) {
      centerX = 720;
      halfSpread = 330;
    }

    const cx = Math.min(1300, Math.max(140, centerX + (u1 + u2 - 1) * halfSpread));
    const cy = 225 + u3 * 165;
    const r = 0.9 + u4 * 1.5;
    const duration = 3.2 + u1 * 3.1;
    const delay = -(u2 * duration);
    const driftX = (u3 - 0.5) * 34;
    const peakOpacity = 0.45 + u4 * 0.42;

    embers.push({
      cx: Math.round(cx * 10) / 10,
      cy: Math.round(cy * 10) / 10,
      r: Math.round(r * 100) / 100,
      fill: i % 3 === 0 ? "#FFF8EB" : i % 3 === 1 ? "#F2C97D" : "#E5983F",
      duration: Math.round(duration * 100) / 100,
      delay: Math.round(delay * 100) / 100,
      driftX: Math.round(driftX * 10) / 10,
      peakOpacity: Math.round(peakOpacity * 100) / 100,
    });
  }

  return embers;
}

const EMBER_SPARKS = buildEmbers(38);

/**
 * Compact global footer with organic swaying animated hearth flames rising out
 * of the top edge. Pure Server Component (zero client JS).
 * Light mode: reflective frosted alabaster glass; Dark mode: deep plum-burgundy.
 */
export function Footer() {
  const year = new Date().getFullYear();

  return (
    <div className="relative overflow-visible bg-[#FAF9F6] px-2 pt-8 pb-2 transition-colors duration-300 sm:px-4 sm:pt-10 sm:pb-4 [[data-appearance=burgundy]_&]:bg-[#14050A]">
      <footer
        className="glass-surface relative mx-auto max-w-[1440px] overflow-visible rounded-[28px] border border-white/85 bg-[linear-gradient(155deg,rgba(255,255,255,0.78)_0%,rgba(250,245,236,0.66)_50%,rgba(241,231,214,0.78)_100%)] text-[#2A0C16] shadow-[0_20px_56px_-24px_rgba(42,12,22,0.18),inset_0_1.5px_0_rgba(255,255,255,0.95),inset_0_-1px_0_rgba(200,155,84,0.28)] backdrop-blur-xl transition-colors duration-300 sm:rounded-[36px] [[data-appearance=burgundy]_&]:border-[#C89B54]/22 [[data-appearance=burgundy]_&]:bg-[#14050A] [[data-appearance=burgundy]_&]:bg-none [[data-appearance=burgundy]_&]:text-[#FAF9F6] [[data-appearance=burgundy]_&]:shadow-[0_24px_64px_-24px_rgba(0,0,0,0.68),inset_0_1px_0_rgba(232,201,143,0.18)]"
      >
        {/* Crisp reflective glass top specular edge */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-8 top-0 z-[5] h-px bg-gradient-to-r from-transparent via-white to-transparent opacity-90 [[data-appearance=burgundy]_&]:via-[#E8C98F]/45"
        />

        {/* Clipped frosted hearth base glow inside rounded corners */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[1] overflow-hidden rounded-[28px] sm:rounded-[36px]"
        >
          <div
            className="absolute inset-0 opacity-80 [[data-appearance=burgundy]_&]:opacity-95"
            style={{
              background:
                "radial-gradient(ellipse 72% 76% at 50% 108%, rgba(255,244,218,0.52) 0%, rgba(232,186,108,0.3) 38%, rgba(196,118,44,0.12) 68%, transparent 100%)",
            }}
          />
          <div
            className="absolute inset-0 opacity-55 [[data-appearance=burgundy]_&]:opacity-0"
            style={{
              background:
                "linear-gradient(125deg, rgba(255,255,255,0.58) 0%, rgba(255,255,255,0.08) 38%, transparent 62%, rgba(255,248,236,0.34) 100%)",
            }}
          />
        </div>

        {/* Organic Swaying & Flickering Flame Tongues + Rising Embers extending above footer top */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 -top-24 bottom-0 z-[2] select-none overflow-visible sm:-top-32"
        >
          <svg
            viewBox="0 0 1440 420"
            preserveAspectRatio="xMidYMax slice"
            className="relative h-full w-full overflow-visible opacity-80 [[data-appearance=burgundy]_&]:opacity-95"
          >
            <defs>
              <style>{`
                .aureve-fire-aura {
                  transform-box: fill-box;
                  transform-origin: 50% 100%;
                  animation: aureveFooterAura 5.8s ease-in-out infinite;
                }
                .aureve-fire-sway-1 {
                  transform-box: fill-box;
                  transform-origin: 50% 100%;
                  animation: aureveFooterSway1 4.6s ease-in-out infinite;
                }
                .aureve-fire-sway-2 {
                  transform-box: fill-box;
                  transform-origin: 50% 100%;
                  animation: aureveFooterSway2 3.8s ease-in-out infinite;
                }
                .aureve-fire-sway-3 {
                  transform-box: fill-box;
                  transform-origin: 50% 100%;
                  animation: aureveFooterSway3 2.9s ease-in-out infinite;
                }
                .aureve-fire-ember {
                  animation-name: aureveFooterEmber;
                  animation-timing-function: ease-out;
                  animation-iteration-count: infinite;
                }
                @keyframes aureveFooterAura {
                  0%, 100% { transform: scaleY(0.97) scaleX(1) skewX(-1deg); opacity: 0.72; }
                  50% { transform: scaleY(1.06) scaleX(1.03) skewX(1.2deg); opacity: 0.92; }
                }
                @keyframes aureveFooterSway1 {
                  0%, 100% { transform: translateY(2px) scaleY(0.95) scaleX(1) skewX(-2.2deg); opacity: 0.86; }
                  28% { transform: translateY(-6px) scaleY(1.06) scaleX(0.96) skewX(2.4deg); opacity: 1; }
                  62% { transform: translateY(-2px) scaleY(1.01) scaleX(1.03) skewX(-1.8deg); opacity: 0.9; }
                  82% { transform: translateY(-7px) scaleY(1.08) scaleX(0.97) skewX(1.5deg); opacity: 0.96; }
                }
                @keyframes aureveFooterSway2 {
                  0%, 100% { transform: translateY(0) scaleY(1.02) skewX(2.6deg); opacity: 0.78; }
                  38% { transform: translateY(-7px) scaleY(1.09) skewX(-2.8deg); opacity: 0.96; }
                  70% { transform: translateY(3px) scaleY(0.93) skewX(1.8deg); opacity: 0.72; }
                }
                @keyframes aureveFooterSway3 {
                  0%, 100% { transform: translateY(1px) scaleY(0.96) scaleX(0.98) skewX(-1.5deg); opacity: 0.82; }
                  45% { transform: translateY(-8px) scaleY(1.1) scaleX(1.04) skewX(2.5deg); opacity: 1; }
                  75% { transform: translateY(-1px) scaleY(0.98) scaleX(0.96) skewX(-2deg); opacity: 0.86; }
                }
                @keyframes aureveFooterEmber {
                  0% { transform: translate(0px, 16px) scale(0.75); opacity: 0; }
                  18% { opacity: var(--ember-opacity, 0.75); }
                  72% { opacity: var(--ember-opacity, 0.55); }
                  100% { transform: translate(var(--ember-drift, 10px), -145px) scale(0.35); opacity: 0; }
                }
                @media (prefers-reduced-motion: reduce) {
                  .aureve-fire-aura,
                  .aureve-fire-sway-1,
                  .aureve-fire-sway-2,
                  .aureve-fire-sway-3,
                  .aureve-fire-ember {
                    animation: none !important;
                  }
                }
              `}</style>

              <linearGradient id="aureve-flame-outer" x1="0.5" y1="1" x2="0.5" y2="0">
                <stop offset="0%" stopColor="#F4C77B" stopOpacity="0.62" />
                <stop offset="34%" stopColor="#DF923B" stopOpacity="0.42" />
                <stop offset="72%" stopColor="#B8561F" stopOpacity="0.16" />
                <stop offset="100%" stopColor="#B8561F" stopOpacity="0" />
              </linearGradient>

              <linearGradient id="aureve-flame-mid" x1="0.5" y1="1" x2="0.5" y2="0">
                <stop offset="0%" stopColor="#FFF4DC" stopOpacity="0.88" />
                <stop offset="30%" stopColor="#F0BC67" stopOpacity="0.62" />
                <stop offset="68%" stopColor="#D17629" stopOpacity="0.24" />
                <stop offset="100%" stopColor="#B4531E" stopOpacity="0" />
              </linearGradient>

              <linearGradient id="aureve-flame-core" x1="0.5" y1="1" x2="0.5" y2="0">
                <stop offset="0%" stopColor="#FFFDF7" stopOpacity="0.95" />
                <stop offset="36%" stopColor="#FCE1A6" stopOpacity="0.68" />
                <stop offset="78%" stopColor="#E69B42" stopOpacity="0.22" />
                <stop offset="100%" stopColor="#E69B42" stopOpacity="0" />
              </linearGradient>

              <filter id="aureve-fire-blur-soft" x="-20%" y="-20%" width="140%" height="140%">
                <feGaussianBlur stdDeviation="22" />
              </filter>
              <filter id="aureve-fire-blur-mid" x="-15%" y="-15%" width="130%" height="130%">
                <feGaussianBlur stdDeviation="8.5" />
              </filter>
              <filter id="aureve-fire-blur-crisp" x="-10%" y="-10%" width="120%" height="120%">
                <feGaussianBlur stdDeviation="3.5" />
              </filter>
            </defs>

            {/* Ambient golden-amber heat halo rising above top rim */}
            <g filter="url(#aureve-fire-blur-soft)" className="aureve-fire-aura">
              <path
                d="M230 420 C340 345 410 225 495 148 C560 205 605 268 638 250 C678 162 695 72 722 18 C754 78 776 168 815 245 C854 222 895 152 958 130 C1038 212 1110 342 1215 420 Z"
                fill="url(#aureve-flame-outer)"
              />
            </g>

            {/* Flanking organic S-wave flame tongues */}
            <g filter="url(#aureve-fire-blur-mid)">
              <path
                className="aureve-fire-sway-2"
                d="M360 420 C402 332 456 266 472 192 C486 130 462 104 494 74 C526 118 552 178 558 246 C566 318 602 372 642 420 Z"
                fill="url(#aureve-flame-outer)"
              />
              <path
                className="aureve-fire-sway-2"
                style={{ animationDelay: "-1.7s" }}
                d="M800 420 C844 366 882 310 890 242 C898 176 928 118 958 80 C986 112 964 146 978 202 C994 268 1042 334 1086 420 Z"
                fill="url(#aureve-flame-outer)"
              />
            </g>

            {/* Inner licking shoulder tongues */}
            <g filter="url(#aureve-fire-blur-mid)">
              <path
                className="aureve-fire-sway-1"
                style={{ animationDelay: "-0.9s" }}
                d="M498 420 C538 334 574 264 590 184 C604 114 584 82 612 46 C648 92 672 162 676 238 C680 314 704 374 736 420 Z"
                fill="url(#aureve-flame-mid)"
              />
              <path
                className="aureve-fire-sway-3"
                style={{ animationDelay: "-1.3s" }}
                d="M706 420 C738 370 766 308 774 234 C782 158 806 94 840 52 C868 88 846 126 862 192 C878 266 912 338 948 420 Z"
                fill="url(#aureve-flame-mid)"
              />
            </g>

            {/* Tall central sinuous cathedral flame spire */}
            <g filter="url(#aureve-fire-blur-crisp)">
              <path
                className="aureve-fire-sway-1"
                d="M578 420 C622 334 666 250 688 158 C706 86 694 50 722 14 C756 58 750 112 768 176 C790 256 824 338 866 420 Z"
                fill="url(#aureve-flame-mid)"
              />
              <path
                className="aureve-fire-sway-3"
                d="M642 420 C670 348 696 276 708 198 C718 140 708 118 724 88 C744 124 742 166 754 220 C768 286 786 354 812 420 Z"
                fill="url(#aureve-flame-core)"
                opacity="0.88"
              />
            </g>

            {/* Rising luminous ember sparks */}
            <g>
              {EMBER_SPARKS.map((ember, idx) => (
                <circle
                  key={idx}
                  cx={ember.cx}
                  cy={ember.cy}
                  r={ember.r}
                  fill={ember.fill}
                  className="aureve-fire-ember"
                  style={
                    {
                      animationDuration: `${ember.duration}s`,
                      animationDelay: `${ember.delay}s`,
                      "--ember-drift": `${ember.driftX}px`,
                      "--ember-opacity": ember.peakOpacity,
                    } as CSSProperties
                  }
                />
              ))}
            </g>
          </svg>
        </div>

        {/* Compact Legal + Attribution & Metadata Rows */}
        <div className="relative z-10 mx-auto max-w-[1360px] px-5 pt-5 pb-2 sm:px-10 sm:pt-6 sm:pb-3">
          {/* Row 1: Legal links + ↑ 3D Gallery return trigger */}
          <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 text-xs">
            <nav aria-label="Legal and credits" className="flex flex-wrap items-center gap-x-5 gap-y-1">
              {LEGAL_LINKS.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="font-medium text-[#2A0C16]/85 transition-colors hover:text-[#7A4E1A] [[data-appearance=burgundy]_&]:text-[#FAF9F6]/82 [[data-appearance=burgundy]_&]:hover:text-[#E6C282]"
                >
                  {item.label}
                </Link>
              ))}
            </nav>

            <a
              href="/#gallery"
              aria-label="Return to 3D Gallery"
              className="inline-flex min-h-[34px] items-center gap-1.5 rounded-full border border-[#2A0C16]/16 bg-white/70 px-3.5 py-1 font-mono text-[10px] tracking-[0.14em] uppercase text-[#2A0C16] shadow-xs backdrop-blur-md transition-colors hover:bg-[#4A0E1E] hover:text-[#FAF9F6] [[data-appearance=burgundy]_&]:border-[#E8C98F]/35 [[data-appearance=burgundy]_&]:bg-[#2A0C16]/75 [[data-appearance=burgundy]_&]:text-[#E8C98F] [[data-appearance=burgundy]_&]:hover:bg-[#E8C98F] [[data-appearance=burgundy]_&]:hover:text-[#16050B]"
            >
              ↑ 3D Gallery
            </a>
          </div>

          <div
            aria-hidden="true"
            className="my-3 h-px w-full bg-gradient-to-r from-[#2A0C16]/12 via-[#B5893D]/35 to-[#2A0C16]/12 [[data-appearance=burgundy]_&]:from-[#C89B54]/10 [[data-appearance=burgundy]_&]:via-[#E8C98F]/35 [[data-appearance=burgundy]_&]:to-[#C89B54]/10"
          />

          {/* Row 2: Refined Architectural Colophon — Copyright · Studio Location · Maker Signature */}
          <div className="flex flex-col items-center gap-2.5 text-center text-[11.5px] sm:flex-row sm:items-center sm:justify-between sm:text-left">
            <div className="flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 text-[#4E343D] sm:justify-start [[data-appearance=burgundy]_&]:text-[#FAF9F6]/68">
              <span className="font-medium text-[#2A0C16]/90 [[data-appearance=burgundy]_&]:text-[#FAF9F6]/88">
                © {year} {copy.footer.legalPrefix}
              </span>
              <span aria-hidden="true" className="text-[#B5893D] [[data-appearance=burgundy]_&]:text-[#E8C98F]/60">
                ·
              </span>
              <span>
                {siteConfig.city}, {siteConfig.country}
              </span>
              <span aria-hidden="true" className="hidden text-[#B5893D] sm:inline [[data-appearance=burgundy]_&]:text-[#E8C98F]/60">
                ·
              </span>
              <span className="hidden tracking-[0.06em] uppercase text-[10px] text-[#6B4A54] sm:inline [[data-appearance=burgundy]_&]:text-[#E8C98F]/75">
                Bespoke Interiors
              </span>
            </div>

            <a
              href="https://wa.me/2349064982841?text=Hi%2C%20I%20saw%20the%20site%20you%20built%20for%20Aur%C3%A9ve%20Studio%20and%20I'd%20love%20to%20get%20one%20for%20my%20brand."
              target="_blank"
              rel="noopener noreferrer"
              className="group inline-flex w-fit items-center gap-2 rounded-full border border-[#2A0C16]/14 bg-white/55 px-3.5 py-1.5 text-[11px] backdrop-blur-md transition-all hover:border-[#8C6226]/55 hover:bg-white/85 [[data-appearance=burgundy]_&]:border-[#E8C98F]/25 [[data-appearance=burgundy]_&]:bg-[#2A0C16]/55 [[data-appearance=burgundy]_&]:hover:border-[#E8C98F]/55 [[data-appearance=burgundy]_&]:hover:bg-[#3A1120]/80"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-[#B5893D] transition-transform group-hover:scale-125 [[data-appearance=burgundy]_&]:bg-[#E8C98F]" aria-hidden="true" />
              <span className="font-medium text-[#2A0C16] [[data-appearance=burgundy]_&]:text-[#FAF9F6]">
                Made By Yemuel
              </span>
              <span aria-hidden="true" className="text-[#2A0C16]/35 [[data-appearance=burgundy]_&]:text-[#E8C98F]/45">
                —
              </span>
              <span className="font-mono text-[11px] font-medium tracking-tight text-[#7A4E1A] tabular-nums [[data-appearance=burgundy]_&]:text-[#E8C98F]">
                09064982841
              </span>
            </a>
          </div>
        </div>

        {/* Bottom Edge-to-Edge Monumental Wordmark (clipped cleanly at bottom edge) */}
        <div className="relative z-10 w-full overflow-hidden rounded-b-[28px] pt-2 sm:rounded-b-[36px] sm:pt-3">
          <p
            aria-hidden="true"
            className="font-display mx-auto w-full translate-y-[10%] select-none whitespace-nowrap text-center text-[clamp(2.5rem,11vw,10rem)] leading-[0.82] tracking-[-0.025em] text-[#2A0C16] transition-colors [[data-appearance=burgundy]_&]:text-[#FAF9F6]"
          >
            AURÉVE STUDIO
          </p>
        </div>
      </footer>
    </div>
  );
}
