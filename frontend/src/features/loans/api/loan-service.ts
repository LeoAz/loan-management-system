import { client } from '@/api/client';
import type { 
  LoanFolderListResponse, 
  LoanFolder, 
  Stakeholder, 
  LoanType, 
  PermissionResource, 
  PermissionAttributes,
  RepaymentPlan,
  Repayment
} from '../types';

export type GetLoanFoldersParams = {
  page?: number;
  per_page?: number;
  query?: string;
  status?: string; // LoanStatus
  country_id?: string;
  sort?: 'created_at' | 'amount_requested';
  direction?: 'asc' | 'desc';
  created_from?: string; // YYYY-MM-DD
  created_to?: string;   // YYYY-MM-DD
};

export type StakeholderAttributesPayload = {
  first_name: string;
  last_name: string;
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

export type LoanFolderPayload = {
  amount_requested: number;
  loan_type_id: string;
  country_id: string;
  applicant_id?: string; // optionnel: backend créera un applicant de brouillon si absent
  guarantor_id?: string | null;
  applicant_attributes?: StakeholderAttributesPayload; // création/mise à jour inline
  guarantor_attributes?: StakeholderAttributesPayload; // création/mise à jour inline
};

// JSON:API minimal typing used by the app
export type JsonApiIdentifier<TType extends string = string> = { id: string; type: TType };
export type JsonApiRelationship = { data?: JsonApiIdentifier | JsonApiIdentifier[] | null };
export type JsonApiResource<TAttr, TType extends string> = JsonApiIdentifier<TType> & {
  attributes: TAttr;
  relationships?: Record<string, JsonApiRelationship>;
};
export type IncludedResource = {
  id: string;
  type: 'stakeholder' | 'loan_type' | 'country' | string;
  attributes: Record<string, unknown>;
};
export type LoanFolderResource = JsonApiResource<LoanFolder, 'loan_folder'> & {
  included?: IncludedResource[];
};

export const loanService = {
  getLoanFolders: async (params?: GetLoanFoldersParams) => {
    const response = await client.get<LoanFolderListResponse>('/loans/loan_folders', { params });
    return response.data;
  },
  getLoanFolder: async (id: string) => {
    const response = await client.get<{ data: JsonApiResource<LoanFolder, 'loan_folder'>; included?: IncludedResource[] }>(`/loans/loan_folders/${id}`);
    return { ...response.data.data, included: response.data.included } as LoanFolderResource;
  },
  getLoanTypes: async () => {
    const response = await client.get<{ data: Array<{ id: string; attributes: LoanType }> }>('/loans/loan_types');
    return response.data.data.map(item => ({ id: item.id, ...item.attributes })) as LoanType[];
  },
  getCountries: async () => {
    const response = await client.get<{ data: Array<{ id: string; attributes: { name: string; code: string } }> }>('/core/countries');
    return response.data.data.map(item => ({ id: item.id, ...item.attributes })) as Country[];
  },
  getStakeholders: async (params?: { query?: string; role?: string }) => {
    const endpoint = params?.query ? '/core/stakeholders/search' : '/core/stakeholders';
    const response = await client.get<{ data: unknown }>(endpoint, { params });
    const data = Array.isArray(response.data.data)
      ? (response.data.data as Array<{ id: string; attributes: Stakeholder }>)
      : [response.data.data as { id: string; attributes: Stakeholder }];
    return data.filter(Boolean);
  },
  createLoanFolder: async (payload: LoanFolderPayload) => {
    const response = await client.post<{ data: { id: string; attributes: LoanFolder } }>(
      '/loans/loan_folders',
      { loan_folder: payload }
    );
    return response.data;
  },
  updateLoanFolder: async (id: string, payload: Partial<LoanFolderPayload>) => {
    const response = await client.put<{ data: { id: string; attributes: LoanFolder } }>(
      `/loans/loan_folders/${id}`,
      { loan_folder: payload }
    );
    return response.data;
  },
  deleteLoanFolder: async (id: string) => {
    const response = await client.delete<{ message: string }>(`/loans/loan_folders/${id}`);
    return response.data;
  },
  getUsers: async () => {
    const response = await client.get<{ data: Array<{ id: string; attributes: { first_name: string; last_name: string; email: string; role: string } }> }>('/core/users');
    return response.data.data.map(item => ({ id: item.id, ...item.attributes }));
  },
  getRoles: async () => {
    const response = await client.get<{ data: Array<{ id: string; attributes: { name: string } }> }>('/core/roles');
    return response.data.data.map(item => ({ id: item.id, ...item.attributes }));
  },
  getPermissions: async () => {
    const response = await client.get<{ data: Array<PermissionResource> }>('/core/permissions');
    return response.data.data.map(item => ({ id: item.id, ...item.attributes }));
  },
  createPermission: async (payload: Partial<PermissionAttributes>) => {
    const response = await client.post('/core/permissions', { permission: payload });
    return response.data;
  },
  updatePermission: async (id: string, payload: Partial<PermissionAttributes>) => {
    const response = await client.put(`/core/permissions/${id}`, { permission: payload });
    return response.data;
  },
  deletePermission: async (id: string) => {
    const response = await client.delete(`/core/permissions/${id}`);
    return response.data;
  },
  submitLoanFolder: async (id: string) => {
    const response = await client.post<{ data: { id: string; attributes: LoanFolder } }>(`/loans/loan_folders/${id}/submit`);
    return response.data;
  },
  validateLoanFolder: async (id: string) => {
    const response = await client.post<{ data: { id: string; attributes: LoanFolder } }>(`/loans/loan_folders/${id}/validate_loan`);
    return response.data;
  },
  rejectLoanFolder: async (id: string, comment: string) => {
    const response = await client.post<{ data: { id: string; attributes: LoanFolder } }>(`/loans/loan_folders/${id}/reject`, { comment });
    return response.data;
  },
  getLoanFolderDocuments: async (id: string) => {
    const response = await client.get<{ data: Array<{ id: string; attributes: Record<string, unknown> }> }>(`/loans/loan_folders/${id}/documents`);
    return response.data.data;
  },
  getLoanFolderActivities: async (id: string) => {
    const response = await client.get<{ data: Array<{ id: string; attributes: Record<string, unknown>; relationships?: Record<string, JsonApiRelationship> }>; included?: IncludedResource[] }>(`/loans/loan_folders/${id}/activities`);
    return response.data;
  },
  createDocument: async (payload: {
    owner_type: 'LoanFolder' | 'Stakeholder' | 'Repayment';
    owner_id: string;
    category: string;
    file: File;
  }) => {
    const formData = new FormData();
    formData.append('owner_type', payload.owner_type);
    formData.append('owner_id', payload.owner_id);
    formData.append('category', payload.category);
    formData.append('file', payload.file);

    const response = await client.post<{
      message: string;
      filename: string;
    }>('/loans/documents', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  },
  deleteDocument: async (id: string) => {
    await client.delete(`/loans/documents/${id}`);
  },
  getDocumentStatus: async (params: {
    owner_type: string;
    owner_id: string;
    category: string;
    filename: string;
  }) => {
    const response = await client.get<{
      status: 'pending' | 'uploaded';
      document?: {
        data: {
          id: string;
          attributes: {
            download_url?: string;
            filename: string;
            category: string;
          };
        };
      };
    }>('/loans/documents/status', { params });
    return response.data;
  },
  getRepaymentPlans: async (loanFolderId: string) => {
    const response = await client.get<{ data: Array<{ id: string; attributes: RepaymentPlan }> }>(`/loans/loan_folders/${loanFolderId}/repayment_plans`);
    // Flatten JSON:API resources to plain objects the UI expects
    return response.data.data.map((res) => ({ id: res.id, ...res.attributes }));
  },
  getRepayments: async (loanFolderId: string) => {
    type IncludedDoc = { id: string; type: string; attributes: { category?: string; download_url?: string; url?: string } };

    const response = await client.get<{
      data: Array<{
        id: string;
        attributes: Repayment;
        relationships?: Record<string, JsonApiRelationship>;
      }>;
      included?: Array<IncludedDoc>;
    }>(`/loans/loan_folders/${loanFolderId}/repayments`);

    const included = response.data.included || [];
    const includedMap = new Map<string, IncludedDoc>();
    for (const inc of included) {
      includedMap.set(`${inc.type}:${inc.id}`, inc);
    }

    return response.data.data.map((res) => {
      let proof_url: string | undefined;
      const docsRel = res.relationships?.documents?.data as JsonApiIdentifier<'document'>[] | undefined;
      if (Array.isArray(docsRel)) {
        // Cherche un document de catégorie REPAYMENT_PROOF
        for (const ref of docsRel) {
          const key = `${ref.type}:${ref.id}`;
          const doc = includedMap.get(key);
          const attrs = doc?.attributes || {};
          const category = attrs.category;
          const url = attrs.download_url || attrs.url;
          if (category === 'REPAYMENT_PROOF' && url) {
            proof_url = url;
            break;
          }
        }
      }
      return { id: res.id, ...res.attributes, proof_url } as Repayment & { proof_url?: string };
    });
  },
  createRepayment: async (loanFolderId: string, payload: {
    amount: number;
    payment_date: string;
    payment_method?: string;
    reference_number?: string;
    notes?: string;
    file?: File;
  }) => {
    let data: FormData | typeof payload = payload;
    let headers: Record<string, string> = {};

    if (payload.file) {
      const formData = new FormData();
      formData.append('amount', payload.amount.toString());
      formData.append('payment_date', payload.payment_date);
      if (payload.payment_method) formData.append('payment_method', payload.payment_method);
      if (payload.reference_number) formData.append('reference_number', payload.reference_number);
      if (payload.notes) formData.append('notes', payload.notes);
      formData.append('file', payload.file);
      formData.append('category', 'repayment_proof');
      
      data = formData;
      headers = { 'Content-Type': 'multipart/form-data' };
    }

    const response = await client.post<{ data: { id: string; attributes: Repayment } }>(
      `/loans/loan_folders/${loanFolderId}/repayments`,
      data,
      { headers }
    );
    return response.data;
  },
  updateRepayment: async (loanFolderId: string, repaymentId: string, payload: {
    payment_method?: string;
    reference_number?: string;
    notes?: string;
  }) => {
    const response = await client.patch<{ data: { id: string; attributes: Repayment } }>(
      `/loans/loan_folders/${loanFolderId}/repayments/${repaymentId}`,
      payload
    );
    return response.data;
  },
  deleteRepayment: async (loanFolderId: string, repaymentId: string) => {
    await client.delete(`/loans/loan_folders/${loanFolderId}/repayments/${repaymentId}`);
  },
  regenerateRepaymentPlans: async (loanFolderId: string, payload: { start_date?: string }) => {
    const response = await client.post<{ data: Array<{ id: string; attributes: RepaymentPlan }> | unknown }>(
      `/loans/loan_folders/${loanFolderId}/regenerate_plans`,
      payload
    );
    return response.data;
  },
  validateRepayment: async (loanFolderId: string, repaymentId: string) => {
    const response = await client.post<{ data: { id: string; attributes: Repayment } }>(
      `/loans/loan_folders/${loanFolderId}/repayments/${repaymentId}/validate`,
      {}
    );
    return response.data;
  },
  cancelRepayment: async (loanFolderId: string, repaymentId: string) => {
    const response = await client.post<{ data: { id: string; attributes: Repayment } }>(
      `/loans/loan_folders/${loanFolderId}/repayments/${repaymentId}/cancel`,
      {}
    );
    return response.data;
  }
};
