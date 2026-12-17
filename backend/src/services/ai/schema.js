import { z } from 'zod';

export const optimizedListingZodSchema = z.object({
  title: z.string().min(1),
  item_highlights: z.string().min(1),
  bullets: z.array(z.string().min(1)).min(1),
  description: z.string().min(1),
  keywords: z.array(z.string().min(1)).min(1),
});

export const OPTIMIZED_LISTING_JSON_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['title', 'item_highlights', 'bullets', 'description', 'keywords'],
  properties: {
    title: {
      type: 'string',
      description: 'Optimized Amazon product title, at most 75 characters including spaces.',
    },
    item_highlights: {
      type: 'string',
      description: 'Comma-separated key attributes, at most 125 characters, not repeating the title.',
    },
    bullets: {
      type: 'array',
      description: '3 to 5 feature bullets, each under 255 characters, benefit first then supporting fact.',
      items: {
        type: 'string',
      },
    },
    description: {
      type: 'string',
      description: '2 to 4 short plain-text paragraphs under 2000 characters.',
    },
    keywords: {
      type: 'array',
      description: '3 to 5 high-intent search keyword phrases not already in the original listing.',
      items: {
        type: 'string',
      },
    },
  },
};
