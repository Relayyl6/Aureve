import { z } from "zod";

export const materialUpdateSchema = z
  .object({
    name: z.string().trim().min(2).max(80).optional(),
    status: z.enum(["draft", "published", "hidden"]).optional(),
    realSizeM: z.number().positive().optional(),
  })
  .strict();
