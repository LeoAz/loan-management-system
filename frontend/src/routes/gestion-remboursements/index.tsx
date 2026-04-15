import { createFileRoute } from '@tanstack/react-router'
import { useState, useEffect, useMemo } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { useLoanFolders } from '@/features/loans/hooks/use-loan-folders'
import { loanService } from '@/features/loans/api/loan-service'
import type { LoanFolder, Repayment, RepaymentPlan, Country, Stakeholder, LoanType } from '@/features/loans/types'
import { Button } from '@/components/ui/button'
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from '@/components/ui/select'
import DateRangePicker from '@/components/comp-512'
import { format, parseISO, isWithinInterval } from 'date-fns'
import { Loader2, FilterX, Eye, FileText as FileIcon, CheckCircle2 } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { GestionRemboursementsLayout } from './-components/gestion-remboursements-layout'
import { DataTable, type ColumnDef } from '@/components/shared/data-table'
import { 
  Sheet, 
  SheetContent, 
  SheetHeader, 
  SheetTitle, 
  SheetDescription 
} from '@/components/ui/sheet'
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogClose,
} from '@/components/ui/alert-dialog'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '@/features/auth/hooks/use-auth'
import { useAllRepayments } from '@/features/loans/hooks/use-all-repayments'
import { useAllRepaymentPlans } from '@/features/loans/hooks/use-all-repayment-plans'
import { RepaymentStats, RepaymentForm } from '@/features/loans/components'
import { toast } from 'sonner'

export const Route = createFileRoute('/gestion-remboursements/')({
  component: GestionRemboursements,
})

function GestionRemboursements() {
  const { countryId, from, to, view, status } = Route.useSearch({ from: '/gestion-remboursements/' })
  const navigate = useNavigate({ from: Route.fullPath })
  const queryClient = useQueryClient()
  const { role } = useAuth()
  const isAdmin = role === 'administrateur' || role === 'super_admin'
  
  const [countries, setCountries] = useState<Country[]>([])
  const [currentPage, setCurrentPage] = useState(1)
  const [viewingProof, setViewingProof] = useState<{ url: string; filename?: string } | null>(null)
  const [repaymentToValidate, setRepaymentToValidate] = useState<(Repayment & { folder: LoanFolder }) | null>(null)
  const [payingPlan, setPayingPlan] = useState<(RepaymentPlan & { folder: LoanFolder }) | null>(null)

  const validateMutation = useMutation({
    mutationFn: (r: Repayment & { folder: LoanFolder }) => 
      loanService.validateRepayment(r.folder.id, r.id),
    onSuccess: (_, r) => {
      toast.success(`Remboursement de ${formatAmount(r.amount)} validé pour le dossier ${r.folder.folder_number}`)
      queryClient.invalidateQueries({ queryKey: ['repayments'] })
      queryClient.invalidateQueries({ queryKey: ['repayment_plans'] })
      queryClient.invalidateQueries({ queryKey: ['loan_folders'] })
      setRepaymentToValidate(null)
    },
    onError: (error: unknown) => {
      const err = error as { response?: { data?: { error?: string } } };
      toast.error(err.response?.data?.error || 'Erreur lors de la validation');
    }
  })
  
  // Load countries for filter
  useEffect(() => {
    loanService.getCountries().then(setCountries)
  }, [])

  const { data: foldersData, isLoading: isLoadingFolders } = useLoanFolders({
    country_id: countryId || undefined,
    per_page: 100,
  })

  const folders = useMemo(() => {
    if (!foldersData?.data) return []
    
    // Map included resources for fast access
    const includedMap = new Map<string, Record<string, unknown>>()
    const included = (foldersData.included || []) as { type: string; id: string; attributes: Record<string, unknown> }[]
    included.forEach((inc) => {
      includedMap.set(`${inc.type}:${inc.id}`, inc.attributes)
    })

    const getRelId = (rels: Record<string, unknown> | undefined, name: string): string | undefined => {
      const relationship = rels?.[name] as { data?: { id: string } | { id: string }[] } | undefined
      const ref = relationship?.data
      return ref && !Array.isArray(ref) ? ref.id : undefined
    }

    function findIncluded<T>(type: string, id: string | undefined): T | undefined {
      if (!id) return undefined
      return includedMap.get(`${type}:${id}`) as T | undefined
    }

    return foldersData.data.map(item => {
      const attributes = item.attributes as unknown as LoanFolder
      const relationships = item.relationships as Record<string, unknown> | undefined

      return {
        ...attributes,
        id: item.id,
        applicant: findIncluded<Stakeholder>('stakeholder', getRelId(relationships, 'applicant')) || attributes.applicant,
        guarantor: findIncluded<Stakeholder>('stakeholder', getRelId(relationships, 'guarantor')) ?? (attributes.guarantor ?? null),
        loan_type: findIncluded<LoanType>('loan_type', getRelId(relationships, 'loan_type')) || attributes.loan_type,
        country: findIncluded<Country>('country', getRelId(relationships, 'country')) || attributes.country,
      } as LoanFolder
    })
  }, [foldersData])

  const { data: allRepayments, isLoading: isLoadingRepayments } = useAllRepayments(folders)
  const { data: allPlans, isLoading: isLoadingPlans } = useAllRepaymentPlans(folders)
  const isLoadingDetails = isLoadingRepayments || isLoadingPlans

  const statsRepayments = useMemo(() => {
    let filtered = allRepayments
    if (from || to) {
      const startDate = from ? parseISO(from) : new Date(0)
      const endDate = to ? parseISO(to) : new Date(8640000000000000)
      filtered = filtered.filter(r => {
        const d = parseISO(r.payment_date)
        return isWithinInterval(d, { start: startDate, end: endDate })
      })
    }
    return filtered
  }, [allRepayments, from, to])

  const statsPlans = useMemo(() => {
    let filtered = allPlans
    if (from || to) {
      const startDate = from ? parseISO(from) : new Date(0)
      const endDate = to ? parseISO(to) : new Date(8640000000000000)
      filtered = filtered.filter(p => {
        const d = parseISO(p.due_date)
        return isWithinInterval(d, { start: startDate, end: endDate })
      })
    }
    return filtered
  }, [allPlans, from, to])

  const filteredRepayments = useMemo(() => {
    let filtered = allRepayments
    
    // Apply status filter if present
    if (status) {
      filtered = filtered.filter(r => (r.status || 'recorded') === status)
    }

    if (from || to) {
      const startDate = from ? parseISO(from) : new Date(0)
      const endDate = to ? parseISO(to) : new Date(8640000000000000)
      filtered = filtered.filter(r => {
        const d = parseISO(r.payment_date)
        return isWithinInterval(d, { start: startDate, end: endDate })
      })
    }
    return filtered.sort((a, b) => b.payment_date.localeCompare(a.payment_date))
  }, [allRepayments, from, to, status])

  const nextPlans = useMemo(() => {
    let filtered = allPlans.filter(p => p.status === 'pending' || p.status === 'overdue')
    if (from || to) {
      const startDate = from ? parseISO(from) : new Date(0)
      const endDate = to ? parseISO(to) : new Date(8640000000000000)
      filtered = filtered.filter(p => {
        const d = parseISO(p.due_date)
        return isWithinInterval(d, { start: startDate, end: endDate })
      })
    }
    return filtered.sort((a, b) => a.due_date.localeCompare(b.due_date))
  }, [allPlans, from, to])

  const handleDateChange = (range: { from?: Date; to?: Date } | undefined) => {
    navigate({
      search: (prev) => ({
        ...prev,
        from: range?.from ? format(range.from, 'yyyy-MM-dd') : undefined,
        to: range?.to ? format(range.to, 'yyyy-MM-dd') : undefined,
      }),
    })
  }

  const handleCountryChange = (val: string | null) => {
    if (!val) return
    navigate({
      search: (prev) => ({ ...prev, countryId: val === 'all' ? undefined : val }),
    })
  }

  const resetFilters = () => {
    navigate({
      search: () => ({ view }),
    })
  }

  const formatAmount = (amount: number) => {
    return new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'XAF', maximumFractionDigits: 0 }).format(amount).replace('XAF', 'FCFA')
  }

  useEffect(() => {
    const timer = setTimeout(() => {
      setCurrentPage(1)
    }, 0)
    return () => clearTimeout(timer)
  }, [view, countryId, from, to, status])
  const pageSize = 10

  const pagedRepayments = useMemo(() => {
    const start = (currentPage - 1) * pageSize
    return filteredRepayments.slice(start, start + pageSize)
  }, [filteredRepayments, currentPage])

  const pagedPlans = useMemo(() => {
    const start = (currentPage - 1) * pageSize
    return nextPlans.slice(start, start + pageSize)
  }, [nextPlans, currentPage])

  const repaymentColumns: ColumnDef<Repayment & { folder: LoanFolder }>[] = [
    {
      header: "DATE",
      accessorKey: "payment_date",
      cell: (r) => <span className="text-sm font-medium">{format(parseISO(r.payment_date), 'dd/MM/yyyy')}</span>
    },
    {
      header: "DOSSIER",
      accessorKey: "folder.folder_number",
      cell: (r) => <span className="font-mono text-sm font-bold tracking-tight">{r.folder.folder_number}</span>
    },
    {
      header: "APPLICANT",
      accessorKey: "folder.applicant",
      cell: (r) => <span className="text-sm">{`${r.folder.applicant?.last_name ?? ''} ${r.folder.applicant?.first_name ?? ''}`.trim() || 'N/A'}</span>
    },
    {
      header: "PAYS",
      accessorKey: "folder.country.name",
      cell: (r) => <span className="text-sm text-muted-foreground">{r.folder.country?.name}</span>
    },
    {
      header: "MONTANT",
      accessorKey: "amount",
      cell: (r) => <span className="font-mono text-sm font-bold tabular-nums whitespace-nowrap">{formatAmount(r.amount)}</span>
    },
    {
      header: "STATUT",
      accessorKey: "status",
      cell: (r) => {
        const statusConfig: Record<string, { label: string; variant: 'success' | 'destructive' | 'neutral' }> = {
          'recorded': { label: 'Enregistré', variant: 'neutral' },
          'validated': { label: 'Validé', variant: 'success' },
          'cancelled': { label: 'Annulé', variant: 'destructive' }
        };
        const config = statusConfig[r.status || 'recorded'] || statusConfig.recorded;
        return <Badge variant={config.variant} size="sm" className="font-normal opacity-90">{config.label}</Badge>;
      }
    },
    {
      header: "PREUVE",
      accessorKey: "proof_url",
      cell: (r) => {
        const proofUrl = r.proof_url;
        if (!proofUrl) return <span className="text-xs text-muted-foreground/50">—</span>;
        
        return (
          <Button 
            variant="ghost" 
            size="icon-xs" 
            className="hover:bg-muted"
            onClick={() => setViewingProof({ url: proofUrl, filename: `preuve-${r.folder.folder_number}.pdf` })}
          >
            <Eye className="h-4 w-4" />
          </Button>
        );
      }
    },
    {
      header: "",
      id: "actions",
      cell: (r) => {
        if (isAdmin && (r.status || 'recorded') === 'recorded') {
          return (
            <Button
              variant="success"
              size="xs"
              onClick={() => setRepaymentToValidate(r)}
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              Valider
            </Button>
          )
        }
        return null
      }
    }
  ]

  const planColumns: ColumnDef<RepaymentPlan & { folder: LoanFolder }>[] = [
    {
      header: "DATE D'ÉCHÉANCE",
      accessorKey: "due_date",
      cell: (p) => <span className="text-sm font-medium">{format(parseISO(p.due_date), 'dd/MM/yyyy')}</span>
    },
    {
      header: "DOSSIER",
      accessorKey: "folder.folder_number",
      cell: (p) => <span className="font-mono text-sm font-bold tracking-tight">{p.folder.folder_number}</span>
    },
    {
      header: "APPLICANT",
      accessorKey: "folder.applicant",
      cell: (p) => <span className="text-sm">{`${p.folder.applicant?.last_name ?? ''} ${p.folder.applicant?.first_name ?? ''}`.trim() || 'N/A'}</span>
    },
    {
      header: "PAYS",
      accessorKey: "folder.country.name",
      cell: (p) => <span className="text-sm text-muted-foreground">{p.folder.country?.name}</span>
    },
    {
      header: "À PAYER",
      accessorKey: "total_amount",
      cell: (p) => <span className="font-mono text-sm font-bold tabular-nums whitespace-nowrap">{formatAmount(p.total_amount)}</span>
    },
    {
      header: "STATUT",
      accessorKey: "status",
      cell: (p) => {
        const statusConfig: Record<string, { label: string; variant: 'destructive' | 'success' | 'warning' | 'info' }> = {
          'pending': { label: 'En attente', variant: 'info' },
          'paid': { label: 'Payé', variant: 'success' },
          'overdue': { label: 'En retard', variant: 'destructive' }
        };
        const config = statusConfig[p.status] || statusConfig.pending;
        return <Badge variant={config.variant} size="sm" className="font-normal opacity-90">{config.label}</Badge>;
      }
    },
    {
      header: "",
      id: "actions",
      cell: (p) => {
        return (
          <Button
            variant="outline"
            size="xs"
            onClick={() => setPayingPlan(p)}
          >
            Saisir paiement
          </Button>
        )
      }
    }
  ]

  const Filters = (
    <div className="flex flex-wrap items-center gap-2">
      <Select value={countryId || 'all'} onValueChange={handleCountryChange}>
        <SelectTrigger className="w-[180px] h-10 bg-white border-muted/60 shadow-sm">
          <SelectValue placeholder="Tous les pays">
            {countryId ? (countries.find(c => c.id === countryId)?.name || '...') : 'Tous les pays'}
          </SelectValue>
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">Tous les pays</SelectItem>
          {countries.map((c) => (
            <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
          ))}
        </SelectContent>
      </Select>

      <div className="h-10">
        <DateRangePicker 
          value={{ 
            from: from ? parseISO(from) : undefined, 
            to: to ? parseISO(to) : undefined 
          }} 
          onChange={handleDateChange} 
          placeholder="Sélectionner une période"
        />
      </div>

      <Button variant="ghost" size="sm" onClick={resetFilters} className="h-10 w-10 p-0 text-muted-foreground hover:text-foreground">
        <FilterX className="h-5 w-5" />
      </Button>
    </div>
  )

  return (
    <GestionRemboursementsLayout>
      <div className="space-y-6">
        {view === 'stats' ? (
          <>
            <div className="flex flex-col gap-3 md:flex-row md:items-start justify-between mb-2">
              <div className="flex flex-col gap-1">
                <h1 className="text-3xl font-bold tracking-tight">États des remboursements</h1>
                <p className="text-base text-muted-foreground">
                  Vue d'ensemble des remboursements et statistiques.
                </p>
              </div>
              {Filters}
            </div>
            {(isLoadingFolders || isLoadingDetails) ? (
              <div className="flex h-64 items-center justify-center">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
              </div>
            ) : (
              <RepaymentStats 
                folders={folders}
                repayments={statsRepayments}
                plans={statsPlans}
                isLoading={isLoadingDetails}
                isFiltered={!!(from || to || countryId)}
              />
            )}
          </>
        ) : (
          <>
            <div className="flex flex-col gap-3 md:flex-row md:items-start justify-between mb-2">
              <div className="flex flex-col gap-1">
                <h1 className="text-3xl font-bold tracking-tight">
                  {view === 'pending' ? 'Échéances en attente' : 'Remboursements'}
                </h1>
                <p className="text-base text-muted-foreground">
                  {view === 'pending' 
                    ? 'Prochaines échéances de remboursement à venir.' 
                    : 'Suivi des paiements enregistrés et validés.'}
                </p>
              </div>
            </div>

            {(isLoadingFolders || isLoadingDetails) ? (
              <div className="flex h-64 items-center justify-center">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
              </div>
            ) : (
              <div className="space-y-4">
                {view === 'pending' ? (
                  <DataTable 
                    columns={planColumns} 
                    data={pagedPlans} 
                    hideSearch={false}
                    searchPlaceholder="Rechercher une échéance..."
                    actions={Filters}
                    pagination={{
                      currentPage: currentPage,
                      totalPages: Math.ceil(nextPlans.length / pageSize),
                      totalCount: nextPlans.length,
                      onPageChange: setCurrentPage
                    }}
                  />
                ) : (
                  <DataTable 
                    columns={repaymentColumns} 
                    data={pagedRepayments} 
                    hideSearch={false}
                    searchPlaceholder="Rechercher un remboursement..."
                    actions={Filters}
                    pagination={{
                      currentPage: currentPage,
                      totalPages: Math.ceil(filteredRepayments.length / pageSize),
                      totalCount: filteredRepayments.length,
                      onPageChange: setCurrentPage
                    }}
                  />
                )}
              </div>
            )}
          </>
        )}
      </div>

      <Sheet open={!!viewingProof} onOpenChange={(open) => !open && setViewingProof(null)}>
        <SheetContent side="right" className="sm:max-w-2xl">
          <SheetHeader>
            <SheetTitle>Justificatif de paiement</SheetTitle>
            <SheetDescription>
              Document pour le dossier {viewingProof?.filename?.split('-')[1]?.split('.')[0]}
            </SheetDescription>
          </SheetHeader>
          <div className="mt-6 flex h-[calc(100vh-200px)] items-center justify-center overflow-hidden rounded-lg border bg-muted/30">
            {viewingProof?.url ? (
              viewingProof.url.toLowerCase().endsWith('.pdf') || viewingProof.url.includes('pdf') ? (
                <iframe
                  src={viewingProof.url}
                  className="h-full w-full"
                  title="Preuve de remboursement"
                />
              ) : (
                <img
                  src={viewingProof.url}
                  alt="Preuve de remboursement"
                  className="max-h-full max-w-full object-contain"
                />
              )
            ) : (
              <div className="flex flex-col items-center gap-2 text-muted-foreground">
                <FileIcon className="h-12 w-12 opacity-20" />
                <p className="text-sm">Chargement...</p>
              </div>
            )}
          </div>
          <div className="mt-4 flex justify-end">
            <Button variant="outline" onClick={() => setViewingProof(null)}>
              Fermer
            </Button>
          </div>
        </SheetContent>
      </Sheet>

      <AlertDialog open={!!repaymentToValidate} onOpenChange={(open) => !open && setRepaymentToValidate(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirmer la validation</AlertDialogTitle>
            <AlertDialogDescription>
              Valider le remboursement de <span className="font-semibold text-foreground">{repaymentToValidate ? formatAmount(repaymentToValidate.amount) : ''}</span> pour le dossier <span className="font-semibold text-foreground">{repaymentToValidate?.folder.folder_number}</span> ?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogClose asChild>
              <Button variant="outline">Annuler</Button>
            </AlertDialogClose>
            <Button 
              variant="success" 
              onClick={() => repaymentToValidate && validateMutation.mutate(repaymentToValidate)}
              disabled={validateMutation.isPending}
            >
              {validateMutation.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
              {validateMutation.isPending ? 'Validation...' : 'Confirmer'}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <Sheet open={!!payingPlan} onOpenChange={(open) => !open && setPayingPlan(null)}>
        <SheetContent side="right" className="sm:max-w-md">
          <SheetHeader>
            <SheetTitle>Saisir un paiement</SheetTitle>
            <SheetDescription>
              Enregistrez un nouveau paiement pour ce dossier.
            </SheetDescription>
          </SheetHeader>
          {payingPlan && (
            <RepaymentForm 
              loanFolder={payingPlan.folder}
              repaymentPlan={payingPlan}
              onSuccess={() => setPayingPlan(null)}
              onCancel={() => setPayingPlan(null)}
            />
          )}
        </SheetContent>
      </Sheet>
    </GestionRemboursementsLayout>
  )
}
