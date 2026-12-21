import { ImageResponse } from "next/og";
import { colors } from "@/lib/design-tokens";
import { siteConfig } from "@/lib/site-config";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "AURÉVE STUDIO — Bespoke Interior Design & 3D Room Atelier in Abuja";

/**
 * Clean logo-forward social share preview card (1200x630) for OpenGraph & Twitter.
 */
export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          alignItems: "center",
          backgroundColor: "#23050D",
          color: colors.ivory50,
          padding: "56px 72px",
          position: "relative",
        }}
      >
        {/* Architectural double hairline perimeter border (explicit bounds for Satori ImageResponse) */}
        <div
          style={{
            position: "absolute",
            top: 22,
            left: 22,
            width: 1156,
            height: 586,
            border: "1.5px solid rgba(217, 165, 102, 0.52)",
            display: "flex",
          }}
        />
        <div
          style={{
            position: "absolute",
            top: 30,
            left: 30,
            width: 1140,
            height: 570,
            border: "0.75px solid rgba(217, 165, 102, 0.24)",
            display: "flex",
          }}
        />

        {/* Subtle geometric architectural crest lines */}
        <svg
          width="1200"
          height="630"
          viewBox="0 0 1200 630"
          style={{ position: "absolute", top: 0, left: 0 }}
        >
          <path
            d="M -40 480 C 260 320, 480 540, 760 280 C 940 120, 1090 150, 1240 60"
            fill="none"
            stroke="rgba(217, 165, 102, 0.16)"
            strokeWidth="1.5"
          />
          <path
            d="M -40 505 C 275 345, 495 565, 775 305 C 955 145, 1105 175, 1240 85"
            fill="none"
            stroke="rgba(217, 165, 102, 0.11)"
            strokeWidth="1.2"
          />
          <path
            d="M -40 530 C 290 370, 510 590, 790 330 C 970 170, 1120 200, 1240 110"
            fill="none"
            stroke="rgba(217, 165, 102, 0.08)"
            strokeWidth="1"
          />
        </svg>

        {/* Top studio bar */}
        <div
          style={{
            display: "flex",
            width: "100%",
            justifyContent: "space-between",
            alignItems: "center",
            fontSize: 16,
            letterSpacing: "0.28em",
            color: colors.gold300,
            textTransform: "uppercase",
          }}
        >
          <span>ABUJA · NIGERIA</span>
          <span>REAL-SCALE 3D INTERIOR ATELIER</span>
        </div>

        {/* Center authentic AURÉVE STUDIO brand crest */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: 18,
          }}
        >
          <div
            style={{
              fontSize: 112,
              fontWeight: 500,
              letterSpacing: "0.22em",
              color: "#DFBA81",
              lineHeight: 1,
              fontFamily: "Georgia, serif",
            }}
          >
            {siteConfig.brandDisplay}
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 22,
            }}
          >
            <div style={{ width: 92, height: 1.5, backgroundColor: "#D9A566", opacity: 0.72 }} />
            <div
              style={{
                fontSize: 22,
                letterSpacing: "0.42em",
                color: "#DFBA81",
                textTransform: "uppercase",
              }}
            >
              STUDIO
            </div>
            <div style={{ width: 92, height: 1.5, backgroundColor: "#D9A566", opacity: 0.72 }} />
          </div>
        </div>

        {/* Bottom brand signature */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 8,
          }}
        >
          <div style={{ fontSize: 24, fontStyle: "italic", color: "#FAF7F2", fontFamily: "Georgia, serif" }}>
            {siteConfig.tagline}
          </div>
          <div style={{ fontSize: 14, letterSpacing: "0.22em", color: "rgba(250, 247, 242, 0.65)", textTransform: "uppercase" }}>
            {siteConfig.philosophy}
          </div>
        </div>
      </div>
    ),
    size,
  );
}
