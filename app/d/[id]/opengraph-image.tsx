import { ImageResponse } from "next/og";
import { colors } from "@/lib/design-tokens";
import { siteConfig } from "@/lib/site-config";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/**
 * Dynamic OG image for a shared room design (SEO.md §3, §12).
 * Carries zero personal data.
 */
export default async function DesignOpenGraphImage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: colors.burgundy950,
          color: colors.ivory50,
          padding: "72px",
          border: `2px solid ${colors.gold400}`,
        }}
      >
        <div style={{ fontSize: 22, letterSpacing: "0.24em", color: colors.gold300 }}>
          {siteConfig.brandDisplay} · {siteConfig.descriptor.toUpperCase()}
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div style={{ fontSize: 56, lineHeight: 1.08 }}>A Room Design</div>
          <div style={{ fontSize: 24, color: colors.ivory100 }}>
            Abuja Living Room · Reference {id}
          </div>
        </div>

        <div style={{ fontSize: 20, color: colors.gold400 }}>{siteConfig.tagline}</div>
      </div>
    ),
    size,
  );
}
