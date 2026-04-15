import { z } from 'zod';

export const loginSchema = z.object({
  email: z.string().min(1, { message: "L'email est requis" }).email({ message: "Email invalide" }),
  password: z.string().min(1, { message: "Le mot de passe est requis" }).min(6, { message: "Le mot de passe doit contenir au moins 6 caractères" }),
  country_code: z.string().min(1, { message: "Le pays est requis" }),
});

export type LoginInput = z.infer<typeof loginSchema>;

export const registerSchema = z.object({
  email: z.string().min(1, { message: "L'email est requis" }).email({ message: "Email invalide" }),
  username: z.string().min(1, { message: "Le nom d'utilisateur est requis" }).min(3, { message: "Le nom d'utilisateur doit contenir au moins 3 caractères" }),
  first_name: z.string().min(1, { message: "Le prénom est requis" }).min(2, { message: "Le prénom doit contenir au moins 2 caractères" }),
  last_name: z.string().min(1, { message: "Le nom est requis" }).min(2, { message: "Le nom doit contenir au moins 2 caractères" }),
  password: z.string().min(6, { message: "Le mot de passe doit contenir au moins 6 caractères" }).optional().or(z.literal('')),
  password_confirmation: z.string().optional().or(z.literal('')),
  job_title: z.string().optional(),
  role_id: z.string().optional(),
}).refine((data) => data.password === data.password_confirmation, {
  message: "Les mots de passe ne correspondent pas",
  path: ["password_confirmation"],
});

export type RegisterInput = z.infer<typeof registerSchema>;

export const userFormSchema = z.object({
  email: z.string().min(1, { message: "L'email est requis" }).email({ message: "Email invalide" }),
  username: z.string().min(1, { message: "Le nom d'utilisateur est requis" }).min(3, { message: "Le nom d'utilisateur doit contenir au moins 3 caractères" }),
  first_name: z.string().min(1, { message: "Le prénom est requis" }).min(2, { message: "Le prénom doit contenir au moins 2 caractères" }),
  last_name: z.string().min(1, { message: "Le nom est requis" }).min(2, { message: "Le nom doit contenir au moins 2 caractères" }),
  password: z.string().min(6, { message: "Le mot de passe doit contenir au moins 6 caractères" }).optional().or(z.literal('')),
  password_confirmation: z.string().optional().or(z.literal('')),
  job_title: z.string().optional(),
  role_id: z.string().optional(),
}).refine((data) => data.password === data.password_confirmation, {
  message: "Les mots de passe ne correspondent pas",
  path: ["password_confirmation"],
});

export type UserFormInput = z.infer<typeof userFormSchema>;

export const roleFormSchema = z.object({
  name: z.string().min(1, { message: "Le nom est requis" }),
  permission_ids: z.array(z.string()).optional(),
});

export type RoleFormInput = z.infer<typeof roleFormSchema>;

export const permissionFormSchema = z.object({
  name: z.string().min(1, { message: "Le nom est requis" }),
  description: z.string().optional(),
});

export type PermissionFormInput = z.infer<typeof permissionFormSchema>;

export const corePermissionFormSchema = z.object({
  user_id: z.string().min(1, { message: "L'utilisateur est requis" }),
  loan_type_id: z.string().min(1, { message: "Le type de prêt est requis" }),
  can_read: z.boolean().default(false),
  can_create: z.boolean().default(false),
  can_update: z.boolean().default(false),
  can_delete: z.boolean().default(false),
  can_validate: z.boolean().default(false),
  description: z.string().optional(),
});

export type CorePermissionFormInput = z.infer<typeof corePermissionFormSchema>;
