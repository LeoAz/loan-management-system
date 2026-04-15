import { useState, useCallback, useEffect } from 'react';
import type { DateRange } from 'react-day-picker';
import type { 
  LoansFilters, 
  LoansFiltersActions, 
  SortField, 
  SortDirection 
} from '../types/filters';
import { DEFAULT_FILTERS } from '../types/filters';

interface UseLoansFiltersReturn extends LoansFilters, LoansFiltersActions {
  debouncedQuery: string;
}

export const useLoansFilters = (initialStatus?: string): UseLoansFiltersReturn => {
  const [page, setPage] = useState(DEFAULT_FILTERS.page);
  const [perPage] = useState(DEFAULT_FILTERS.perPage);
  const [query, setQuery] = useState(DEFAULT_FILTERS.query);
  const [debouncedQuery, setDebouncedQuery] = useState(DEFAULT_FILTERS.query);
  const [status, setStatus] = useState(initialStatus || '');
  const [sort, setSort] = useState<SortField>(DEFAULT_FILTERS.sort);
  const [direction, setDirection] = useState<SortDirection>(DEFAULT_FILTERS.direction);
  const [countryId, setCountryId] = useState(DEFAULT_FILTERS.countryId);
  const [dateRange, setDateRange] = useState<DateRange | undefined>(DEFAULT_FILTERS.dateRange);

  // Debounce query
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(query);
    }, 300);
    
    return () => clearTimeout(timer);
  }, [query]);

  // Sync status from URL param changes
  useEffect(() => {
    const nextStatus = initialStatus || '';
    if (nextStatus !== status) {
      setStatus(nextStatus);
      setPage(1);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialStatus]);

  const handleSetPage = useCallback((newPage: number) => {
    setPage(newPage);
  }, []);

  const handleSetQuery = useCallback((newQuery: string) => {
    setQuery(newQuery);
    setPage(1);
  }, []);

  const handleSetStatus = useCallback((newStatus: string) => {
    setStatus(newStatus);
    setPage(1);
  }, []);

  const handleSetSort = useCallback((newSort: SortField) => {
    setSort(newSort);
    setPage(1);
  }, []);

  const handleSetDirection = useCallback((newDirection: SortDirection) => {
    setDirection(newDirection);
    setPage(1);
  }, []);

  const handleSetCountryId = useCallback((newCountryId: string) => {
    setCountryId(newCountryId);
    setPage(1);
  }, []);

  const handleSetDateRange = useCallback((newDateRange: DateRange | undefined) => {
    setDateRange(newDateRange);
    setPage(1);
  }, []);

  const resetFilters = useCallback(() => {
    setPage(DEFAULT_FILTERS.page);
    setQuery(DEFAULT_FILTERS.query);
    setDebouncedQuery(DEFAULT_FILTERS.query);
    setStatus(initialStatus || '');
    setSort(DEFAULT_FILTERS.sort);
    setDirection(DEFAULT_FILTERS.direction);
    setCountryId(DEFAULT_FILTERS.countryId);
    setDateRange(DEFAULT_FILTERS.dateRange);
  }, [initialStatus]);

  return {
    // State
    page,
    perPage,
    query,
    debouncedQuery,
    status,
    sort,
    direction,
    countryId,
    dateRange,
    // Actions
    setPage: handleSetPage,
    setQuery: handleSetQuery,
    setStatus: handleSetStatus,
    setSort: handleSetSort,
    setDirection: handleSetDirection,
    setCountryId: handleSetCountryId,
    setDateRange: handleSetDateRange,
    resetFilters,
  };
};
