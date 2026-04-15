import { useState, useCallback, useEffect } from 'react';
import { useForm, type UseFormReturn, type FieldPath } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useNavigate } from '@tanstack/react-router';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { loanFolderSchema, type LoanFolderInput } from '../schema';
import { loanService, type LoanFolderPayload } from '../api/loan-service';
import { buildLoanFolderPayload } from '../utils/payload';
import { mapExistingFolderToForm } from '../mappers/loan-folder-mapper';
import { mapAuthCountryIdToCoreCountryId } from '../utils/country-mapping';
import type { Country, LoanFolder } from '../types';
import type { AxiosError } from 'axios';

type UseLoanFolderFormOptions = {
  folderId?: string;
  existingFolder?: LoanFolder | null;
  countries: Country[];
};

type UseLoanFolderFormReturn = {
  form: UseFormReturn<LoanFolderInput>;
  isSubmitting: boolean;
  isSavingDraft: boolean;
  handleSubmit: () => Promise<void>;
  handleSaveDraft: () => Promise<void>;
  validateStep: (step: number) => Promise<boolean>;
  searchGuarantor: () => Promise<void>;
  isSearchingGuarantor: boolean;
};

const STEP_VALIDATION_FIELDS: Record<number, Array<FieldPath<LoanFolderInput>>> = {
  1: [
    'loan_type_id',
    'country_id',
    'amount_requested',
    'applicant.first_name',
    'applicant.last_name',
    'applicant.email',
    'applicant.phone',
    'applicant.birth_date',
    'applicant.address',
    'applicant.city',
    'applicant.id_type',
    'applicant.id_number',
  ],
  2: [
    'guarantor.first_name',
    'guarantor.last_name',
    'guarantor.email',
    'guarantor.phone',
  ],
};

export function useLoanFolderForm({
  folderId,
  existingFolder,
  countries,
}: UseLoanFolderFormOptions): UseLoanFolderFormReturn {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSavingDraft, setIsSavingDraft] = useState(false);
  const [isSearchingGuarantor, setIsSearchingGuarantor] = useState(false);

  const form = useForm<LoanFolderInput>({
    resolver: zodResolver(loanFolderSchema),
    shouldUnregister: false,
    defaultValues: {
      loan_type_id: '',
      country_id: '',
      amount_requested: 0,
      applicant: {
        first_name: '',
        last_name: '',
        email: '',
        phone: '',
        birth_date: '',
        address: '',
        city: '',
        profession: '',
        id_type: '',
        id_number: '',
        amplitude_account_number: '',
      },
      guarantor: {
        first_name: '',
        last_name: '',
        email: '',
        phone: '',
        birth_date: '',
        address: '',
        city: '',
        profession: '',
        id_type: '',
        id_number: '',
      },
      folder_documents: [],
      applicant_documents: [],
      guarantor_documents: [],
    },
  });

  const { reset, setValue, watch, trigger, clearErrors, register } = form;

  useEffect(() => {
    if (existingFolder) {
      reset(mapExistingFolderToForm(existingFolder));
      register('loan_type_id');
      register('country_id');
      register('amount_requested');
      clearErrors();
      void trigger(['loan_type_id', 'country_id', 'amount_requested']);
    }
  }, [existingFolder, reset, register, clearErrors, trigger]);

  useEffect(() => {
    const savedCountryId = localStorage.getItem('country_id');
    const currentCountryId = watch('country_id');

    if (countries.length > 0 && !existingFolder && !currentCountryId) {
      const mapped = mapAuthCountryIdToCoreCountryId(countries, savedCountryId);
      if (mapped && currentCountryId !== mapped) {
        setValue('country_id', mapped, { shouldValidate: true, shouldDirty: true });
      }
    }
  }, [setValue, watch, countries, existingFolder]);

  const validateStep = useCallback(
    async (step: number): Promise<boolean> => {
      const fields = STEP_VALIDATION_FIELDS[step];
      if (!fields) return true;
      return trigger(fields);
    },
    [trigger]
  );

  const handleSaveDraft = useCallback(async () => {
    const isValid = await trigger(['loan_type_id', 'amount_requested', 'country_id']);
    if (!isValid) {
      toast.error('Veuillez remplir au moins les informations du prêt pour enregistrer le brouillon');
      return;
    }

    const data = watch();
    setIsSavingDraft(true);

    try {
      const payload: LoanFolderPayload = buildLoanFolderPayload(data);

      if (folderId) {
        await loanService.updateLoanFolder(folderId, payload);
      } else {
        await loanService.createLoanFolder(payload as Parameters<typeof loanService.createLoanFolder>[0]);
      }

      queryClient.invalidateQueries({ queryKey: ['loan_folder', folderId] });
      queryClient.invalidateQueries({ queryKey: ['loan_folders'] });

      toast.success('Brouillon enregistré avec succès');
      navigate({ to: '/gestion-dossiers' });
    } catch (error) {
      const axiosError = error as AxiosError<{ error?: string; message?: string }>;
      const errorMsg =
        axiosError.response?.data?.error ||
        axiosError.response?.data?.message ||
        'Erreur lors de l\'enregistrement du brouillon';
      toast.error(errorMsg);
    } finally {
      setIsSavingDraft(false);
    }
  }, [folderId, watch, trigger, queryClient, navigate]);

  const handleSubmit = useCallback(async () => {
    const data = form.getValues();
    setIsSubmitting(true);

    try {
      const payload: LoanFolderPayload = buildLoanFolderPayload(data);
      let folderIdToRedirect = folderId;

      if (folderId) {
        await loanService.updateLoanFolder(folderId, payload);
        toast.success('Dossier de prêt mis à jour avec succès');
      } else {
        const response = await loanService.createLoanFolder(payload);
        folderIdToRedirect = response.data.id;
        toast.success('Dossier de prêt créé avec succès');
      }

      queryClient.invalidateQueries({ queryKey: ['loan_folder', folderIdToRedirect] });
      queryClient.invalidateQueries({ queryKey: ['loan_folders'] });

      navigate({ to: `/gestion-dossiers/${folderIdToRedirect}` });
    } catch (error) {
      const axiosError = error as AxiosError<{ error?: string; message?: string }>;
      const errorMsg =
        axiosError.response?.data?.error ||
        axiosError.response?.data?.message ||
        'Erreur lors de la création du dossier';
      toast.error(errorMsg);
    } finally {
      setIsSubmitting(false);
    }
  }, [folderId, form, queryClient, navigate]);

  const searchGuarantor = useCallback(async () => {
    const lastName = watch('guarantor.last_name');
    const firstName = watch('guarantor.first_name');
    const idNumber = watch('guarantor.id_number');

    if (
      (!lastName || lastName.length < 3) &&
      (!firstName || firstName.length < 3) &&
      (!idNumber || idNumber.length < 3)
    ) {
      toast.info('Veuillez saisir au moins 3 caractères (nom, prénom ou N° pièce)');
      return;
    }

    setIsSearchingGuarantor(true);

    try {
      const queries = [lastName, firstName, idNumber].filter(Boolean);
      const results = await loanService.getStakeholders({ query: queries.join(' ') });

      if (results && results.length > 0) {
        const found = results[0].attributes;
        setValue('guarantor', {
          id: results[0].id,
          first_name: found.first_name,
          last_name: found.last_name,
          email: found.email || '',
          phone: found.phone || '',
          birth_date: found.birth_date || '',
          address: found.address || '',
          city: found.city || '',
          profession: found.profession || '',
          id_type: found.id_type || '',
          id_number: found.id_number || '',
        });
        toast.success('Garant trouvé dans la base de données');
      } else {
        toast.info('Aucun garant trouvé, veuillez saisir les informations manuellement');
      }
    } catch (error) {
      console.error('Search guarantor error:', error);
      toast.error('Erreur lors de la recherche du garant');
    } finally {
      setIsSearchingGuarantor(false);
    }
  }, [setValue, watch]);

  return {
    form,
    isSubmitting,
    isSavingDraft,
    handleSubmit,
    handleSaveDraft,
    validateStep,
    searchGuarantor,
    isSearchingGuarantor,
  };
}
