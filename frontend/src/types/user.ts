export interface User {
  id: string;
  email: string;
  username: string;
  first_name: string;
  last_name: string;
  role_id: string;
  job_title: string;
  role?: {
    id: string;
    name: string;
  };
}

export interface ApiResponse<T> {
  data: T[];
  meta?: {
    current_page: number;
    next_page: number | null;
    prev_page: number | null;
    total_pages: number;
    total_count: number;
  };
}
