import type { DateRange } from 'react-day-picker';

export type SortField = 'created_at' | 'amount_requested';
export type SortDirection = 'asc' | 'desc';

export interface LoansFilters {
  page: number;
  perPage: number;
  query: string;
  status: string;
  sort: SortField;
  direction: SortDirection;
  countryId: string;
  dateRange: DateRange | undefined;
}

export interface LoansFiltersActions {
  setPage: (page: number) => void;
  setQuery: (query: string) => void;
  setStatus: (status: string) => void;
  setSort: (sort: SortField) => void;
  setDirection: (direction: SortDirection) => void;
  setCountryId: (countryId: string) => void;
  setDateRange: (dateRange: DateRange | undefined) => void;
  resetFilters: () => void;
}

export const DEFAULT_FILTERS: Omit<LoansFilters, 'status'> = {
  page: 1,
  perPage: 10,
  query: '',
  sort: 'created_at',
  direction: 'desc',
  countryId: 'all',
  dateRange: undefined,
};
