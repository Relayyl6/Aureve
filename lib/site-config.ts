/**
 * Fixed brand & studio configuration.
 * Provenance: CONTENT.md §2, OPEN-QUESTIONS.md Q1-Q6.
 * Unconfirmed contact details and social handles MUST remain null so UI renders nothing.
 */
export const siteConfig = {
  brandDisplay: "AURÉVE", // [CLIENT] logo wordmark
  brandSentence: "Auréve", // [CLIENT-derived] sentence case
  companyName: "Auréve Studio", // [CLIENT] brief
  descriptor: "Interiors", // [CLIENT] logo; DECISIONS D-10 pending
  tagline: "The Art of Living Beautifully.", // [CLIENT] logo
  coreMessage: "Your space. Your story. Your experience.", // [CLIENT]
  philosophy: "We design the feeling of home.", // [CLIENT]
  city: "Abuja", // [CLIENT]
  country: "Nigeria", // [CLIENT]
  slugBrand: "aureve", // [DEV] ASCII for domains and handles (D-10)
  ownerName: null as string | null, // OPEN-QUESTIONS Q1
  email: null as string | null, // OPEN-QUESTIONS Q2
  phoneDisplay: null as string | null, // OPEN-QUESTIONS Q2
  whatsappE164: null as string | null, // OPEN-QUESTIONS Q2
  address: null as string | null, // OPEN-QUESTIONS Q2
  mapsPlaceId: null as string | null, // OPEN-QUESTIONS Q2
  socials: {
    instagram: null as string | null,
    facebook: null as string | null,
    tiktok: null as string | null,
    pinterest: null as string | null,
    linkedin: null as string | null,
    x: null as string | null,
  }, // OPEN-QUESTIONS Q3
  siteUrl: process.env.NEXT_PUBLIC_SITE_URL ?? null, // OPEN-QUESTIONS Q4
  trademarkSymbol: false, // OPEN-QUESTIONS Q6: no ™/® until confirmed
} as const;

export type SiteConfig = typeof siteConfig;
