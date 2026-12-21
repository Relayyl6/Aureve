import { z } from "zod";
import { DesignStateSchema } from "@/lib/configurator/schema";

export const designCreateSchema = z
  .object({
    state: DesignStateSchema,
    title: z.string().trim().max(80).optional(),
  })
  .strict();

export const designPatchSchema = z
  .object({
    state: DesignStateSchema,
    title: z.string().trim().max(80).optional(),
  })
  .strict();
