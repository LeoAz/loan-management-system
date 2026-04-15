import { useQuery } from '@tanstack/react-query';
import { loanService } from '../api/loan-service';
import type { LoanFolderResource } from '../api/loan-service';

export const useLoanFolder = (id: string | null) => {
  return useQuery<LoanFolderResource>({
    queryKey: ['loan_folder', id],
    queryFn: () => loanService.getLoanFolder(id as string),
    enabled: !!id,
  });
};
