import { defineCollection } from "astro:content";
import { file } from "astro/loaders";
import { z } from "astro/zod";

const faq = defineCollection({
  loader: file("src/data/faq.json"),
  schema: z.object({
    id: z.string().min(1),
    question: z.string().min(1),
    answer: z.string().min(1),
    order: z.number().int().nonnegative().default(0),
    locale: z.enum(["de-DE", "en-US"]).default("de-DE"),
  }),
});

export const collections = { faq };
