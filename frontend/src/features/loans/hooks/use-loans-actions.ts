import { useCallback } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { loanService } from '../api/loan-service';
import type { LoanFolder } from '../types';

interface UseLoansActionsReturn {
  handleEdit: (id: string, folder: LoanFolder) => void;
  handleDelete: (id: string) => void;
  handleValidate: (id: string) => Promise<void>;
  handleReject: (id: string) => Promise<void>;
}

export const useLoansActions = (onDeleteConfirm: (id: string) => void): UseLoansActionsReturn => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const handleEdit = useCallback((id: string, folder: LoanFolder) => {
    if (['creation', 'submitted', 'validated', 'rejected'].includes(folder.status)) {
      navigate({ 
        to: '/gestion-dossiers/nouveau', 
        search: { id: folder.id } 
      });
    }
  }, [navigate]);

  const handleDelete = useCallback((id: string) => {
    onDeleteConfirm(id);
  }, [onDeleteConfirm]);

  const handleValidate = useCallback(async (id: string) => {
    try {
      await loanService.validateLoanFolder(id);
      toast.success('Dossier validé avec succès');
      queryClient.invalidateQueries({ queryKey: ['loan_folders'] });
    } catch (error) {
      toast.error('Une erreur est survenue lors de la validation');
      console.error(error);
    }
  }, [queryClient]);

  const handleReject = useCallback(async (id: string) => {
    try {
      await loanService.rejectLoanFolder(id);
      toast.success('Dossier rejeté');
      queryClient.invalidateQueries({ queryKey: ['loan_folders'] });
    } catch (error) {
      toast.error('Une erreur est survenue lors du rejet');
      console.error(error);
    }
  }, [queryClient]);

  return {
    handleEdit,
    handleDelete,
    handleValidate,
    handleReject,
  };
};
