import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo/metadata";
import { DesignsClient } from "./DesignsClient";

export const metadata: Metadata = buildPageMetadata({
  title: "Design Line — Saved & Curated Rooms",
  description:
    "Browse your saved 3D studio configurations on the hanging clothesline rail and explore ten bespoke aesthetic directions.",
  path: "/designs",
});

export default function DesignsPage() {
  return <DesignsClient />;
}
