import React from 'react';
import { 
  Banknote, 
  CheckCircle2, 
  Clock, 
  CreditCard, 
  History, 
  Table as TableIcon, 
  AlertTriangle,
  FileText,
  Pencil,
  ShieldCheck,
  XCircle,
  MoreVertical,
  Trash2,
  Plus,
  Eye,
  AlertCircle,
  Loader2,
  Download,
  Calendar,
  Sparkles
} from 'lucide-react';
import { toast } from 'sonner';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { loanService } from '../../api/loan-service';
import { useAuth } from '@/features/auth/hooks/use-auth';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableHeader,
  TableBody,
  TableFooter,
  TableHead,
  TableRow,
  TableCell,
} from '@/components/ui/table';
import { 
  AlertDialog, 
  AlertDialogPopup, 
  AlertDialogHeader, 
  AlertDialogTitle, 
  AlertDialogDescription, 
  AlertDialogFooter, 
  AlertDialogClose 
} from '@/components/ui/alert-dialog';
import { formatAmount, formatDateFull, formatDate } from './utils';
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert';
import { cn } from '@/lib/utils';
import { Sheet, SheetPopup, SheetHeader as SheetHeaderUI, SheetTitle, SheetPanel, SheetClose, SheetFooter } from '@/components/ui/sheet';
import { 
  DropdownMenu, 
  DropdownMenuTrigger, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuLabel, 
  DropdownMenuSeparator 
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { DatePicker } from '@/components/ui/datepicker';
import { FileUploadManager } from '../file-upload-manager';
import { format, parseISO } from 'date-fns';
import type { LoanFolder, RepaymentPlan, Repayment } from '../../types';

interface LoanRepaymentsTabProps {
  folder: LoanFolder;
  showFinancial: boolean;
  repaymentPlans: RepaymentPlan[];
  repayments: Repayment[];
  isLoadingPlans: boolean;
  isLoadingRepayments: boolean;
  nextPlan: RepaymentPlan | null;
  setIsRepaymentSheetOpen: (open: boolean) => void;
}

const ProgressRing = ({ progress, size = 120, strokeWidth = 8 }: { progress: number; size?: number; strokeWidth?: number }) => {
  const radius = (size - strokeWidth) / 2;
  const circumference = radius * 2 * Math.PI;
  const offset = circumference - (progress / 100) * circumference;

  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg className="transform -rotate-90" width={size} height={size}>
        <circle
          className="text-muted"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          fill="none"
          r={radius}
          cx={size / 2}
          cy={size / 2}
        />
        <circle
          className="text-emerald-500 transition-all duration-500"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          fill="none"
          r={radius}
          cx={size / 2}
          cy={size / 2}
          style={{ strokeDasharray: circumference, strokeDashoffset: offset }}
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">
        <span className="text-2xl font-bold tabular-nums">{progress}%</span>
      </div>
    </div>
  );
};

export const LoanRepaymentsTab: React.FC<LoanRepaymentsTabProps> = ({
  folder,
  showFinancial,
  repaymentPlans,
  repayments,
  isLoadingPlans,
  isLoadingRepayments,
  nextPlan,
  setIsRepaymentSheetOpen
}) => {
  const queryClient = useQueryClient();
  const { role } = useAuth();
  const isAdmin = role === 'administrateur' || role === 'super_admin';

  const [isLocalRepaymentSheetOpen, setIsLocalRepaymentSheetOpen] = React.useState(false);
  const [editingRepayment, setEditingRepayment] = React.useState<Repayment | null>(null);
  const [repaymentToDelete, setRepaymentToDelete] = React.useState<Repayment | null>(null);
  const [viewingProof, setViewingProof] = React.useState<{ url: string; filename?: string } | null>(null);
  const [activeSection, setActiveSection] = React.useState<'history' | 'schedule'>('history');

  const [amount, setAmount] = React.useState('');
  const [paymentDate, setPaymentDate] = React.useState(new Date().toISOString().split('T')[0]);
  const [paymentMethod, setPaymentMethod] = React.useState('transfer');
  const [reference, setReference] = React.useState('');
  const [notes, setNotes] = React.useState('');
  const [paymentDateObj, setPaymentDateObj] = React.useState<Date | undefined>(new Date());
  const [proofFile, setProofFile] = React.useState<File | null>(null);
  const [isUploadingProof, setIsUploadingProof] = React.useState(false);
  const [showDocumentError, setShowDocumentError] = React.useState(false);
  const [isVerifyingS3, setIsVerifyingS3] = React.useState(false);

  const resetForm = () => {
    setAmount('');
    setPaymentDate(new Date().toISOString().split('T')[0]);
    setPaymentDateObj(new Date());
    setPaymentMethod('transfer');
    setReference('');
    setNotes('');
    setProofFile(null);
    setEditingRepayment(null);
    setShowDocumentError(false);
  };

  const createMutation = useMutation({
    mutationFn: (payload: { amount: number; payment_date: string; payment_method?: string; reference_number?: string; notes?: string }) => 
      loanService.createRepayment(folder.id, payload),
    onSuccess: () => {
      toast.success('Remboursement enregistré');
      queryClient.invalidateQueries({ queryKey: ['repayments', folder.id] });
      queryClient.invalidateQueries({ queryKey: ['repayment_plans', folder.id] });
      queryClient.invalidateQueries({ queryKey: ['loan_folder', folder.id] });
      setIsLocalRepaymentSheetOpen(false);
      resetForm();
    },
    onError: (error: { response?: { data?: { error?: string } } }) => 
      toast.error(error.response?.data?.error || 'Erreur lors de l\'enregistrement')
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string, payload: { payment_method?: string; reference_number?: string; notes?: string } }) => 
      loanService.updateRepayment(folder.id, id, payload),
    onSuccess: () => {
      toast.success('Remboursement mis à jour');
      queryClient.invalidateQueries({ queryKey: ['repayments', folder.id] });
      setIsLocalRepaymentSheetOpen(false);
      resetForm();
    },
    onError: () => toast.error('Erreur lors de la mise à jour')
  });

  const validateMutation = useMutation({
    mutationFn: (id: string) => loanService.validateRepayment(folder.id, id),
    onSuccess: () => {
      toast.success('Remboursement validé');
      queryClient.invalidateQueries({ queryKey: ['repayments', folder.id] });
    },
    onError: () => toast.error('Erreur lors de la validation')
  });

  const cancelMutation = useMutation({
    mutationFn: (id: string) => loanService.cancelRepayment(folder.id, id),
    onSuccess: () => {
      toast.success('Remboursement annulé');
      queryClient.invalidateQueries({ queryKey: ['repayments', folder.id] });
    },
    onError: () => toast.error('Erreur lors de l\'annulation')
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => loanService.deleteRepayment(folder.id, id),
    onSuccess: () => {
      toast.success('Remboursement supprimé');
      queryClient.invalidateQueries({ queryKey: ['repayments', folder.id] });
      queryClient.invalidateQueries({ queryKey: ['repayment_plans', folder.id] });
      queryClient.invalidateQueries({ queryKey: ['loan_folder', folder.id] });
    },
    onError: () => toast.error('Erreur lors de la suppression')
  });

  const handleDeleteRepayment = () => {
    if (repaymentToDelete) {
      deleteMutation.mutate(repaymentToDelete.id);
      setRepaymentToDelete(null);
    }
  };

  const handleEditClick = (repayment: Repayment) => {
    setEditingRepayment(repayment);
    setAmount(String(repayment.amount));
    setPaymentDate(repayment.payment_date);
    try { setPaymentDateObj(parseISO(repayment.payment_date)); } catch { setPaymentDateObj(new Date()); }
    setPaymentMethod(repayment.payment_method || 'transfer');
    setReference(repayment.reference_number || '');
    setNotes(repayment.notes || '');
    setIsLocalRepaymentSheetOpen(true);
  };

  const handleSubmit = async () => {
    if (!editingRepayment && nextPlan && Number(amount) < Number(nextPlan.total_amount)) {
      toast.error(`Le paiement partiel n'est pas autorisé. Le montant saisi (${formatAmount(Number(amount))} FCFA) doit être au moins égal au montant de la mensualité (${formatAmount(nextPlan.total_amount)} FCFA)`);
      return;
    }

    const fileToUpload = proofFile;
    
    if (!editingRepayment && !fileToUpload) {
      setShowDocumentError(true);
      return;
    }

    const pollDocumentStatus = async (owner_type: string, owner_id: string, category: string, filename: string) => {
      setIsVerifyingS3(true);
      const maxAttempts = 10;
      let attempts = 0;
      
      while (attempts < maxAttempts) {
        try {
          const res = await loanService.getDocumentStatus({ owner_type, owner_id, category, filename });
          if (res.status === 'uploaded') {
            setIsVerifyingS3(false);
            return true;
          }
        } catch (e) {
          console.error("Erreur lors de la vérification du document", e);
        }
        attempts++;
        await new Promise(resolve => setTimeout(resolve, 1000));
      }
      setIsVerifyingS3(false);
      return false;
    };

    if (editingRepayment) {
      try {
        await updateMutation.mutateAsync({
          id: editingRepayment.id,
          payload: { payment_method: paymentMethod, reference_number: reference, notes }
        });
        if (fileToUpload) {
          setIsUploadingProof(true);
          try {
            await loanService.createDocument({
              owner_type: 'Repayment',
              owner_id: editingRepayment.id,
              category: 'REPAYMENT_PROOF',
              file: fileToUpload,
            });
            toast.success('Preuve de paiement uploadée, vérification sur S3...');
            
            const isAvailable = await pollDocumentStatus('Repayment', editingRepayment.id, 'REPAYMENT_PROOF', fileToUpload.name);
            if (isAvailable) {
              toast.success('Preuve confirmée sur S3');
            } else {
              toast.warning('Le fichier est uploadé mais la confirmation S3 prend du temps.');
            }

            queryClient.invalidateQueries({ queryKey: ['loan_folder_documents', folder.id] });
            queryClient.invalidateQueries({ queryKey: ['repayments', folder.id] });
          } catch {
            toast.error("Échec de l'upload de la preuve");
          } finally {
            setIsUploadingProof(false);
          }
        }
      } catch {
        // erreur déjà toastee par onError de la mutation
      }
    } else {
      try {
        const created = await createMutation.mutateAsync({
          amount: Number(amount),
          payment_date: paymentDate,
          payment_method: paymentMethod,
          reference_number: reference,
          notes
        });
        const createdResult = created as { data?: { id?: string } } | { id?: string } | undefined;
        const repaymentId = createdResult?.data?.id || (createdResult as { id?: string })?.id;
        if (fileToUpload && repaymentId) {
          setIsUploadingProof(true);
          try {
            await loanService.createDocument({
              owner_type: 'Repayment',
              owner_id: String(repaymentId),
              category: 'REPAYMENT_PROOF',
              file: fileToUpload,
            });
            toast.success('Preuve de paiement uploadée, vérification sur S3...');

            const isAvailable = await pollDocumentStatus('Repayment', String(repaymentId), 'REPAYMENT_PROOF', fileToUpload.name);
            if (isAvailable) {
              toast.success('Preuve confirmée sur S3');
            } else {
              toast.warning('Le fichier est uploadé mais la confirmation S3 prend du temps.');
            }

            queryClient.invalidateQueries({ queryKey: ['loan_folder_documents', folder.id] });
            queryClient.invalidateQueries({ queryKey: ['repayments', folder.id] });
          } catch {
            toast.error("Échec de l'upload de la preuve");
          } finally {
            setIsUploadingProof(false);
          }
        }
      } catch {
        // erreur déjà toastee par onError de la mutation
      }
    }
  };

  const isAmountValid = !editingRepayment 
    ? (amount && nextPlan ? Number(amount) >= Number(nextPlan.total_amount) : true)
    : true;

  const isFormValid = editingRepayment 
    ? true 
    : (amount && Number(amount) > 0 && isAmountValid && paymentDate && proofFile);

  if (!showFinancial) {
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <div className="relative">
          <div className="absolute inset-0 bg-emerald-500/20 blur-3xl rounded-full" />
          <div className="relative bg-gradient-to-br from-muted to-muted/50 rounded-2xl p-8 border">
            <Banknote className="h-16 w-16 mx-auto mb-4 text-muted-foreground/40" />
            <h3 className="text-xl font-semibold text-center mb-2">Informations financières indisponibles</h3>
            <p className="text-sm text-muted-foreground text-center max-w-md">
              Les informations financières (remboursements, échéancier) sont visibles uniquement pour les dossiers validés ou clos.
            </p>
          </div>
        </div>
      </div>
    );
  }

  const total = Number(folder.amount_requested || 0);
  const paid = Number(folder.total_paid || 0);
  const remaining = Number(folder.remaining_balance ?? total) || 0;
  const progress = total > 0 ? Math.min(100, Math.round((paid / total) * 100)) || 0 : 0;
  const totalInst = (repaymentPlans || []).length;
  const paidInst = (repaymentPlans || []).filter(p => p.status === 'paid').length;
  const overdueInst = (repaymentPlans || []).filter(p => p.status === 'overdue').length;

  const sums = (repaymentPlans || []).reduce(
    (acc, p) => {
      acc.total += Number(p.total_amount || 0);
      acc.principal += Number(p.principal_amount || 0);
      acc.interest += Number(p.interest_amount || 0);
      return acc;
    },
    { total: 0, principal: 0, interest: 0 }
  );

  const currency = folder.country?.currency || 'XOF';

  return (
    <div className="space-y-6">
      {/* Hero Section with Progress */}
      <div className="relative overflow-hidden rounded-2xl border bg-gradient-to-br from-emerald-50 via-card to-blue-50 dark:from-emerald-950/20 dark:via-card dark:to-blue-950/20 p-6">
        <div className="absolute top-0 right-0 w-64 h-64 bg-emerald-500/5 rounded-full blur-3xl" />
        <div className="absolute bottom-0 left-0 w-48 h-48 bg-blue-500/5 rounded-full blur-3xl" />
        
        <div className="relative flex flex-col lg:flex-row items-center gap-6">
          <div className="flex flex-col items-center">
            <ProgressRing progress={progress} size={140} strokeWidth={10} />
            <p className="mt-2 text-sm font-medium text-muted-foreground">Progression globale</p>
          </div>

          <div className="flex-1 space-y-4">
            <div className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-emerald-500" />
              <h2 className="text-lg font-semibold">État des remboursements</h2>
            </div>
            
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="space-y-1">
                <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Montant total</p>
                <p className="text-2xl font-bold tabular-nums">{formatAmount(total)} <span className="text-sm font-normal text-muted-foreground">{currency}</span></p>
              </div>
              <div className="space-y-1">
                <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Déjà payé</p>
                <p className="text-2xl font-bold tabular-nums text-emerald-600">{formatAmount(paid)} <span className="text-sm font-normal text-muted-foreground">{currency}</span></p>
              </div>
              <div className="space-y-1">
                <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Reste à payer</p>
                <p className="text-2xl font-bold tabular-nums text-amber-600">{formatAmount(remaining)} <span className="text-sm font-normal text-muted-foreground">{currency}</span></p>
              </div>
              <div className="space-y-1">
                <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Total intérêts</p>
                <p className="text-2xl font-bold tabular-nums text-blue-600">{formatAmount(sums.interest)} <span className="text-sm font-normal text-muted-foreground">{currency}</span></p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-4 text-sm">
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300">
                <CheckCircle2 className="h-4 w-4" />
                <span className="font-medium">{paidInst} payées</span>
              </div>
              {overdueInst > 0 && (
                <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300">
                  <AlertCircle className="h-4 w-4" />
                  <span className="font-medium">{overdueInst} en retard</span>
                </div>
              )}
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-muted text-muted-foreground">
                <Clock className="h-4 w-4" />
                <span className="font-medium">{totalInst - paidInst} restantes</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Next Payment CTA */}
      {nextPlan && (
        <div className="group relative overflow-hidden rounded-xl border bg-gradient-to-r from-blue-500/10 via-transparent to-emerald-500/10 p-5 transition-all">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="flex items-center justify-center w-12 h-12 rounded-xl bg-blue-500 text-white shrink-0">
                <Calendar className="h-6 w-6" />
              </div>
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-sm font-semibold">Prochaine échéance</span>
                  <Badge variant="info" size="sm">#{nextPlan.installment_number}</Badge>
                </div>
                <p className="text-lg font-bold tabular-nums">
                  {formatAmount(nextPlan.total_amount)} {currency}
                  <span className="text-sm font-normal text-muted-foreground ml-2">
                    le {formatDateFull(nextPlan.due_date)}
                  </span>
                </p>
              </div>
            </div>
            <Button 
              variant="primary" 
              size="lg"
              onClick={() => {
                resetForm();
                setAmount(String(nextPlan.total_amount));
                setIsLocalRepaymentSheetOpen(true);
                setIsRepaymentSheetOpen?.(true);
              }}
              className="shrink-0"
            >
              <CreditCard className="h-4 w-4" />
              Enregistrer le paiement
            </Button>
          </div>
        </div>
      )}

      {/* Section Tabs */}
      <div className="flex items-center gap-2 border-b pb-2">
        <button
          onClick={() => setActiveSection('history')}
          className={cn(
            "flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg transition-colors",
            activeSection === 'history' 
              ? "bg-primary text-primary-foreground" 
              : "text-muted-foreground hover:text-foreground hover:bg-muted"
          )}
        >
          <History className="h-4 w-4" />
          Historique des paiements
          <Badge variant="neutral" size="sm">{repayments?.length || 0}</Badge>
        </button>
        <button
          onClick={() => setActiveSection('schedule')}
          className={cn(
            "flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg transition-colors",
            activeSection === 'schedule' 
              ? "bg-primary text-primary-foreground" 
              : "text-muted-foreground hover:text-foreground hover:bg-muted"
          )}
        >
          <TableIcon className="h-4 w-4" />
          Échéancier
          <Badge variant="neutral" size="sm">{totalInst}</Badge>
        </button>
        
        <div className="ml-auto">
          <Button 
            variant="outline" 
            size="sm" 
            onClick={() => {
              resetForm();
              setIsLocalRepaymentSheetOpen(true);
            }}
          >
            <Plus className="h-4 w-4" />
            Nouveau paiement
          </Button>
        </div>
      </div>

      {/* Content Sections */}
      {activeSection === 'history' && (
        <div className="rounded-sm border overflow-hidden">
          {isLoadingRepayments ? (
            <div className="p-12 text-center">
              <Loader2 className="h-8 w-8 mx-auto animate-spin text-muted-foreground" />
              <p className="mt-2 text-sm text-muted-foreground">Chargement...</p>
            </div>
          ) : repayments && repayments.length > 0 ? (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent bg-muted/50">
                    <TableHead className="text-xs font-semibold uppercase tracking-wide">Date</TableHead>
                    <TableHead className="text-xs font-semibold uppercase tracking-wide">Montant</TableHead>
                    <TableHead className="text-xs font-semibold uppercase tracking-wide hidden sm:table-cell">Méthode</TableHead>
                    <TableHead className="text-xs font-semibold uppercase tracking-wide hidden md:table-cell">Référence</TableHead>
                    <TableHead className="text-xs font-semibold uppercase tracking-wide text-center">Justificatif</TableHead>
                    <TableHead className="text-xs font-semibold uppercase tracking-wide">Statut</TableHead>
                    <TableHead className="w-12"></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {repayments.map((r) => (
                    <TableRow key={r.id} className="group hover:bg-muted/30">
                      <TableCell className="font-medium">{formatDate(r.payment_date)}</TableCell>
                      <TableCell className="font-mono tabular-nums font-semibold text-emerald-600">
                        {formatAmount(r.amount)} {currency}
                      </TableCell>
                      <TableCell className="hidden sm:table-cell">
                        <Badge variant="outline" size="sm" className="font-normal capitalize">
                          {(() => {
                            const methodMap: Record<string, string> = {
                              'transfer': 'Virement',
                              'cash': 'Espèces',
                              'check': 'Chèque',
                              'mobile_money': 'Mobile Money'
                            };
                            return methodMap[r.payment_method || ''] || r.payment_method?.replace(/_/g, ' ') || '-';
                          })()}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-muted-foreground font-mono text-sm hidden md:table-cell">
                        {r.reference_number || '—'}
                      </TableCell>
                      <TableCell className="text-center">
                        {r.proof_url ? (
                          <div className="flex items-center justify-center gap-1">
                            <Button 
                              variant="ghost" 
                              size="icon-xs" 
                              title="Télécharger"
                              render={(props) => (
                                <a {...props} href={r.proof_url} download={`Preuve_${r.reference_number || r.id}`}>
                                  <Download className="h-3.5 w-3.5" />
                                </a>
                              )}
                            />
                            <Button 
                              variant="ghost" 
                              size="icon-xs" 
                              title="Aperçu"
                              onClick={() => setViewingProof({ url: r.proof_url!, filename: `Preuve_${r.reference_number || r.id}` })}
                            >
                              <Eye className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        ) : (
                          <span className="text-muted-foreground/30">—</span>
                        )}
                      </TableCell>
                      <TableCell>
                        <Badge 
                          variant={
                            r.status === 'validated' ? 'success' : 
                            r.status === 'cancelled' ? 'destructive' : 
                            'neutral'
                          }
                          size="sm"
                        >
                          {r.status === 'validated' ? 'Validé' : r.status === 'cancelled' ? 'Annulé' : 'Enregistré'}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <DropdownMenu>
                          <DropdownMenuTrigger 
                            render={
                              <Button variant="ghost" size="icon-xs" className="opacity-0 group-hover:opacity-100 transition-opacity">
                                <MoreVertical className="h-3.5 w-3.5" />
                              </Button>
                            }
                          />
                          <DropdownMenuContent align="end" className="w-44">
                            <DropdownMenuLabel className="text-xs">Actions</DropdownMenuLabel>
                            <DropdownMenuSeparator />
                            {r.status !== 'validated' && (
                              <>
                                <DropdownMenuItem onClick={() => handleEditClick(r)}>
                                  <Pencil className="mr-2 h-4 w-4" />
                                  Modifier
                                </DropdownMenuItem>
                                
                                {isAdmin && r.status === 'recorded' && (
                                  <DropdownMenuItem onClick={() => validateMutation.mutate(r.id)} className="text-emerald-600 focus:text-emerald-600">
                                    <ShieldCheck className="mr-2 h-4 w-4" />
                                    Valider
                                  </DropdownMenuItem>
                                )}

                                {isAdmin && r.status === 'recorded' && (
                                  <DropdownMenuItem onClick={() => cancelMutation.mutate(r.id)} className="text-amber-600 focus:text-amber-600">
                                    <XCircle className="mr-2 h-4 w-4" />
                                    Annuler
                                  </DropdownMenuItem>
                                )}

                                <DropdownMenuSeparator />
                                <DropdownMenuItem 
                                  onClick={() => setRepaymentToDelete(r)} 
                                  className="text-red-600 focus:text-red-600"
                                >
                                  <Trash2 className="mr-2 h-4 w-4" />
                                  Supprimer
                                </DropdownMenuItem>
                              </>
                            )}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          ) : (
            <div className="py-16 text-center">
              <div className="mx-auto w-16 h-16 rounded-full bg-muted flex items-center justify-center mb-4">
                <History className="h-8 w-8 text-muted-foreground/50" />
              </div>
              <p className="text-sm font-medium">Aucun paiement enregistré</p>
              <p className="text-xs text-muted-foreground mt-1">Les paiements apparaîtront ici une fois enregistrés</p>
            </div>
          )}
        </div>
      )}

      {activeSection === 'schedule' && (
        <div className="rounded-sm border overflow-hidden">
          {isLoadingPlans ? (
            <div className="p-12 text-center">
              <Loader2 className="h-8 w-8 mx-auto animate-spin text-muted-foreground" />
              <p className="mt-2 text-sm text-muted-foreground">Chargement...</p>
            </div>
          ) : (repaymentPlans || []).length > 0 ? (
            <div className="">
              <Table>
                <TableHeader className="sticky top-0 bg-muted/95 backdrop-blur z-10">
                  <TableRow className="hover:bg-transparent">
                    <TableHead className="w-12 text-xs font-semibold uppercase tracking-wide text-center">N°</TableHead>
                    <TableHead className="text-xs font-semibold uppercase tracking-wide">Échéance</TableHead>
                    <TableHead className="text-xs font-semibold uppercase tracking-wide">Total</TableHead>
                    <TableHead className="text-xs font-semibold uppercase tracking-wide hidden md:table-cell">Principal</TableHead>
                    <TableHead className="text-xs font-semibold uppercase tracking-wide hidden md:table-cell">Intérêts</TableHead>
                    <TableHead className="text-xs font-semibold uppercase tracking-wide text-right">Statut</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {(repaymentPlans || []).map((plan) => (
                    <TableRow 
                      key={plan.id} 
                      className={cn(
                        "group hover:bg-muted/30",
                        plan.status === 'paid' && "bg-emerald-50/50 dark:bg-emerald-950/20",
                        plan.status === 'overdue' && "bg-red-50/50 dark:bg-red-950/20"
                      )}
                    >
                      <TableCell className="text-center">
                        <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-muted text-xs font-mono font-medium">
                          {plan.installment_number}
                        </span>
                      </TableCell>
                      <TableCell className="font-medium">{formatDate(plan.due_date)}</TableCell>
                      <TableCell className="font-mono tabular-nums font-semibold">
                        {formatAmount(plan.total_amount)} {currency}
                      </TableCell>
                      <TableCell className="text-muted-foreground font-mono tabular-nums hidden md:table-cell">
                        {formatAmount(plan.principal_amount)}
                      </TableCell>
                      <TableCell className="text-muted-foreground font-mono tabular-nums hidden md:table-cell">
                        {formatAmount(plan.interest_amount)}
                      </TableCell>
                      <TableCell className="text-right">
                        {plan.status === 'paid' ? (
                          <Badge variant="success" size="sm">
                            <CheckCircle2 className="h-3 w-3" />
                            Payé
                          </Badge>
                        ) : plan.status === 'overdue' ? (
                          <Badge variant="error" size="sm">
                            <AlertCircle className="h-3 w-3" />
                            En retard
                          </Badge>
                        ) : (
                          <Badge variant="warning" size="sm">
                            <Clock className="h-3 w-3" />
                            En attente
                          </Badge>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
                <TableFooter>
                  <TableRow className="bg-muted/50 font-semibold">
                    <TableCell colSpan={2} className="text-right uppercase text-xs tracking-wide">Totaux</TableCell>
                    <TableCell className="font-mono tabular-nums">{formatAmount(sums.total)} {currency}</TableCell>
                    <TableCell className="font-mono tabular-nums hidden md:table-cell">{formatAmount(sums.principal)}</TableCell>
                    <TableCell className="font-mono tabular-nums hidden md:table-cell">{formatAmount(sums.interest)}</TableCell>
                    <TableCell />
                  </TableRow>
                </TableFooter>
              </Table>
            </div>
          ) : (
            <div className="py-16 text-center">
              <div className="mx-auto w-16 h-16 rounded-full bg-muted flex items-center justify-center mb-4">
                <AlertTriangle className="h-8 w-8 text-muted-foreground/50" />
              </div>
              <p className="text-sm font-medium">Échéancier non généré</p>
              <p className="text-xs text-muted-foreground mt-1">Le plan de remboursement n'est pas encore disponible</p>
            </div>
          )}
        </div>
      )}

      {/* Sheet de saisie du remboursement */}
      <Sheet open={isLocalRepaymentSheetOpen} onOpenChange={(open) => {
        setIsLocalRepaymentSheetOpen(open);
        if(!open) resetForm();
      }}>
        <SheetPopup side="right" variant="sidebar" className="w-full sm:max-w-md">
          <SheetHeaderUI className="border-b pb-4">
            <SheetTitle className="flex items-center gap-2">
              <CreditCard className="h-5 w-5 text-primary" />
              {editingRepayment ? 'Modifier le remboursement' : 'Enregistrer un paiement'}
            </SheetTitle>
          </SheetHeaderUI>
          <SheetPanel className="space-y-5 py-6">
            {showDocumentError && !proofFile && !editingRepayment && (
              <Alert variant="error" className="animate-pulse">
                <AlertCircle className="h-4 w-4" />
                <AlertTitle>Document manquant</AlertTitle>
                <AlertDescription>
                  Vous devez obligatoirement joindre une preuve de paiement (PDF ou image).
                </AlertDescription>
              </Alert>
            )}

            {!editingRepayment && nextPlan && (
              <div className="rounded-lg bg-muted/50 p-3 space-y-1">
                <p className="text-xs text-muted-foreground">Montant de l'échéance #{nextPlan.installment_number}</p>
                <p className="text-lg font-bold tabular-nums">{formatAmount(nextPlan.total_amount)} {currency}</p>
              </div>
            )}

            {!editingRepayment && (
              <div className="space-y-2">
                <Label htmlFor="amount">Montant du paiement ({currency})</Label>
                <Input 
                  id="amount"
                  type="number"
                  placeholder="Ex: 50000"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className={cn(!isAmountValid && "border-red-500 focus-visible:ring-red-500")}
                />
                {!isAmountValid && nextPlan && (
                  <p className="text-xs text-red-500 font-medium flex items-center gap-1">
                    <AlertCircle className="h-3 w-3" />
                    Minimum requis : {formatAmount(nextPlan.total_amount)} {currency}
                  </p>
                )}
              </div>
            )}

            <div className="space-y-2">
              <Label>Date de paiement</Label>
              <DatePicker 
                date={paymentDateObj}
                setDate={(d) => {
                  setPaymentDateObj(d);
                  if (d) {
                    setPaymentDate(format(d, 'yyyy-MM-dd'));
                  } else {
                    setPaymentDate('');
                  }
                }}
                className="w-full"
              />
            </div>

            <div className="space-y-2">
              <Label>Méthode de paiement</Label>
              <Select value={paymentMethod} onValueChange={setPaymentMethod}>
                <SelectTrigger>
                  <SelectValue placeholder="Sélectionner" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="transfer">Virement bancaire</SelectItem>
                  <SelectItem value="cash">Espèces</SelectItem>
                  <SelectItem value="check">Chèque</SelectItem>
                  <SelectItem value="mobile_money">Mobile Money</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Référence / N° de transaction</Label>
              <Input 
                placeholder="Ex: TR-123456"
                value={reference}
                onChange={(e) => setReference(e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label>Notes</Label>
              <Textarea 
                placeholder="Précisions sur le paiement..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={3}
              />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label>Justificatif de paiement</Label>
                {(proofFile || (editingRepayment as Repayment & { proof_url?: string })?.proof_url) && (
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    className="h-7 text-xs gap-1"
                    onClick={() => {
                      if (proofFile) {
                        const url = URL.createObjectURL(proofFile);
                        setViewingProof({ url, filename: proofFile.name });
                      } else {
                        const existingProofUrl = (editingRepayment as Repayment & { proof_url?: string })?.proof_url;
                        if (existingProofUrl) {
                          setViewingProof({ 
                            url: existingProofUrl, 
                            filename: `Preuve_${editingRepayment?.reference_number || editingRepayment?.id}` 
                          });
                        }
                      }
                    }}
                  >
                    <Eye className="h-3 w-3" />
                    Prévisualiser
                  </Button>
                )}
              </div>
              <FileUploadManager
                maxFiles={1}
                value={proofFile ? [proofFile] : []}
                onChange={(files) => setProofFile(files[0] || null)}
              />
              {editingRepayment && (editingRepayment as Repayment & { proof_url?: string }).proof_url && !proofFile && (
                <p className="text-xs text-muted-foreground flex items-center gap-1.5">
                  <FileText className="h-3 w-3" />
                  Un document est déjà joint. Chargez-en un nouveau pour le remplacer.
                </p>
              )}
            </div>

            {editingRepayment && (
              <div className="rounded-lg bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900 p-3">
                <p className="text-xs text-amber-800 dark:text-amber-200">
                  Seuls la méthode, la référence et les notes peuvent être modifiés après enregistrement.
                </p>
              </div>
            )}
          </SheetPanel>
          <SheetFooter className="border-t p-4">
            <div className="flex gap-3 w-full">
              <SheetClose render={<Button variant="outline" className="flex-1">Annuler</Button>} />
              <Button 
                className="flex-1" 
                disabled={!isFormValid || createMutation.isPending || updateMutation.isPending || isUploadingProof || isVerifyingS3}
                onClick={handleSubmit}
              >
                {createMutation.isPending || updateMutation.isPending || isUploadingProof || isVerifyingS3 ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    {isVerifyingS3 ? 'Vérification...' : 'Traitement...'}
                  </>
                ) : 'Enregistrer'}
              </Button>
            </div>
          </SheetFooter>
        </SheetPopup>
      </Sheet>

      {/* Modal de confirmation de suppression */}
      <AlertDialog open={!!repaymentToDelete} onOpenChange={(open) => !open && setRepaymentToDelete(null)}>
        <AlertDialogPopup>
          <AlertDialogHeader>
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-red-100 mb-4">
              <AlertTriangle className="h-6 w-6 text-red-600" />
            </div>
            <AlertDialogTitle className="text-center text-lg">Supprimer ce remboursement ?</AlertDialogTitle>
            <AlertDialogDescription className="text-center">
              Cette action est irréversible. Le montant de{' '}
              <span className="font-bold text-foreground">
                {repaymentToDelete ? formatAmount(repaymentToDelete.amount) : ''} {currency}
              </span>{' '}
              sera déduit du total payé.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogClose render={<Button variant="outline">Annuler</Button>} />
            <Button variant="destructive" onClick={handleDeleteRepayment} disabled={deleteMutation.isPending}>
              {deleteMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Supprimer'}
            </Button>
          </AlertDialogFooter>
        </AlertDialogPopup>
      </AlertDialog>

      {/* Sheet de visualisation de la preuve */}
      <Sheet open={!!viewingProof} onOpenChange={(open) => !open && setViewingProof(null)}>
        <SheetPopup side="right" variant="sidebar" className="w-full sm:max-w-2xl">
          <SheetHeaderUI className="border-b">
            <SheetTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5 text-primary" />
              Justificatif de paiement
            </SheetTitle>
          </SheetHeaderUI>
          <SheetPanel className="p-0 flex flex-col h-full overflow-hidden">
            {viewingProof && (
              <div className="flex-1 bg-muted/20 relative">
                {viewingProof.url.toLowerCase().endsWith('.pdf') || viewingProof.url.includes('content-type=application%2Fpdf') ? (
                  <iframe 
                    src={viewingProof.url} 
                    className="w-full h-full border-none"
                    title="Preuve de paiement"
                  />
                ) : (
                  <div className="flex items-center justify-center h-full p-4">
                    <img 
                      src={viewingProof.url} 
                      alt="Preuve de paiement" 
                      className="max-w-full max-h-full object-contain shadow-lg rounded-md"
                    />
                  </div>
                )}
              </div>
            )}
          </SheetPanel>
          <SheetFooter className="border-t p-4 flex justify-between items-center bg-background">
            <span className="text-xs text-muted-foreground truncate max-w-[200px]">
              {viewingProof?.filename}
            </span>
            <div className="flex gap-2">
              {viewingProof && (
                <Button
                  variant="outline"
                  size="sm"
                  render={(props) => (
                    <a {...props} href={viewingProof.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2">
                      <Download className="h-4 w-4" />
                      Télécharger
                    </a>
                  )}
                />
              )}
              <SheetClose render={<Button variant="primary" size="sm">Fermer</Button>} />
            </div>
          </SheetFooter>
        </SheetPopup>
      </Sheet>
    </div>
  );
};
