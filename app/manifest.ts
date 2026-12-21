import type { MetadataRoute } from "next";
import { siteConfig } from "@/lib/site-config";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: siteConfig.companyName,
    short_name: siteConfig.brandDisplay,
    description: `${siteConfig.philosophy} ${siteConfig.coreMessage}`,
    start_url: "/",
    display: "standalone",
    background_color: "#FAF7F2",
    theme_color: "#4A0E1E",
  };
}
