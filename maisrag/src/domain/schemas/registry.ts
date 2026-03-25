import { z } from 'zod';

export const RegistryEntrySchema = z.object({
  name: z.string().min(1),
  path: z.string().min(1),
  index: z.string().min(1),
  registered_at: z.string(),
  active: z.boolean(),
});

export const RegistrySchema = z.object({
  registrations: z.array(RegistryEntrySchema),
});

export type RegistryEntry = z.infer<typeof RegistryEntrySchema>;
export type Registry = z.infer<typeof RegistrySchema>;
