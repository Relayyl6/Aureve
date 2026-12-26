import { z } from "zod";

export const enquiryRoomBriefSchema = z
  .object({
    headline: z.string().trim().min(1).max(160),
    narrative: z.string().trim().min(10).max(1800),
    teamHighlights: z.array(z.string().trim().min(1).max(200)).max(8).optional(),
    source: z.enum(["ai", "studio-spec"]),
    dimsLabel: z.string().trim().max(80).optional(),
    snapshotCount: z.number().int().min(0).max(100).optional(),
    captureKind: z.enum(["full-sweep", "single-angle"]).optional(),
  })
  .strict();

export const enquiryPreviewImageSchema = z
  .object({
    label: z.string().trim().min(1).max(80),
    dataUrl: z
      .string()
      .min(24)
      .max(450_000)
      .refine((v) => /^data:image\/(jpeg|jpg|png|webp);base64,/i.test(v), {
        message: "Preview image must be a base64 image data URL.",
      }),
  })
  .strict();

export const enquiryPackImageSchema = z
  .object({
    label: z.string().trim().min(1).max(80),
    dataUrl: z
      .string()
      .min(24)
      .max(180_000)
      .refine((v) => /^data:image\/(jpeg|jpg|png|webp);base64,/i.test(v), {
        message: "Pack image must be a base64 image data URL.",
      }),
  })
  .strict();

export const enquiryCustomArtworkSchema = z
  .object({
    label: z.string().trim().min(1).max(80).default("Client Uploaded Artwork"),
    src: z
      .string()
      .min(1)
      .max(550_000)
      .refine(
        (v) =>
          /^data:image\/(jpeg|jpg|png|webp);base64,/i.test(v) ||
          /^\/images\//i.test(v) ||
          /^https:\/\//i.test(v),
        {
          message: "Custom artwork must be a valid image data URL, gallery path, or HTTPS link.",
        },
      ),
  })
  .strict();

export const enquiryStudioSpecSchema = z
  .object({
    roomName: z.string().trim().max(80).optional(),
    houseType: z.string().trim().max(80).optional(),
    dimsLabel: z.string().trim().max(90).optional(),
    customPolygon: z
      .array(
        z
          .object({
            xM: z.number().finite().min(-30).max(30),
            zM: z.number().finite().min(-30).max(30),
          })
          .strict(),
      )
      .min(3)
      .max(24)
      .optional(),
    themeName: z.string().trim().max(100).optional(),
    mode: z.enum(["owner", "renter"]).optional(),
    lightingLabel: z.string().trim().max(60).optional(),
    lightingDetail: z.string().trim().max(180).optional(),
    choiceCount: z.number().int().min(0).max(200).optional(),
    preferences: z.array(z.string().trim().min(1).max(80)).max(12).optional(),
    highlights: z
      .array(
        z
          .object({
            label: z.string().trim().min(1).max(60),
            value: z.string().trim().min(1).max(140),
            swatchHex: z.string().trim().max(16).optional(),
          })
          .strict(),
      )
      .max(16)
      .optional(),
    surfaces: z
      .array(
        z
          .object({
            surface: z.string().trim().min(1).max(50),
            material: z.string().trim().min(1).max(120),
            colorHex: z.string().trim().max(16).optional(),
            pattern: z.string().trim().max(50).optional(),
          })
          .strict(),
      )
      .max(8)
      .optional(),
    openings: z
      .array(
        z
          .object({
            kind: z.string().trim().min(1).max(30),
            wall: z.string().trim().min(1).max(30),
            sizeLabel: z.string().trim().min(1).max(60),
          })
          .strict(),
      )
      .max(12)
      .optional(),
    placedElements: z
      .array(
        z
          .object({
            label: z.string().trim().min(1).max(100),
            category: z.string().trim().min(1).max(50),
            zone: z.string().trim().min(1).max(60),
            facing: z.string().trim().min(1).max(60),
            dimsLabel: z.string().trim().min(1).max(50),
            finishSummary: z.string().trim().max(180),
            isCustomAi: z.boolean().optional(),
            hasCustomArt: z.boolean().optional(),
          })
          .strict(),
      )
      .max(45)
      .optional(),
    changesMade: z
      .array(
        z
          .object({
            item: z.string().trim().min(1).max(100),
            area: z.string().trim().min(1).max(60),
            detail: z.string().trim().min(1).max(180),
          })
          .strict(),
      )
      .max(40)
      .optional(),
    captureBreakdown: z
      .object({
        totalViews: z.number().int().min(0).max(100),
        categories: z.string().trim().max(200),
        viewLabels: z.array(z.string().trim().min(1).max(70)).max(60),
      })
      .strict()
      .optional(),
    studioNotes: z.string().trim().max(1200).optional(),
  })
  .strict();

export const enquiryInquiryContextSchema = z
  .object({
    kind: z.enum(["lookbook", "gallery"]),
    title: z.string().trim().min(1).max(140),
    subtitle: z.string().trim().max(160).optional(),
    badge: z.string().trim().max(80).optional(),
    imageSrc: z
      .string()
      .trim()
      .max(1000)
      .refine((v) => /^(\/|https:\/\/)/i.test(v), {
        message: "Inquiry image path must be a relative path or HTTPS URL.",
      })
      .optional(),
    description: z.string().trim().max(600).optional(),
    materials: z.string().trim().max(260).optional(),
    lighting: z.string().trim().max(260).optional(),
    dimensions: z.string().trim().max(100).optional(),
    artist: z.string().trim().max(120).optional(),
    year: z.string().trim().max(20).optional(),
    themeId: z.string().trim().max(60).optional(),
    swatches: z
      .array(
        z
          .object({
            hex: z.string().trim().max(16),
            name: z.string().trim().max(60),
          })
          .strict(),
      )
      .max(6)
      .optional(),
    sourceUrl: z.string().trim().max(240).optional(),
  })
  .strict();

export const enquirySchema = z
  .object({
    name: z.string().trim().min(2).max(100),
    email: z.string().trim().email().max(200),
    phone: z.string().trim().max(30).optional(),
    whatsappOk: z.boolean().optional(),
    propertyType: z
      .enum(["apartment", "house", "villa", "office", "shop", "other"])
      .optional(),
    ownership: z.enum(["own", "rent", "unsure"]).optional(),
    city: z.string().trim().max(80).optional(),
    service: z.string().trim().max(80).optional(),
    message: z.string().trim().min(10).max(4000),
    preferredTime: z.string().max(80).optional(),
    lifestyleText: z.string().trim().max(280).optional(),
    designId: z
      .string()
      .regex(/^[0-9A-HJKMNP-TV-Z]{20}$/)
      .optional(),
    roomBrief: enquiryRoomBriefSchema.optional(),
    studioSpec: enquiryStudioSpecSchema.optional(),
    previewImages: z.array(enquiryPreviewImageSchema).max(6).optional(),
    packImages: z.array(enquiryPackImageSchema).max(48).optional(),
    customArtwork: enquiryCustomArtworkSchema.optional(),
    inquiryContext: enquiryInquiryContextSchema.optional(),
    consent: z.literal(true),
    website: z.string().max(0).optional(),
    turnstileToken: z.string().min(1),
  })
  .strict();

export type EnquiryInput = z.infer<typeof enquirySchema>;
