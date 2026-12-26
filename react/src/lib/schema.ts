import { z } from 'zod';
import type { PageContent } from '../content/types';
export const pageSchema = z.object({
  slug: z.string().min(1), title: z.string().min(1), h1: z.string().min(1), description: z.string(),
  blocks: z.array(z.object({ id: z.string().min(1), type: z.string().min(1), html: z.string(), locked: z.boolean() })).min(1),
  media: z.array(z.object({ src: z.string().min(1), alt: z.string() })),
});
export function validatePage(page: PageContent): string[] {
  const result = pageSchema.safeParse(page);
  return result.success ? [] : result.error.issues.map((issue) => `${issue.path.join('.')}: ${issue.message}`);
}
