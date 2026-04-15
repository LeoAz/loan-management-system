export type ComplaintStatus = 'pending' | 'approved' | 'rejected';

export type Complaint = {
  id: string;
  complaint_date: string;
  reason: string;
  status: ComplaintStatus;
  admin_comment?: string | null;
  processed_at?: string | null;
  created_at: string;
  loan_folder_number: string;
  loan_folder_id: string;
  created_by_name: string;
  processed_by_name?: string | null;
  documents?: {
    data: Array<{
      id: string;
      type: string;
      attributes: {
        file_service_identifier: string;
        filename: string;
        category: string;
        download_url?: string;
      };
    }>;
  };
};

export type ComplaintPayload = {
  loan_folder_id: string;
  complaint_date: string;
  reason: string;
  files?: FileList | File[];
};

export type ComplaintListResponse = {
  data: Array<{
    id: string;
    type: 'complaint';
    attributes: Complaint;
  }>;
  meta: {
    page: number;
    items: number;
    count: number;
    pages: number;
  };
};

export type GetComplaintsParams = {
  page?: number;
  per_page?: number;
  status?: ComplaintStatus;
  loan_folder_id?: string;
  country_id?: string;
  start_date?: string;
  end_date?: string;
};
