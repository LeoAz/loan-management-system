import React, { useMemo, useState, useCallback } from 'react';
import { toast } from 'sonner';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, FolderOpen, AlertTriangle } from 'lucide-react';
import { useNavigate } from '@tanstack/react-router';
import { useAuth } from '@/features/auth/hooks/use-auth';
import { format } from 'date-fns';

import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  Tabs, 
  TabsList, 
  TabsTrigger, 
  TabsContent 
} from '@/components/ui/tabs';
import {
  AlertDialog,
  AlertDialogPopup,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogClose,
} from '@/components/ui/alert-dialog';

import { loanService } from '../api/loan-service';
import { FileUploadModal } from './file-upload-modal';
import { DocumentPreviewSheet } from './document-preview-sheet';
import type { LoanFolder, LoanActivity, Stakeholder, LoanType, Country, RepaymentPlan, Repayment } from '../types';
import type { LoanFolderResource, IncludedResource, JsonApiRelationship } from '../api/loan-service';

import { LoanHeader } from './loan-details/loan-header';
import { LoanActivityTimeline } from './loan-details/loan-activity-timeline';
import { LoanDetailsTab } from './loan-details/loan-details-tab';
import { LoanRepaymentsTab } from './loan-details/loan-repayments-tab';
import { LoanValidationAlert } from './loan-details/loan-validation-alert';
import { getRelId, findIncluded, UPLOADED_CATEGORIES, statusConfig } from './loan-details/utils';
import { useLoanFolderActions } from '../hooks/use-loan-folder-actions';

interface Document {
  id: string;
  attributes: {
    filename: string;
    category: string;
    download_url?: string;
  };
}

export function LoanDetailsView({ folderId }: { folderId: string }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { role } = useAuth();
  const isSuperAdmin = (role ?? '').toLowerCase() === 'super_admin';
  const isAdmin = (role ?? '').toLowerCase() === 'administrateur';
  const canRecalculate = isSuperAdmin || isAdmin;

  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [showAllActivities, setShowAllActivities] = useState(false);
  const [previewDoc, setPreviewDoc] = useState<{ id: string; filename: string; download_url?: string; category?: string } | null>(null);
  const [docToDelete, setDocToDelete] = useState<{ id: string; filename: string } | null>(null);
  const [, setIsRepaymentSheetOpen] = useState(false);
  const [amortStartDate, setAmortStartDate] = useState<string>('');

  const { 
    submitMutation, 
    validateMutation, 
    rejectMutation, 
    regeneratePlansMutation,
    deleteDocumentMutation 
  } = useLoanFolderActions(folderId);

  const { data: folderData, isLoading: isLoadingFolder } = useQuery<LoanFolderResource>({
    queryKey: ['loan_folder', folderId],
    queryFn: () => loanService.getLoanFolder(folderId),
  });

  const { data: documentsData, isLoading: isLoadingDocs } = useQuery<Document[]>({
    queryKey: ['loan_folder_documents', folderId],
    queryFn: () => loanService.getLoanFolderDocuments(folderId) as Promise<Document[]>,
    refetchInterval: (query) => {
      if (!query.state.data || query.state.data.length === 0) return 5000;
      return 15000;
    },
  });

  const { data: activitiesData, isLoading: isLoadingActivities } = useQuery<{
    data: Array<{ id: string; attributes: Record<string, unknown>; relationships?: Record<string, JsonApiRelationship> }>;
    included?: IncludedResource[];
  }>({
    queryKey: ['loan_folder_activities', folderId],
    queryFn: () => loanService.getLoanFolderActivities(folderId),
  });

  const showFinancial = folderData?.attributes.status === 'validated' || folderData?.attributes.status === 'closed';

  const { data: repaymentPlans, isLoading: isLoadingPlans } = useQuery<RepaymentPlan[]>({
    queryKey: ['repayment_plans', folderId],
    queryFn: () => loanService.getRepaymentPlans(folderId),
    enabled: showFinancial,
  });

  const { data: repayments, isLoading: isLoadingRepayments } = useQuery<Repayment[]>({
    queryKey: ['repayments', folderId],
    queryFn: () => loanService.getRepayments(folderId),
    enabled: showFinancial,
  });

  const folder = useMemo(() => {
    if (!folderData) return null;

    const attr = folderData.attributes;
    return {
      ...attr,
      id: folderData.id,
      applicant: findIncluded<Stakeholder>(folderData, 'stakeholder', getRelId(folderData, 'applicant')) || (attr.applicant as unknown as Stakeholder),
      guarantor: findIncluded<Stakeholder>(folderData, 'stakeholder', getRelId(folderData, 'guarantor')) || (attr.guarantor as unknown as Stakeholder | null),
      loan_type: findIncluded<LoanType>(folderData, 'loan_type', getRelId(folderData, 'loan_type')) || (attr.loan_type as unknown as LoanType),
      country: findIncluded<Country>(folderData, 'country', getRelId(folderData, 'country')) || (attr.country as unknown as Country),
    } as LoanFolder;
  }, [folderData]);

  const attachedDocs = useMemo(() => {
    if (!documentsData) return [];
    return documentsData.filter((doc) => UPLOADED_CATEGORIES.includes(doc.attributes.category));
  }, [documentsData]);

  const generatedDocs = useMemo(() => {
    if (!documentsData) return [];
    return documentsData.filter((doc) => !UPLOADED_CATEGORIES.includes(doc.attributes.category));
  }, [documentsData]);

  const activities = useMemo(() => {
    if (!activitiesData?.data) return [];

    type UserAttrs = { first_name?: string; last_name?: string; email?: string };
    const includedMap = new Map<string, Record<string, unknown>>();
    activitiesData.included?.forEach((inc) => {
      includedMap.set(`${inc.type}:${inc.id}`, inc.attributes);
    });

    return activitiesData.data
      .map((item) => {
        const userRef = item.relationships?.user?.data;
        const userId = userRef && !Array.isArray(userRef) ? userRef.id : undefined;
        const userAttrs = userId ? (includedMap.get(`user:${userId}`) as unknown as UserAttrs | undefined) : undefined;

        return {
          ...(item.attributes as Record<string, unknown>),
          id: item.id,
          user: userAttrs && userId
            ? {
                id: userId,
                first_name: userAttrs.first_name || '',
                last_name: userAttrs.last_name || '',
                email: userAttrs.email || '',
              }
            : null,
        } as LoanActivity;
      })
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  }, [activitiesData]);

  const nextPlan = useMemo(() => {
    if (!repaymentPlans || repaymentPlans.length === 0) return null;
    return repaymentPlans.find(p => p.status === 'pending' || p.status === 'partially_paid') || null;
  }, [repaymentPlans]);

  React.useEffect(() => {
    const d = (folderData?.attributes.start_date as string | undefined) || format(new Date(), 'yyyy-MM-dd');
    setAmortStartDate(d);
  }, [folderData?.attributes.start_date]);

  const handleFilesChange = useCallback((files: File[]) => {
    setSelectedFiles(files);
  }, []);

  const handleUpload = useCallback(async (filesWithCategories: { file: File; category: string }[]) => {
    if (filesWithCategories.length === 0) return;
    setIsUploading(true);

    try {
      for (const { file, category } of filesWithCategories) {
        await loanService.createDocument({
          owner_type: 'LoanFolder',
          owner_id: folderId,
          category,
          file,
        });
      }

      toast.success(`${filesWithCategories.length} fichier(s) uploadé(s)`);
      setSelectedFiles([]);
      setIsUploadModalOpen(false);

      // Invalider immédiatement le cache pour rafraîchir la liste
      queryClient.invalidateQueries({ queryKey: ['loan_folder_documents', folderId] });
      queryClient.invalidateQueries({ queryKey: ['loan_folder_activities', folderId] });

      // Rafraîchir à nouveau après 3s pour le traitement asynchrone
      setTimeout(() => {
        queryClient.invalidateQueries({ queryKey: ['loan_folder_documents', folderId] });
        queryClient.invalidateQueries({ queryKey: ['loan_folder_activities', folderId] });
      }, 3000);
    } catch {
      toast.error("Erreur lors de l'upload");
    } finally {
      setIsUploading(false);
    }
  }, [folderId]);

  const handleRemoveFileFromSelection = useCallback((index: number) => {
    setSelectedFiles(prev => prev.filter((_, i) => i !== index));
  }, []);

  const handleDeleteDocument = useCallback(async () => {
    if (!docToDelete) return;
    deleteDocumentMutation.mutate(docToDelete.id);
    setDocToDelete(null);
  }, [docToDelete, deleteDocumentMutation]);

  if (isLoadingFolder) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-spin rounded-full h-8 w-8 border-2 border-primary border-t-transparent" />
      </div>
    );
  }

  if (!folder) {
    return (
      <div className="text-center py-20">
        <p className="text-muted-foreground mb-4">Dossier introuvable</p>
        <Button variant="outline" onClick={() => navigate({ to: '/gestion-dossiers' })}>
          Retour
        </Button>
      </div>
    );
  }

  const statusConf = statusConfig[folder.status] || statusConfig.creation;

  return (
    <div className="space-y-6 pb-8">
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-4">
          <Button 
            variant="ghost" 
            size="icon" 
            onClick={() => navigate({ to: '/gestion-dossiers' })}
            className="h-9 w-9"
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
              <FolderOpen className="h-5 w-5 text-primary" />
            </div>
            <div>
              <div className="flex items-center gap-2.5">
                <h1 className="text-lg font-semibold tracking-tight">{folder.folder_number}</h1>
                <Badge variant={statusConf.variant} size="sm">{statusConf.label}</Badge>
              </div>
              <p className="text-sm text-muted-foreground mt-0.5">
                {folder.loan_type?.name} · {folder.country?.name}
              </p>
            </div>
          </div>
        </div>

        <LoanHeader
          folder={folder}
          isSuperAdmin={isSuperAdmin}
          canRecalculate={canRecalculate}
          submitMutation={submitMutation}
          validateMutation={validateMutation}
          rejectMutation={rejectMutation}
          regeneratePlansMutation={regeneratePlansMutation}
          amortStartDate={amortStartDate}
          setAmortStartDate={setAmortStartDate}
          attachedDocs={attachedDocs}
        />
      </div>

      <LoanValidationAlert folder={folder} attachedDocs={attachedDocs} />

      <Tabs defaultValue="details">
        <TabsList className="w-fit">
          <TabsTrigger value="details">Détails du dossier</TabsTrigger>
          <TabsTrigger value="repayments">Etat des remboursements</TabsTrigger>
        </TabsList>

        <TabsContent value="details" className="mt-6">
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
            <div className="lg:col-span-1">
              <div className="lg:sticky lg:top-24">
                <LoanActivityTimeline
                  activities={activities}
                  isLoading={isLoadingActivities}
                  showAllActivities={showAllActivities}
                  setShowAllActivities={setShowAllActivities}
                />
              </div>
            </div>

            <div className="lg:col-span-3">
              <LoanDetailsTab
                folder={folder}
                attachedDocs={attachedDocs}
                isLoadingDocs={isLoadingDocs}
                selectedFiles={selectedFiles}
                isUploading={isUploading}
                handleFilesChange={handleFilesChange}
                setIsUploadModalOpen={setIsUploadModalOpen}
                setPreviewDoc={setPreviewDoc}
                setDocToDelete={setDocToDelete}
                generatedDocs={generatedDocs}
                isLoadingGenerated={isLoadingDocs}
              />
            </div>
          </div>
        </TabsContent>

        <TabsContent value="repayments" className="mt-6">
          <LoanRepaymentsTab
            folder={folder}
            showFinancial={showFinancial}
            repaymentPlans={repaymentPlans || []}
            repayments={repayments || []}
            isLoadingPlans={isLoadingPlans}
            isLoadingRepayments={isLoadingRepayments}
            nextPlan={nextPlan}
            setIsRepaymentSheetOpen={setIsRepaymentSheetOpen}
          />
        </TabsContent>
      </Tabs>

      <DocumentPreviewSheet
        isOpen={!!previewDoc}
        onOpenChange={(open) => !open && setPreviewDoc(null)}
        document={previewDoc}
      />

      <FileUploadModal
        isOpen={isUploadModalOpen}
        onClose={() => setIsUploadModalOpen(false)}
        files={selectedFiles}
        onUpload={handleUpload}
        isUploading={isUploading}
        onRemoveFile={handleRemoveFileFromSelection}
      />

      <AlertDialog open={!!docToDelete} onOpenChange={(open) => !open && setDocToDelete(null)}>
        <AlertDialogPopup>
          <AlertDialogHeader>
            <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-red-100 mb-3">
              <AlertTriangle className="h-5 w-5 text-red-600" />
            </div>
            <AlertDialogTitle className="text-center">Supprimer le document ?</AlertDialogTitle>
            <AlertDialogDescription className="text-center">
              <span className="font-medium text-foreground">"{docToDelete?.filename}"</span>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogClose render={<Button variant="outline">Annuler</Button>} />
            <Button variant="destructive" onClick={handleDeleteDocument}>
              Supprimer
            </Button>
          </AlertDialogFooter>
        </AlertDialogPopup>
      </AlertDialog>
    </div>
  );
}
