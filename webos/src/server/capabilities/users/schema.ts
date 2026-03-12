import { z } from 'zod';

export const CreateUserSchema = z.object({
  name: z.string().min(1, 'name is required').max(255, 'name must be less than 255 characters'),
  email: z.string().email('email must be a valid email format').max(255, 'email must be less than 255 characters'),
  age: z.number().int('age must be an integer').min(18, 'age must be at least 18'),
});

export type CreateUserRequest = z.infer<typeof CreateUserSchema>;

export interface User extends CreateUserRequest {
  id: string;
  created_at: string;
}
