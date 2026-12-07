import { z } from 'zod';

export const idParamsSchema = z.object({ id: z.string().min(1) });

export const applicationDocumentParamsSchema = z.object({
  id: z.string().min(1),
  docId: z.string().min(1),
});

export const referenceParamsSchema = z.object({ reference: z.string().trim().min(1) });
