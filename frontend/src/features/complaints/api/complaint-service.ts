import { client } from '@/api/client';
import type { Complaint, ComplaintPayload, ComplaintListResponse, GetComplaintsParams } from '../types';

export const complaintService = {
  getComplaints: async (params?: GetComplaintsParams) => {
    const response = await client.get<ComplaintListResponse>('/loans/complaints', { params });
    return response.data;
  },

  getComplaint: async (id: string) => {
    const response = await client.get<{ data: { id: string; type: 'complaint'; attributes: Complaint } }>(
      `/loans/complaints/${id}`
    );
    return { id: response.data.data.id, ...response.data.data.attributes };
  },

  createComplaint: async (payload: ComplaintPayload) => {
    const formData = new FormData();
    formData.append('complaint[loan_folder_id]', payload.loan_folder_id);
    formData.append('complaint[complaint_date]', payload.complaint_date);
    formData.append('complaint[reason]', payload.reason);
    
    if (payload.files) {
      const fileArray = payload.files instanceof FileList 
        ? Array.from(payload.files) 
        : payload.files;
        
      fileArray.forEach((file) => {
        formData.append('complaint[files][]', file);
      });
    }

    const response = await client.post<{ data: { id: string; type: 'complaint'; attributes: Complaint } }>(
      '/loans/complaints',
      formData,
      {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      }
    );
    return response.data;
  },

  updateComplaint: async (id: string, payload: Partial<ComplaintPayload>) => {
    const response = await client.patch<{ data: { id: string; type: 'complaint'; attributes: Complaint } }>(
      `/loans/complaints/${id}`,
      { complaint: payload }
    );
    return response.data;
  },

  deleteComplaint: async (id: string) => {
    const response = await client.delete<{ message: string }>(`/loans/complaints/${id}`);
    return response.data;
  },

  approveComplaint: async (id: string, comment: string) => {
    const response = await client.post<{ data: { id: string; type: 'complaint'; attributes: Complaint } }>(
      `/loans/complaints/${id}/approve`,
      { comment }
    );
    return response.data;
  },

  rejectComplaint: async (id: string, comment: string) => {
    const response = await client.post<{ data: { id: string; type: 'complaint'; attributes: Complaint } }>(
      `/loans/complaints/${id}/reject`,
      { comment }
    );
    return response.data;
  },
};
