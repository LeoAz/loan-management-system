export type LoanStatus = 'creation' | 'submitted' | 'validated' | 'rejected' | 'closed' | 'terminated';

export type Stakeholder = {
  id: string;
  first_name: string;
  last_name: string;
  email?: string | null;
  phone?: string | null;
  amplitude_account_number?: string | null;
  birth_date?: string | null;
};

export type Country = {
  id: string;
  code: string;
  name: string;
};

export type LoanType = {
  id: string;
  name: string;
  monthly_rate: number;
  duration_months: number;
};

export type LoanFolder = {
  id: string;
  folder_number: string;
  status: LoanStatus;
  amount_requested: number;
  applied_monthly_rate?: number | null;
  applied_duration_months?: number | null;
  creation_date?: string | null;
  start_date?: string | null;
  end_date?: string | null;
  applicant: Stakeholder;
  guarantor?: Stakeholder | null;
  loan_type: LoanType;
  country: Country;
  created_at: string;
  submitted_at?: string | null;
  validated_at?: string | null;
  rejected_at?: string | null;
  created_by?: { id: string; first_name: string; last_name: string } | null;
  submitted_by?: { id: string; first_name: string; last_name: string } | null;
  validated_by?: { id: string; first_name: string; last_name: string } | null;
  rejected_by?: { id: string; first_name: string; last_name: string } | null;
  repayment_status?: 'not_started' | 'active' | 'completed' | 'overdue';
  total_paid?: number;
  remaining_balance?: number;
  next_due_date?: string | null;
};

export type RepaymentPlanStatus = 'pending' | 'paid' | 'overdue';

export type RepaymentPlan = {
  id: string;
  installment_number: number;
  due_date: string;
  principal_amount: number;
  interest_amount: number;
  total_amount: number;
  remaining_principal: number;
  status: RepaymentPlanStatus;
};

export type Repayment = {
  id: string;
  amount: number;
  payment_date: string;
  payment_method?: string;
  reference_number?: string;
  notes?: string;
  repayment_plan_id?: string;
  status?: 'recorded' | 'validated' | 'cancelled';
  proof_url?: string;
};

export type LoanActivity = {
  id: string;
  key: string;
  description: string;
  metadata?: Record<string, unknown>;
  created_at: string;
  user?: {
    id: string;
    first_name: string;
    last_name: string;
    email: string;
  };
};

export type PagyMeta = {
  // Compat: certains écrans utilisaient current_page/total_pages (Kaminari)
  current_page?: number;
  total_pages?: number;
  // Pagy metadata standard
  page: number;
  items: number;
  count: number;
  pages: number;
  // Compteurs par statut renvoyés par l’API
  status_counts?: Partial<Record<LoanStatus, number>> & Record<string, number>;
};

export type LoanFolderListResponse = {
  data: Array<{
    id: string;
    type: 'loan_folder';
    attributes: LoanFolder;
    // relations via JSON:API
    relationships?: Record<string, unknown>;
  }>;
  included?: Array<{
    id: string;
    type: string;
    attributes: Record<string, unknown>;
  }>;
  meta: PagyMeta;
};

export type PermissionAttributes = {
  can_read: boolean;
  can_create: boolean;
  can_update: boolean;
  can_delete: boolean;
  can_validate: boolean;
  description: string;
  user_id?: string;
  loan_type_id?: string;
};

export type PermissionResource = {
  id: string;
  type: 'permission';
  attributes: PermissionAttributes;
};
