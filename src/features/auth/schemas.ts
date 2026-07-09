import { z } from 'zod';

export const loginSchema = z.object({
  email: z.string().trim().email('Enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

export type LoginFormValues = z.infer<typeof loginSchema>;

export const signUpSchema = loginSchema.extend({
  fullName: z.string().trim().min(2, 'Enter your full name'),
  role: z.enum(['coach', 'student']),
});

export type SignUpFormValues = z.infer<typeof signUpSchema>;
