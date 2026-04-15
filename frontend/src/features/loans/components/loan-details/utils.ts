import { format, isValid, parseISO } from 'date-fns';
import { fr } from 'date-fns/locale';
import { Clock, Send, CheckCircle2, XCircle, type LucideIcon } from 'lucide-react';
import type { LoanStatus } from '../../types';

export const statusConfig: Record<LoanStatus, { label: string; color: string; icon: LucideIcon; variant: 'neutral' | 'success' | 'destructive' | 'warning' | 'info' }> = {
  creation: { label: 'Création', color: 'bg-slate-100 text-slate-800', icon: Clock, variant: 'neutral' },
  submitted: { label: 'Soumis', color: 'bg-blue-100 text-blue-800', icon: Send, variant: 'info' },
  validated: { label: 'Validé', color: 'bg-emerald-100 text-emerald-800', icon: CheckCircle2, variant: 'success' },
  rejected: { label: 'Rejeté', color: 'bg-red-100 text-red-800', icon: XCircle, variant: 'destructive' },
  closed: { label: 'Clos', color: 'bg-gray-100 text-gray-800', icon: CheckCircle2, variant: 'neutral' },
  terminated: { label: 'Terminé', color: 'bg-orange-100 text-orange-800', icon: XCircle, variant: 'warning' },
};

export const formatDate = (dateString: string | null | undefined): string => {
  if (!dateString) return 'Non renseigné';
  try {
    const date = typeof dateString === 'string' ? parseISO(dateString) : new Date(dateString);
    if (!isValid(date)) return 'Non renseigné';
    return format(date, 'dd/MM/yyyy');
  } catch {
    return 'Non renseigné';
  }
};

export const formatDateFull = (dateString: string | null | undefined): string => {
  if (!dateString) return 'Non renseigné';
  try {
    const date = typeof dateString === 'string' ? parseISO(dateString) : new Date(dateString);
    if (!isValid(date)) return 'Non renseigné';
    return format(date, 'dd MMMM yyyy', { locale: fr });
  } catch {
    return 'Non renseigné';
  }
};

export const formatAmount = (amount: number | string | null | undefined): string => {
  if (amount === null || amount === undefined) return '0';
  const numAmount = Number(amount);
  if (isNaN(numAmount)) return '0';
  return numAmount.toLocaleString('fr-FR', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
    useGrouping: true,
  }).replace(/\u202f/g, ' ');
};

export const DOCUMENT_CATEGORIES = {
  FINANCING_REQUEST: 'FINANCING_REQUEST',
  REPAYMENT_COMMITMENT: 'REPAYMENT_COMMITMENT',
  ACCOUNT_OPENING: 'ACCOUNT_OPENING',
  MICROFINANCE_RECEIPT: 'MICROFINANCE_RECEIPT',
  INITIAL_CONTRIBUTION: 'INITIAL_CONTRIBUTION',
  STUDENT_PASSPORT: 'STUDENT_PASSPORT',
  GUARANTOR_ID: 'GUARANTOR_ID',
  RESIDENCE_CERTIFICATE: 'RESIDENCE_CERTIFICATE',
  SIGNED_AMORTIZATION_TABLE: 'SIGNED_AMORTIZATION_TABLE',
  IDENTITY: 'IDENTITY',
  INCOME_PROOF: 'INCOME_PROOF',
  RESIDENCY: 'RESIDENCY',
  TAX_NOTICE: 'TAX_NOTICE',
  BANK_STATEMENT: 'BANK_STATEMENT',
  EMPLOYMENT_CONTRACT: 'EMPLOYMENT_CONTRACT',
  OTHER: 'OTHER',
} as const;

export const DOCUMENT_CATEGORY_LABELS: Record<string, string> = {
  [DOCUMENT_CATEGORIES.FINANCING_REQUEST]: 'Demande de financement',
  [DOCUMENT_CATEGORIES.REPAYMENT_COMMITMENT]: 'Engagement à rembourser',
  [DOCUMENT_CATEGORIES.ACCOUNT_OPENING]: 'Ouverture de compte',
  [DOCUMENT_CATEGORIES.MICROFINANCE_RECEIPT]: 'Reçu frais micro finance',
  [DOCUMENT_CATEGORIES.INITIAL_CONTRIBUTION]: 'Reçu de l\'apport initial',
  [DOCUMENT_CATEGORIES.STUDENT_PASSPORT]: 'Passeport de l\'étudiant',
  [DOCUMENT_CATEGORIES.GUARANTOR_ID]: 'CNI ou passeport du garant',
  [DOCUMENT_CATEGORIES.RESIDENCE_CERTIFICATE]: 'Certificat de résidence',
  [DOCUMENT_CATEGORIES.SIGNED_AMORTIZATION_TABLE]: 'Tableau d\'amortissement signé',
  [DOCUMENT_CATEGORIES.IDENTITY]: 'Pièce d\'identité',
  [DOCUMENT_CATEGORIES.INCOME_PROOF]: 'Justificatif de revenus',
  [DOCUMENT_CATEGORIES.RESIDENCY]: 'Justificatif de domicile',
  [DOCUMENT_CATEGORIES.TAX_NOTICE]: 'Avis d\'imposition',
  [DOCUMENT_CATEGORIES.BANK_STATEMENT]: 'Relevé bancaire',
  [DOCUMENT_CATEGORIES.EMPLOYMENT_CONTRACT]: 'Contrat de travail',
  [DOCUMENT_CATEGORIES.OTHER]: 'Autre',
};

export const REQUIRED_DOCUMENTS_FOR_VALIDATION = [
  DOCUMENT_CATEGORIES.FINANCING_REQUEST,
  DOCUMENT_CATEGORIES.REPAYMENT_COMMITMENT,
  DOCUMENT_CATEGORIES.ACCOUNT_OPENING,
  DOCUMENT_CATEGORIES.MICROFINANCE_RECEIPT,
  DOCUMENT_CATEGORIES.INITIAL_CONTRIBUTION,
  DOCUMENT_CATEGORIES.STUDENT_PASSPORT,
  DOCUMENT_CATEGORIES.GUARANTOR_ID,
  DOCUMENT_CATEGORIES.RESIDENCE_CERTIFICATE,
  DOCUMENT_CATEGORIES.SIGNED_AMORTIZATION_TABLE,
] as const;

export const UPLOADED_CATEGORIES = [
  DOCUMENT_CATEGORIES.FINANCING_REQUEST,
  DOCUMENT_CATEGORIES.REPAYMENT_COMMITMENT,
  DOCUMENT_CATEGORIES.ACCOUNT_OPENING,
  DOCUMENT_CATEGORIES.MICROFINANCE_RECEIPT,
  DOCUMENT_CATEGORIES.INITIAL_CONTRIBUTION,
  DOCUMENT_CATEGORIES.STUDENT_PASSPORT,
  DOCUMENT_CATEGORIES.GUARANTOR_ID,
  DOCUMENT_CATEGORIES.RESIDENCE_CERTIFICATE,
  DOCUMENT_CATEGORIES.SIGNED_AMORTIZATION_TABLE,
  DOCUMENT_CATEGORIES.IDENTITY,
  DOCUMENT_CATEGORIES.INCOME_PROOF,
  DOCUMENT_CATEGORIES.RESIDENCY,
  DOCUMENT_CATEGORIES.TAX_NOTICE,
  DOCUMENT_CATEGORIES.BANK_STATEMENT,
  DOCUMENT_CATEGORIES.EMPLOYMENT_CONTRACT,
  DOCUMENT_CATEGORIES.OTHER,
];

export const getDocumentLabel = (category: string): string => {
  return DOCUMENT_CATEGORY_LABELS[category] || category;
};

export const findIncluded = <T extends Record<string, unknown>>(
  folderData: { included?: Array<{ type: string; id: string; attributes: Record<string, unknown> }> },
  type: string,
  id: string | undefined
): T | undefined => {
  if (!id || !folderData.included) return undefined;
  const match = folderData.included.find((i) => i.type === type && String(i.id) === String(id));
  return match?.attributes as unknown as T | undefined;
};

export const getRelId = (
  folderData: { relationships?: Record<string, { data?: { id?: string } | Array<{ id?: string }> }> },
  rel: string
): string | undefined => {
  const relData = folderData?.relationships?.[rel]?.data;
  return relData && !Array.isArray(relData) ? relData.id : undefined;
};

export interface ValidationIssues {
  missingFields: string[];
  missingDocs: string[];
}

export const checkLoanCompleteness = (
  folder: any,
  attachedDocs: any[]
): ValidationIssues => {
  const missingFields: string[] = [];
  if (!folder.amount_requested || folder.amount_requested <= 0) missingFields.push('Montant sollicité');
  if (!folder.applicant?.first_name || !folder.applicant?.last_name) missingFields.push('Informations du demandeur');
  if (!folder.applicant?.phone) missingFields.push('Téléphone du demandeur');
  if (!folder.applicant?.birth_date) missingFields.push('Date de naissance du demandeur');
  
  if (!folder.guarantor) {
    missingFields.push('Garant (obligatoire)');
  } else {
    if (!folder.guarantor.first_name || !folder.guarantor.last_name) missingFields.push('Nom du garant');
    if (!folder.guarantor.phone) missingFields.push('Téléphone du garant');
  }

  const attachedCategories = new Set(attachedDocs.map(d => 
    typeof d.attributes === 'object' ? d.attributes.category : d.category
  ));
  const missingDocs = (REQUIRED_DOCUMENTS_FOR_VALIDATION as unknown as string[]).filter(cat => !attachedCategories.has(cat));

  return { missingFields, missingDocs };
};
