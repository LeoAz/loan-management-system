import type { IncludedResource, LoanFolderResource } from '../api/loan-service';
import type { LoanFolderInput } from '../schema';

export type StakeholderDetails = {
  first_name?: string;
  last_name?: string;
  email?: string | null;
  phone?: string | null;
  birth_date?: string | null;
  address?: string | null;
  city?: string | null;
  profession?: string | null;
  id_type?: string | null;
  id_number?: string | null;
  amplitude_account_number?: string | null;
};

const findIncludedByTypeAndId = <T extends Record<string, unknown>>(
  included: IncludedResource[] | undefined,
  type: string,
  idVal: string | undefined
) => {
  if (!included || !idVal) return undefined;
  const item = included.find((i) => i.type === type && i.id === String(idVal));
  return item?.attributes as unknown as T | undefined;
};

export function mapExistingFolderToForm(existingFolder: LoanFolderResource): LoanFolderInput {
  const attr = existingFolder.attributes;
  const rel = existingFolder.relationships;

  const loanTypeId = (rel?.loan_type?.data && !Array.isArray(rel.loan_type.data) ? rel.loan_type.data.id : undefined) || (attr.loan_type as unknown as { id?: string })?.id;
  const countryId = (rel?.country?.data && !Array.isArray(rel.country.data) ? rel.country.data.id : undefined) || (attr.country as unknown as { id?: string })?.id;
  const applicantId = (rel?.applicant?.data && !Array.isArray(rel.applicant.data) ? rel.applicant.data.id : undefined) || (attr.applicant as unknown as { id?: string })?.id;
  const guarantorId = (rel?.guarantor?.data && !Array.isArray(rel.guarantor.data) ? rel.guarantor.data.id : undefined) || (attr.guarantor as unknown as { id?: string })?.id;

  const included: IncludedResource[] = existingFolder.included || [];

  const applicantData = applicantId
    ? findIncludedByTypeAndId<StakeholderDetails>(included, 'stakeholder', String(applicantId)) || (attr.applicant as unknown as StakeholderDetails) || {}
    : (attr.applicant as unknown as StakeholderDetails) || {};
  const guarantorData = guarantorId
    ? findIncludedByTypeAndId<StakeholderDetails>(included, 'stakeholder', String(guarantorId)) || (attr.guarantor as unknown as StakeholderDetails) || null
    : null;

  const resetValues: LoanFolderInput = {
    amount_requested: Number(attr.amount_requested ?? 0),
    loan_type_id: loanTypeId ? String(loanTypeId) : '',
    country_id: countryId ? String(countryId) : '',
    applicant: {
      id: applicantId ? String(applicantId) : '',
      first_name: applicantData.first_name || '',
      last_name: applicantData.last_name || '',
      email: applicantData.email || '',
      phone: applicantData.phone || '',
      birth_date: applicantData.birth_date || '',
      address: applicantData.address || '',
      city: applicantData.city || '',
      profession: applicantData.profession || '',
      id_type: applicantData.id_type || '',
      id_number: applicantData.id_number || '',
      amplitude_account_number: applicantData.amplitude_account_number || '',
    },
    guarantor: guarantorId
      ? {
          id: String(guarantorId),
          first_name: guarantorData?.first_name || '',
          last_name: guarantorData?.last_name || '',
          email: guarantorData?.email || '',
          phone: guarantorData?.phone || '',
          birth_date: guarantorData?.birth_date || '',
          address: guarantorData?.address || '',
          city: guarantorData?.city || '',
          profession: guarantorData?.profession || '',
          id_type: guarantorData?.id_type || '',
          id_number: guarantorData?.id_number || '',
        }
      : {
          first_name: '',
          last_name: '',
          email: '',
          phone: '',
          birth_date: '',
          address: '',
          city: '',
          profession: '',
          id_type: '',
          id_number: '',
        },
    folder_documents: [],
    applicant_documents: [],
    guarantor_documents: [],
  };

  return resetValues;
}
