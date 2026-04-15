import { z } from 'zod';

export const loanFolderSchema = z.object({
  // Etape 1: Dossier
  loan_type_id: z.string({
    required_error: "Veuillez choisir un type de prêt",
    invalid_type_error: "Veuillez choisir un type de prêt"
  }).min(1, "Veuillez choisir un type de prêt"),
  country_id: z.string({
    required_error: "Veuillez choisir un pays",
    invalid_type_error: "Veuillez choisir un pays"
  }).min(1, "Veuillez choisir un pays"),
  amount_requested: z.preprocess(
    (val) => {
      if (val === "" || val === undefined || val === null) return 0;
      const num = Number(val);
      return isNaN(num) ? 0 : num;
    },
    z.number().positive("Le montant doit être supérieur à 0")
  ),
  folder_documents: z.array(z.instanceof(File)).optional(),

  // Etape 2: Applicant
  applicant: z.object({
    id: z.string().optional(),
    first_name: z.string().min(1, "Prénom requis"),
    last_name: z.string().min(1, "Nom requis"),
    email: z.string().min(1, "Email requis").email("Email invalide"),
    phone: z.string().min(1, "Téléphone requis"),
    birth_date: z.string().min(1, "Date de naissance requise"),
    address: z.string().min(1, "Adresse requise"),
    city: z.string().min(1, "Ville requise"),
    profession: z.string().optional(),
    id_type: z.string().min(1, "Type de pièce d'identité requis"),
    id_number: z.string().min(1, "Numéro de pièce d'identité requis"),
    amplitude_account_number: z.string().optional(),
  }),
  applicant_documents: z.array(z.instanceof(File)).optional(),

  // Etape 3: Garant
  guarantor: z.object({
    id: z.string().optional(),
    first_name: z.string().min(1, "Prénom requis"),
    last_name: z.string().min(1, "Nom requis"),
    email: z.string().min(1, "Email requis").email("Email invalide"),
    phone: z.string().min(1, "Téléphone requis"),
    birth_date: z.string().optional(),
    address: z.string().optional(),
    city: z.string().optional(),
    profession: z.string().optional(),
    id_type: z.string().optional(),
    id_number: z.string().optional(),
  }).optional().nullable(),
  guarantor_documents: z.array(z.instanceof(File)).optional(),
});

export type LoanFolderInput = z.infer<typeof loanFolderSchema>;
