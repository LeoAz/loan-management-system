import { useQueries } from '@tanstack/react-query';
import { loanService } from '../api/loan-service';
import type { LoanFolder, RepaymentPlan } from '../types';
import { useMemo } from 'react';

export const useAllRepaymentPlans = (folders: LoanFolder[]) => {
  const queries = useQueries({
    queries: folders.map((folder) => ({
      queryKey: ['repayment_plans', folder.id],
      queryFn: () => loanService.getRepaymentPlans(folder.id),
      staleTime: 5 * 60 * 1000, // 5 minutes
    })),
  });

  const isLoading = queries.some((q) => q.isLoading);
  const isError = queries.some((q) => q.isError);

  const data = useMemo(() => {
    return queries.flatMap((q, index) => {
      if (!q.data) return [];
      const folder = folders[index];
      return q.data.map((plan) => ({
        ...plan,
        folder,
      }));
    }) as (RepaymentPlan & { folder: LoanFolder })[];
  }, [queries, folders]);

  return {
    data,
    isLoading,
    isError,
  };
};
