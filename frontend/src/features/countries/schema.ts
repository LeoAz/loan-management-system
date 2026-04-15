import { z } from 'zod';

export const countryFormSchema = z.object({
  name: z.string().min(1, { message: "Le nom du pays est requis" }).min(2, { message: "Le nom doit contenir au moins 2 caractères" }),
  code: z.string().min(1, { message: "Le code du pays est requis" }).min(2, { message: "Le code doit contenir au moins 2 caractères" }).max(5, { message: "Le code est trop long" }),
});

export type CountryFormInput = z.infer<typeof countryFormSchema>;
