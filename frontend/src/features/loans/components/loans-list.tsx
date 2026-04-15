import { useEffect, useState, useCallback, useMemo } from 'react';
import { format as formatDate } from 'date-fns';
import { Pagination, PaginationContent, PaginationItem, PaginationLink, PaginationPrevious, PaginationNext } from '@/components/ui/pagination';
import { Button } from '@/components/ui/button';
import { AlertDialog, AlertDialogContent, AlertDialogHeader, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter, AlertDialogClose } from '@/components/ui/alert-dialog';
import { loanService } from '../api/loan-service';
import type { LoanFolder, Country, Stakeholder, LoanType } from '../types';
import type { IncludedResource, JsonApiRelationship } from '../api/loan-service';
import { useLoanFolders } from '../hooks/use-loan-folders';
import { useLoansFilters } from '../hooks/use-loans-filters';
import { useLoansActions } from '../hooks/use-loans-actions';
import { LoansListFilters } from './loans-list-filters';
import { LoansListEmpty } from './loans-list-empty';
import { LoansListLoading } from './loans-list-loading';
import { LoanCard } from './loan-card';

interface LoansListProps {
  status?: string;
  onCountsChange?: (counts: Record<string, number>) => void;
}

export function LoansList({ status: initialStatus, onCountsChange }: LoansListProps) {
  const [countries, setCountries] = useState<Country[]>([]);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  
  // Custom hooks
  const {
    page,
    query,
    debouncedQuery,
    status,
    sort,
    direction,
    countryId,
    dateRange,
    setPage,
    setQuery,
    setSort,
    setDirection,
    setCountryId,
    setDateRange,
  } = useLoansFilters(initialStatus);

  // Fetch loan folders
  const { data, isLoading, refetch } = useLoanFolders({ 
    page, 
    per_page: 10,
    query: debouncedQuery || undefined, 
    status: status || undefined, 
    sort, 
    direction,
    country_id: countryId !== 'all' ? countryId : undefined,
    created_from: dateRange?.from ? formatDate(dateRange.from, 'yyyy-MM-dd') : undefined,
    created_to: dateRange?.to ? formatDate(dateRange.to, 'yyyy-MM-dd') : undefined,
  });

  // Actions
  const { handleEdit, handleDelete, handleValidate, handleReject } = useLoansActions((id) => {
    setDeleteId(id);
  });

  // Fetch countries on mount
  useEffect(() => {
    loanService.getCountries()
      .then(setCountries)
      .catch(console.error);
  }, []);

  // Notify parent of status counts
  const counts = (data?.meta?.status_counts as Record<string, number> | undefined) || {};
  useEffect(() => {
    if (onCountsChange && counts && Object.keys(counts).length > 0) {
      const handle = requestAnimationFrame(() => {
        onCountsChange(counts);
      });
      return () => cancelAnimationFrame(handle);
    }
  }, [counts, onCountsChange]);

  // Transform JSON:API response
  const items = useMemo<LoanFolder[]>(() => {
    if (!data?.data) return [];

    const includedMap = new Map<string, Record<string, unknown>>();
    const included = (data.included || []) as IncludedResource[];
    
    included.forEach((inc) => {
      includedMap.set(`${inc.type}:${inc.id}`, inc.attributes);
    });

    const getRelId = (rels: Record<string, JsonApiRelationship> | undefined, name: string): string | undefined => {
      const ref = rels?.[name]?.data;
      return ref && !Array.isArray(ref) ? ref.id : undefined;
    };

    const findIncluded = <T extends Record<string, unknown>>(type: string, id: string | undefined): T | undefined => {
      if (!id) return undefined;
      return includedMap.get(`${type}:${id}`) as unknown as T | undefined;
    };

    return data.data.map((item) => {
      const attributes = item.attributes;
      const relationships = item.relationships as Record<string, JsonApiRelationship> | undefined;

      return {
        ...attributes,
        id: item.id,
        applicant: findIncluded<Stakeholder>('stakeholder', getRelId(relationships, 'applicant')) || attributes.applicant,
        guarantor: findIncluded<Stakeholder>('stakeholder', getRelId(relationships, 'guarantor')) ?? (attributes.guarantor ?? null),
        loan_type: findIncluded<LoanType>('loan_type', getRelId(relationships, 'loan_type')) || attributes.loan_type,
        country: findIncluded<Country>('country', getRelId(relationships, 'country')) || attributes.country,
      } as LoanFolder;
    });
  }, [data]);

  // Delete handler
  const confirmDelete = useCallback(async () => {
    if (!deleteId) return;
    try {
      await loanService.deleteLoanFolder(deleteId);
      setDeleteId(null);
      await refetch();
    } catch (e) {
      console.error(e);
    }
  }, [deleteId, refetch]);

  // Sort handler
  const handleSortChange = useCallback((newSort: typeof sort, newDirection: typeof direction) => {
    setSort(newSort);
    setDirection(newDirection);
  }, [setSort, setDirection]);

  return (
    <div className="flex flex-col gap-6">
      <LoansListFilters
        query={query}
        countryId={countryId}
        dateRange={dateRange}
        sort={sort}
        direction={direction}
        countries={countries}
        onQueryChange={setQuery}
        onCountryChange={setCountryId}
        onDateRangeChange={setDateRange}
        onSortChange={handleSortChange}
      />

      {isLoading ? (
        <LoansListLoading />
      ) : items.length === 0 ? (
        <LoansListEmpty />
      ) : (
        <div className="flex flex-col gap-4">
          {items.map((folder) => (
            <LoanCard
              key={folder.id}
              folder={folder}
              onEdit={handleEdit}
              onDelete={handleDelete}
              onValidate={handleValidate}
              onReject={handleReject}
            />
          ))}
        </div>
      )}

      {data?.meta && ((data.meta.pages ?? data.meta.total_pages ?? 1) > 1) && (
        <Pagination>
          <PaginationContent>
            <PaginationItem>
              <PaginationPrevious 
                className="cursor-pointer"
                onClick={() => setPage(Math.max(1, page - 1))} 
              />
            </PaginationItem>
            {Array.from({ length: (data.meta.pages ?? data.meta.total_pages ?? 1) }).map((_, i) => (
              <PaginationItem key={i}>
                <PaginationLink 
                  isActive={(data.meta.page ?? data.meta.current_page ?? 1) === i + 1} 
                  onClick={() => setPage(i + 1)}
                  className="cursor-pointer"
                >
                  {i + 1}
                </PaginationLink>
              </PaginationItem>
            ))}
            <PaginationItem>
              <PaginationNext 
                className="cursor-pointer"
                onClick={() => setPage(Math.min((data.meta.pages ?? data.meta.total_pages ?? 1), page + 1))} 
              />
            </PaginationItem>
          </PaginationContent>
        </Pagination>
      )}

      <AlertDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Supprimer le dossier</AlertDialogTitle>
            <AlertDialogDescription>
              Cette action est irréversible. Confirmez la suppression de ce dossier.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogClose render={<Button variant="outline">Annuler</Button>} />
            <Button variant="destructive" onClick={confirmDelete}>Supprimer</Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
