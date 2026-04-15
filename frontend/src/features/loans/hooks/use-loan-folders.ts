import { useQuery, useQueryClient } from '@tanstack/react-query';
import { loanService, type GetLoanFoldersParams } from '../api/loan-service';
import { useEffect } from 'react';

export const useLoanFolders = (params?: GetLoanFoldersParams) => {
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ['loan_folders', params],
    queryFn: () => loanService.getLoanFolders(params),
    placeholderData: (previousData) => previousData,
  });

  useEffect(() => {
    const meta = query.data?.meta;
    if (!meta) return;
    const current = meta.page ?? meta.current_page ?? 1;
    const total = meta.pages ?? meta.total_pages ?? 1;
    if (current < total) {
      const nextPage = current + 1;
      queryClient.prefetchQuery({
        queryKey: ['loan_folders', { ...params, page: nextPage }],
        queryFn: () => loanService.getLoanFolders({ ...params, page: nextPage }),
      });
    }
  }, [query.data, params, queryClient]);

  return query;
};
