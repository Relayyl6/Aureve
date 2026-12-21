import { z } from "zod";

export const itemUpdateSchema = z
  .object({
    description: z.string().trim().max(500).nullable().optional(),
    reversibility: z.enum(["removable", "landlord-approval", "permanent"]).optional(),
    themeTags: z
      .array(z.enum(["japandi", "luxury", "music", "travel", "film", "art"]))
      .optional(),
    status: z.enum(["draft", "published", "hidden"]).optional(),
    familyId: z.string().nullable().optional(),
  })
  .strict();

export const publishItemGuard = z.object({
  reversibility: z.enum(["removable", "landlord-approval", "permanent"]),
  modelAssetId: z.string().min(1),
  verifiedAt: z.string().min(1),
  commercialUseOk: z.literal(true),
});
