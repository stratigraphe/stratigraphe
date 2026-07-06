import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const status = z.enum(['fragment', 'en-restauration', 'restaure']);

const fouilles = defineCollection({
  loader: glob({ base: './src/content/fouilles', pattern: '**/*.{md,mdoc}' }),
  schema: z.object({
    title: z.string(),
    date: z.coerce.date(),
    status: status.default('fragment'),
    summary: z.string(),
    concepts: z.array(z.string()).default([]),
  }),
});

const capsules = defineCollection({
  loader: glob({ base: './src/content/capsules', pattern: '**/*.{md,mdoc}' }),
  schema: z.object({
    title: z.string(),
    date: z.coerce.date(),
    status: status.default('en-restauration'),
    summary: z.string(),
    prerequisites: z.array(z.string()).default([]),
    objectives: z.array(z.string()).default([]),
    outcomes: z.array(z.string()).default([]),
    concepts: z.array(z.string()).default([]),
  }),
});

const expeditions = defineCollection({
  loader: glob({ base: './src/content/expeditions', pattern: '**/*.{md,mdoc}' }),
  schema: z.object({
    title: z.string(),
    date: z.coerce.date(),
    status: status.default('en-restauration'),
    summary: z.string(),
    capsules: z.array(z.string()).default([]),
    concepts: z.array(z.string()).default([]),
  }),
});

export const collections = { fouilles, capsules, expeditions };
