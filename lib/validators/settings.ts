import { z } from "zod";

export const settingsUpdateSchema = z
  .object({
    ownerName: z.string().trim().max(100).nullable().optional(),
    contactEmail: z.string().trim().email().max(200).nullable().optional(),
    phoneDisplay: z.string().trim().max(40).nullable().optional(),
    whatsappE164: z
      .string()
      .regex(/^\+[1-9]\d{6,14}$/)
      .nullable()
      .optional(),
    address: z.string().trim().max(300).nullable().optional(),
    acceptDesigns: z.boolean().optional(),
  })
  .strict();
