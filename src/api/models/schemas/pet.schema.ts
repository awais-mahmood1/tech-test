import { z } from 'zod';

export const CategorySchema = z
  .object({
    id: z.number().optional(),
    name: z.string().optional(),
  })
  .passthrough();

export const TagSchema = z
  .object({
    id: z.number().optional(),
    name: z.string().optional(),
  })
  .passthrough();

export const PetStatusSchema = z.enum(['available', 'pending', 'sold']);

export const PetSchema = z
  .object({
    id: z.number(),
    category: CategorySchema.optional(),
    name: z.string(),
    photoUrls: z.array(z.string()),
    tags: z.array(TagSchema).optional(),
    status: PetStatusSchema.optional(),
  })
  .passthrough();

export const PetArraySchema = z.array(PetSchema);

export const ApiResponseSchema = z
  .object({
    code: z.number().optional(),
    type: z.string().optional(),
    message: z.string().optional(),
  })
  .passthrough();

export function describeSchemaFailure(error: z.ZodError): string {
  return error.issues
    .map((issue) => `  - ${issue.path.join('.') || '<root>'}: ${issue.message}`)
    .join('\n');
}
