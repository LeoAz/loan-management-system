import type { LoanFolderPayload } from '../api/loan-service';
import type { LoanFolderInput } from '../schema';

export function buildLoanFolderPayload(data: LoanFolderInput): LoanFolderPayload {
  const base: LoanFolderPayload = {
    amount_requested: data.amount_requested,
    loan_type_id: data.loan_type_id,
    country_id: data.country_id,
    applicant_attributes: {
      first_name: data.applicant.first_name,
      last_name: data.applicant.last_name,
      email: data.applicant.email,
      phone: data.applicant.phone,
      birth_date: data.applicant.birth_date,
      address: data.applicant.address,
      city: data.applicant.city,
      profession: data.applicant.profession,
      id_type: data.applicant.id_type,
      id_number: data.applicant.id_number,
      amplitude_account_number: data.applicant.amplitude_account_number,
    },
  };

  if (data.guarantor) {
    base.guarantor_attributes = {
      first_name: data.guarantor.first_name,
      last_name: data.guarantor.last_name,
      email: data.guarantor.email,
      phone: data.guarantor.phone,
      birth_date: data.guarantor.birth_date,
      address: data.guarantor.address,
      city: data.guarantor.city,
      profession: data.guarantor.profession,
      id_type: data.guarantor.id_type,
      id_number: data.guarantor.id_number,
    };
  }

  if (data.applicant.id) base.applicant_id = data.applicant.id;
  if (data.guarantor?.id) base.guarantor_id = data.guarantor.id; else base.guarantor_id = null;

  return base;
}
