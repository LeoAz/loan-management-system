import { useState } from 'react';
import {
  Field,
  FieldLabel,
  FieldError,
} from "@/components/ui/field";
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { useComplaintActions } from '../hooks/use-complaint-actions';
import { useQuery } from '@tanstack/react-query';
import { client } from '@/api/client';
import type { LoanFolder, Stakeholder } from '@/features/loans/types';
import {
  Combobox,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
  ComboboxPopup,
  ComboboxTrigger,
  ComboboxValue,
} from '@/components/ui/combobox';
import { DatePicker } from '@/components/ui/datepicker';
import { ChevronsUpDownIcon, SearchIcon } from "lucide-react";
import { FileUploadManager } from '@/features/loans/components/file-upload-manager';

interface ComplaintFormFieldsProps {
  onSuccess?: () => void;
}

interface LoanFolderOption {
  id: string;
  label: string;
  folder_number: string;
}

type IncludedResource = {
  id: string;
  type: string;
  attributes: Record<string, unknown>;
};

type JsonApiRelationship = {
  data?: { id: string; type: string } | null;
};

export function ComplaintFormFields({ onSuccess }: ComplaintFormFieldsProps) {
  const { createComplaint, isCreating } = useComplaintActions();
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(new Date());
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [selectedLoanId, setSelectedLoanId] = useState<string>('');
  const [reason, setReason] = useState('');
  const [touched, setTouched] = useState(false);

  const { data: validatedLoans, isLoading: isLoadingLoans } = useQuery({
    queryKey: ['validated-loans'],
    queryFn: async () => {
      const response = await client.get<{
        data: Array<{ 
          id: string; 
          type: string; 
          attributes: LoanFolder;
          relationships?: Record<string, JsonApiRelationship>;
        }>;
        included?: IncludedResource[];
        meta: { count: number; pages: number; page: number };
      }>('/loans/loan_folders', { params: { status: 'validated', per_page: 100 } });

      const included = response.data.included || [];
      const includedMap = new Map<string, Record<string, unknown>>();
      included.forEach((inc) => {
        includedMap.set(`${inc.type}:${inc.id}`, inc.attributes);
      });

      const getRelId = (rels: Record<string, JsonApiRelationship> | undefined, name: string): string | undefined => {
        const ref = rels?.[name]?.data;
        return ref ? ref.id : undefined;
      };

      const findIncluded = <T extends Record<string, unknown>>(type: string, id: string | undefined): T | undefined => {
        if (!id) return undefined;
        return includedMap.get(`${type}:${id}`) as unknown as T | undefined;
      };

      return response.data.data.map((item) => {
        const rels = item.relationships;
        const applicantId = getRelId(rels, 'applicant');
        const applicant = findIncluded<Stakeholder>('stakeholder', applicantId) || item.attributes.applicant;
        
        const firstName = applicant?.first_name || '';
        const lastName = applicant?.last_name || '';
        const applicantName = firstName || lastName ? `${firstName} ${lastName}`.trim() : 'N/A';

        return {
          id: item.id,
          label: `${item.attributes.folder_number} - ${applicantName}`,
          folder_number: item.attributes.folder_number,
        };
      }) as LoanFolderOption[];
    },
  });

  const loanOptions = validatedLoans || [];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setTouched(true);

    if (!selectedLoanId || !selectedDate || reason.trim().length < 10 || selectedFiles.length === 0) {
      return;
    }

    try {
      await createComplaint({
        loan_folder_id: selectedLoanId,
        complaint_date: selectedDate.toISOString().split('T')[0],
        reason: reason,
        files: selectedFiles,
      });

      setSelectedFiles([]);
      setSelectedDate(new Date());
      setSelectedLoanId('');
      setReason('');
      setTouched(false);
      onSuccess?.();
    } catch {
      // Error handled in hook
    }
  };

  const hasValidLoan = !!selectedLoanId && selectedLoanId !== '';
  const hasValidDate = !!selectedDate;
  const hasValidReason = reason.trim().length >= 10;
  const hasFiles = selectedFiles.length > 0;
  const isValid = hasValidLoan && hasValidDate && hasValidReason && hasFiles;

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <Field invalid={touched && !selectedLoanId}>
        <FieldLabel>Dossier de prêt</FieldLabel>
        <Combobox 
          value={selectedLoanId}
          onValueChange={setSelectedLoanId}
        >
          <ComboboxTrigger
            render={
              <Button
                className="w-full justify-between font-normal"
                variant="outline"
                disabled={isLoadingLoans}
              />
            }
          >
            <ComboboxValue placeholder="Sélectionner un dossier">
              {selectedLoanId ? validatedLoans?.find(l => l.id === selectedLoanId)?.label : 'Sélectionner un dossier'}
            </ComboboxValue>
            <ChevronsUpDownIcon className="-me-1!" />
          </ComboboxTrigger>
          <ComboboxPopup aria-label="Sélectionner un dossier">
            <div className="border-b p-2">
              <ComboboxInput
                className="rounded-md before:rounded-[calc(var(--radius-md)-1px)]"
                placeholder="Rechercher un dossier..."
                showTrigger={false}
                startAddon={<SearchIcon />}
              />
            </div>
            <ComboboxEmpty>
              {isLoadingLoans ? 'Chargement...' : 'Aucun dossier trouvé'}
            </ComboboxEmpty>
            <ComboboxList>
              {loanOptions.map((loan) => (
                <ComboboxItem key={loan.id} value={loan.id}>
                  {loan.label}
                </ComboboxItem>
              ))}
            </ComboboxList>
          </ComboboxPopup>
        </Combobox>
        {touched && !selectedLoanId && (
          <FieldError>Le dossier de prêt est requis</FieldError>
        )}
      </Field>

      <Field invalid={touched && !selectedDate}>
        <FieldLabel>Date de la demande</FieldLabel>
        <DatePicker
          date={selectedDate}
          setDate={setSelectedDate}
          placeholder="Sélectionner une date"
        />
        {touched && !selectedDate && (
          <FieldError>La date est requise</FieldError>
        )}
      </Field>

      <Field invalid={touched && reason.length > 0 && reason.length < 10}>
        <FieldLabel>Motif de la résiliation</FieldLabel>
        <Textarea
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder="Expliquez le motif de la demande de résiliation..."
          className="min-h-[120px]"
          required
        />
        {touched && reason.length > 0 && reason.length < 10 && (
          <FieldError>Le motif doit contenir au moins 10 caractères</FieldError>
        )}
      </Field>

      <Field invalid={touched && selectedFiles.length === 0}>
        <FieldLabel>Pièces jointes (obligatoire)</FieldLabel>
        <FileUploadManager 
          value={selectedFiles}
          onChange={setSelectedFiles}
          maxFiles={5}
        />
        {touched && selectedFiles.length === 0 && (
          <FieldError>Au moins une pièce jointe est requise</FieldError>
        )}
      </Field>

      <div className="flex justify-end gap-2 pt-4">
        <Button
          type="submit"
          isLoading={isCreating}
          disabled={!isValid}
        >
          Soumettre la demande
        </Button>
      </div>
    </form>
  );
}
