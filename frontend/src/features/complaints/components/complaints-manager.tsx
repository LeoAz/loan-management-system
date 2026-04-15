import { DataTable, type ColumnDef } from '@/components/shared/data-table';
import type { Complaint, ComplaintStatus } from '../types';
import { statusLabels, statusVariants } from './complaint-utils';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { MoreHorizontal, Check, X, Trash, Eye, Plus } from "lucide-react";
import { useState } from 'react';
import {
  Sheet,
  SheetClose,
  SheetHeader,
  SheetTitle,
  SheetDescription,
  SheetPanel,
  SheetFooter,
  SheetPopup,
  SheetTrigger,
} from "@/components/ui/sheet";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogClose,
} from "@/components/ui/alert-dialog";
import { ComplaintFormFields } from './complaint-form';
import { useComplaints } from '../hooks/use-complaints';
import { useComplaintActions } from '../hooks/use-complaint-actions';
import { useAuth } from '@/features/auth/hooks/use-auth';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ComplaintDetail } from './complaint-detail';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { useAvailableCountries } from '@/features/countries/hooks/use-countries';
import { ComplaintListFilters } from './complaint-list-filters';
import type { DateRange } from 'react-day-picker';
import { format } from 'date-fns';

export function ComplaintsManager() {
  const [page, setPage] = useState(1);
  const [perPage] = useState(20);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [isApproveDialogOpen, setIsApproveDialogOpen] = useState(false);
  const [isRejectDialogOpen, setIsRejectDialogOpen] = useState(false);
  const [isDetailSheetOpen, setIsDetailSheetOpen] = useState(false);
  const [isCreateSheetOpen, setIsCreateSheetOpen] = useState(false);
  const [selectedComplaint, setSelectedComplaint] = useState<Complaint | null>(null);
  const [statusFilter, setStatusFilter] = useState<ComplaintStatus | 'all'>('all');
  const [countryId, setCountryId] = useState<string>('all');
  const [dateRange, setDateRange] = useState<DateRange | undefined>();
  const [adminComment, setAdminComment] = useState('');

  const { data: countries = [] } = useAvailableCountries();

  const { data, isLoading } = useComplaints({
    page,
    per_page: perPage,
    status: statusFilter === 'all' ? undefined : statusFilter,
    country_id: countryId === 'all' ? undefined : countryId,
    start_date: dateRange?.from ? format(dateRange.from, 'yyyy-MM-dd') : undefined,
    end_date: dateRange?.to ? format(dateRange.to, 'yyyy-MM-dd') : undefined,
  });

  const { role, hasAnyRole } = useAuth();
  const canAct = !!role && hasAnyRole(['super_admin', 'administrator', 'supervisor']);
  const canCreate = !!role;

  const { deleteComplaint, approveComplaint, rejectComplaint, isDeleting, isApproving, isRejecting } = useComplaintActions();

  const complaints = data?.data?.map((item) => ({
    ...item.attributes,
    id: item.id,
  })) || [];

  const meta = data?.meta || { page: 1, pages: 1, count: 0 };

  const handleDelete = async () => {
    if (selectedComplaint) {
      try {
        await deleteComplaint(selectedComplaint.id);
        setIsDeleteDialogOpen(false);
        setSelectedComplaint(null);
      } catch {}
    }
  };

  const handleApprove = async () => {
    if (selectedComplaint) {
      try {
        await approveComplaint({ id: selectedComplaint.id, comment: adminComment });
        setIsApproveDialogOpen(false);
        setSelectedComplaint(null);
        setAdminComment('');
      } catch {}
    }
  };

  const handleReject = async () => {
    if (selectedComplaint) {
      if (!adminComment.trim()) return;
      try {
        await rejectComplaint({ id: selectedComplaint.id, comment: adminComment });
        setIsRejectDialogOpen(false);
        setSelectedComplaint(null);
        setAdminComment('');
      } catch {}
    }
  };

  const columns: ColumnDef<Complaint>[] = [
    {
      header: 'DOSSIER',
      accessorKey: 'loan_folder_number',
      sortable: true,
      cell: (c) => <span className="font-mono font-medium text-sm">{c.loan_folder_number}</span>,
    },
    {
      header: 'DATE',
      accessorKey: 'complaint_date',
      sortable: true,
      cell: (c) => <span className="text-sm">{new Date(c.complaint_date).toLocaleDateString('fr-FR')}</span>,
    },
    {
      header: 'MOTIF',
      accessorKey: 'reason',
      cell: (c) => (
        <span className="max-w-[300px] truncate block text-sm" title={c.reason}>
          {c.reason}
        </span>
      ),
    },
    {
      header: 'STATUT',
      accessorKey: 'status',
      cell: (c) => (
        <Badge variant={statusVariants[c.status]} size="sm">
          {statusLabels[c.status]}
        </Badge>
      ),
    },
    {
      header: 'CRÉÉ PAR',
      accessorKey: 'created_by_name',
      cell: (c) => <span className="text-sm">{c.created_by_name}</span>,
    },
    {
      header: 'TRAITEMENT',
      accessorKey: 'processed_by_name',
      cell: (c) => <span className="text-sm text-muted-foreground">{c.processed_by_name || '—'}</span>,
    },
    {
      header: '',
      id: 'actions',
      accessorKey: 'actions',
      cell: (c) => (
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <Button variant="ghost" size="icon-xs">
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            }
          />
          <DropdownMenuContent align="end">
            <DropdownMenuLabel>Actions</DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => navigator.clipboard.writeText(c.id)}>
              Copier l'ID
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => { setSelectedComplaint(c); setIsDetailSheetOpen(true); }}>
              <Eye className="mr-2 h-4 w-4" />
              Voir les détails
            </DropdownMenuItem>
            {canAct && c.status === 'pending' && (
              <>
                <DropdownMenuSeparator />
                <DropdownMenuItem 
                  className="text-emerald-600 focus:text-emerald-600"
                  onClick={() => { setSelectedComplaint(c); setAdminComment(''); setIsApproveDialogOpen(true); }}
                >
                  <Check className="mr-2 h-4 w-4" />
                  Approuver
                </DropdownMenuItem>
                <DropdownMenuItem 
                  className="text-red-600 focus:text-red-600"
                  onClick={() => { setSelectedComplaint(c); setAdminComment(''); setIsRejectDialogOpen(true); }}
                >
                  <X className="mr-2 h-4 w-4" />
                  Rejeter
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem 
                  className="text-red-600 focus:text-red-600"
                  onClick={() => { setSelectedComplaint(c); setIsDeleteDialogOpen(true); }}
                >
                  <Trash className="mr-2 h-4 w-4" />
                  Supprimer
                </DropdownMenuItem>
              </>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      ),
    },
  ];

  return (
    <>
      <Sheet open={isCreateSheetOpen} onOpenChange={setIsCreateSheetOpen}>
        <div className="space-y-6">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">Demandes de résiliation</h1>
            <p className="text-sm text-muted-foreground">Gérez les demandes de résiliation des dossiers de prêt.</p>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <Tabs value={statusFilter} onValueChange={(v) => { setStatusFilter(v as ComplaintStatus | 'all'); setPage(1); }}>
              <TabsList>
                <TabsTrigger value="all">Toutes</TabsTrigger>
                <TabsTrigger value="pending">En attente</TabsTrigger>
                <TabsTrigger value="approved">Approuvées</TabsTrigger>
                <TabsTrigger value="rejected">Rejetées</TabsTrigger>
              </TabsList>
            </Tabs>

            <ComplaintListFilters 
              countryId={countryId}
              dateRange={dateRange}
              countries={countries}
              onCountryChange={(id) => { setCountryId(id); setPage(1); }}
              onDateRangeChange={(range) => { setDateRange(range); setPage(1); }}
            />
          </div>

          <DataTable
            columns={columns}
            data={complaints}
            isLoading={isLoading}
            searchPlaceholder="Rechercher par dossier..."
            pagination={{
              currentPage: meta.page,
              totalPages: meta.pages,
              totalCount: meta.count,
              onPageChange: setPage,
              perPage,
            }}
            actions={
              canCreate ? (
                <SheetTrigger
                  render={
                    <Button>
                      <Plus className="h-4 w-4" />
                      Nouvelle demande
                    </Button>
                  }
                />
              ) : undefined
            }
          />
        </div>

        <SheetPopup variant="inset">
          <SheetHeader>
            <SheetTitle>Nouvelle demande de résiliation</SheetTitle>
            <SheetDescription>
              Créez une demande de résiliation pour un dossier de prêt validé.
            </SheetDescription>
          </SheetHeader>
          <SheetPanel>
            <ComplaintFormFields onSuccess={() => setIsCreateSheetOpen(false)} />
          </SheetPanel>
        </SheetPopup>
      </Sheet>

      <Sheet open={isDetailSheetOpen} onOpenChange={setIsDetailSheetOpen}>
        <SheetPopup variant="inset" className="sm:max-w-xl">
          <SheetHeader>
            <SheetTitle>Détails de la demande</SheetTitle>
          </SheetHeader>
          <SheetPanel>
            {selectedComplaint && <ComplaintDetail complaint={selectedComplaint} />}
          </SheetPanel>
          <SheetFooter>
            <SheetClose render={<Button variant="outline">Fermer</Button>} />
          </SheetFooter>
        </SheetPopup>
      </Sheet>

      <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Supprimer la demande ?</AlertDialogTitle>
            <AlertDialogDescription>
              Cette action supprimera définitivement la demande pour le dossier 
              <span className="font-semibold">{selectedComplaint?.loan_folder_number}</span>.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogClose render={<Button variant="outline">Annuler</Button>} />
            <Button variant="destructive" onClick={handleDelete} isLoading={isDeleting}>
              Supprimer
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={isApproveDialogOpen} onOpenChange={setIsApproveDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Approuver la demande</AlertDialogTitle>
            <AlertDialogDescription>
              Approuver la résiliation du dossier <span className="font-semibold">{selectedComplaint?.loan_folder_number}</span> ?
              Les échéances restantes seront annulées.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="pb-2 px-6">
            <Label className="text-xs">Commentaire (optionnel)</Label>
            <Textarea
              placeholder="Ajouter un commentaire..."
              value={adminComment}
              onChange={(e) => setAdminComment(e.target.value)}
              className="mt-1.5"
              rows={3}
            />
          </div>
          <AlertDialogFooter>
            <AlertDialogClose render={<Button variant="outline">Annuler</Button>} />
            <Button variant="success" onClick={handleApprove} isLoading={isApproving}>
              <Check className="h-4 w-4" />
              Approuver
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={isRejectDialogOpen} onOpenChange={setIsRejectDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Rejeter la demande</AlertDialogTitle>
            <AlertDialogDescription>
              Fournissez un motif de rejet pour le dossier <span className="font-semibold">{selectedComplaint?.loan_folder_number}</span>.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="pb-2 px-6">
            <Label className="text-xs">Motif du rejet *</Label>
            <Textarea
              placeholder="Expliquez le motif du rejet..."
              value={adminComment}
              onChange={(e) => setAdminComment(e.target.value)}
              className="mt-1.5"
              rows={3}
              required
            />
          </div>
          <AlertDialogFooter>
            <AlertDialogClose render={<Button variant="outline">Annuler</Button>} />
            <Button variant="destructive" onClick={handleReject} isLoading={isRejecting} disabled={!adminComment.trim()}>
              Rejeter
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
