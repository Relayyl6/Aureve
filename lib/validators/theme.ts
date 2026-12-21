import { z } from "zod";
import { contrastRatio } from "@/lib/design-tokens";
import { colors } from "@/lib/design-tokens";

export const themeSchema = z
  .object({
    name: z.string().min(2).max(60),
    tagline: z.string().max(120).optional(),
    accentHex: z
      .string()
      .regex(/^#[0-9a-fA-F]{6}$/)
      .refine(
        (hex) => contrastRatio(hex, colors.ivory50) >= 3.0,
        "Theme accent must meet at least 3:1 UI contrast on ivory.",
      )
      .optional(),
    lightingPreset: z.enum(["daylight", "golden", "evening", "night"]),
  })
  .strict();
