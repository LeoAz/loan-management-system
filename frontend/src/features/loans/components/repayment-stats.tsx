import { useMemo } from 'react'
import { format, parseISO, startOfMonth, endOfMonth, subMonths, isAfter, isBefore, differenceInDays } from 'date-fns'
import { fr } from 'date-fns/locale'
import { 
  Banknote, 
  Clock, 
  AlertTriangle, 
  CheckCircle2, 
  TrendingUp, 
  TrendingDown,
  Receipt,
  FileText
} from 'lucide-react'
import { 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  Legend
} from 'recharts'
import { Badge } from '@/components/ui/badge'
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from '@/components/ui/chart'
import { 
  Frame, 
  FramePanel, 
  FrameHeader, 
  FrameTitle, 
  FrameDescription 
} from '@/components/ui/frame'
import type { LoanFolder, Repayment, RepaymentPlan } from '@/features/loans/types'

const COLORS = {
  primary: 'hsl(var(--primary))',
  success: '#10b981', // Emerald 500
  warning: '#f59e0b', // Amber 500
  destructive: '#ef4444', // Red 500
  muted: '#6b7280', // Gray 500 (for remaining/background)
  chart1: '#6366f1', // Indigo 500
  chart2: '#10b981', // Emerald 500
  chart3: '#f59e0b', // Amber 500
  chart4: '#f43f5e', // Rose 500
  chart5: '#8b5cf6', // Violet 500
}

interface RepaymentStatsProps {
  folders: LoanFolder[]
  repayments: (Repayment & { folder: LoanFolder })[]
  plans: (RepaymentPlan & { folder: LoanFolder })[]
  isLoading?: boolean
  isFiltered?: boolean
}

export function RepaymentStats({ folders, repayments, plans, isLoading, isFiltered }: RepaymentStatsProps) {
  const formatAmount = (amount: number) => {
    return new Intl.NumberFormat('fr-FR', { 
      style: 'currency', 
      currency: 'XAF', 
      maximumFractionDigits: 0 
    }).format(amount).replace('XAF', 'FCFA')
  }

  const stats = useMemo(() => {
    const now = new Date()
    const currentMonthStart = startOfMonth(now)
    const currentMonthEnd = endOfMonth(now)
    const lastMonthStart = startOfMonth(subMonths(now, 1))
    const lastMonthEnd = endOfMonth(subMonths(now, 1))

    const validatedRepayments = (repayments || []).filter(r => r.status === 'validated')
    const recordedRepayments = (repayments || []).filter(r => (r.status || 'recorded') === 'recorded')
    const overduePlans = (plans || []).filter(p => p.status === 'overdue')
    const pendingPlans = (plans || []).filter(p => p.status === 'pending')

    const totalPaid = validatedRepayments.reduce((sum, r) => sum + (Number(r.amount) || 0), 0)
    const totalRecorded = recordedRepayments.reduce((sum, r) => sum + (Number(r.amount) || 0), 0)
    const totalOverdue = overduePlans.reduce((sum, p) => sum + (Number(p.total_amount) || 0), 0)
    const totalPending = pendingPlans.reduce((sum, p) => sum + (Number(p.total_amount) || 0), 0)

    const currentMonthPaid = validatedRepayments
      .filter(r => {
        const d = parseISO(r.payment_date)
        return !isBefore(d, currentMonthStart) && !isAfter(d, currentMonthEnd)
      })
      .reduce((sum, r) => sum + (Number(r.amount) || 0), 0)

    const lastMonthPaid = validatedRepayments
      .filter(r => {
        const d = parseISO(r.payment_date)
        return !isBefore(d, lastMonthStart) && !isAfter(d, lastMonthEnd)
      })
      .reduce((sum, r) => sum + (Number(r.amount) || 0), 0)

    const growthRate = lastMonthPaid > 0 
      ? ((currentMonthPaid - lastMonthPaid) / lastMonthPaid) * 100 
      : currentMonthPaid > 0 ? 100 : 0

    const activeFolders = (folders || []).filter(f => f.repayment_status === 'active' || f.status === 'validated')
    const completedFolders = (folders || []).filter(f => f.repayment_status === 'completed')
    const overdueFolders = (folders || []).filter(f => f.repayment_status === 'overdue')

    const overdue7 = overduePlans.filter(p => differenceInDays(now, parseISO(p.due_date)) <= 7)
    const overdue30 = overduePlans.filter(p => differenceInDays(now, parseISO(p.due_date)) > 7 && differenceInDays(now, parseISO(p.due_date)) <= 30)
    const overdueCritical = overduePlans.filter(p => differenceInDays(now, parseISO(p.due_date)) > 30)

    return {
      totalPaid,
      totalRecorded,
      totalOverdue,
      totalPending,
      currentMonthPaid: isFiltered ? totalPaid : currentMonthPaid,
      growthRate: isFiltered ? 0 : growthRate,
      validatedCount: validatedRepayments.length,
      recordedCount: recordedRepayments.length,
      activeFoldersCount: activeFolders.length,
      completedFoldersCount: completedFolders.length,
      overdueFoldersCount: overdueFolders.length,
      overdue7: overdue7.length,
      overdue30: overdue30.length,
      overdueCritical: overdueCritical.length,
    }
  }, [folders, repayments, plans, isFiltered])

  const monthlyData = useMemo(() => {
    if (isFiltered) return []
    const months: { month: string; payé: number; attendu: number }[] = []
    const now = new Date()
    
    for (let i = 5; i >= 0; i--) {
      const monthDate = subMonths(now, i)
      const monthStart = startOfMonth(monthDate)
      const monthEnd = endOfMonth(monthDate)
      const monthName = format(monthDate, 'MMM', { locale: fr })
      
      const paid = (repayments || [])
        .filter(r => r.status === 'validated')
        .filter(r => {
          const d = parseISO(r.payment_date)
          return !isBefore(d, monthStart) && !isAfter(d, monthEnd)
        })
        .reduce((sum, r) => sum + (Number(r.amount) || 0), 0)

      const expected = (plans || [])
        .filter(p => {
          const d = parseISO(p.due_date)
          return !isBefore(d, monthStart) && !isAfter(d, monthEnd)
        })
        .reduce((sum, p) => sum + (Number(p.total_amount) || 0), 0)

      months.push({ month: monthName, payé: paid / 1000, attendu: expected / 1000 })
    }
    
    return months
  }, [repayments, plans])

  const statusDistribution = useMemo(() => [
    { name: 'validés', value: stats.validatedCount || 0, fill: COLORS.chart2 },
    { name: 'enregistrés', value: stats.recordedCount || 0, fill: COLORS.chart1 },
    { name: 'en_attente', value: (plans || []).filter(p => p.status === 'pending').length, fill: COLORS.chart3 },
    { name: 'en_retard', value: (plans || []).filter(p => p.status === 'overdue').length, fill: COLORS.chart4 },
  ], [stats, plans])

  const chartConfig = {
    validés: { label: 'Validés', color: COLORS.chart2 },
    enregistrés: { label: 'Enregistrés', color: COLORS.chart1 },
    en_attente: { label: 'En attente', color: COLORS.chart3 },
    en_retard: { label: 'En retard', color: COLORS.chart4 },
    payé: { label: 'Payé', color: COLORS.chart2 },
    attendu: { label: 'Attendu', color: COLORS.chart3 },
    remaining: { label: 'Restant', color: '#e5e7eb' }, // Explicit light gray for remaining
  }

  const countryDistribution = useMemo(() => {
    const byCountry: Record<string, { paid: number; total: number }> = {}
    
    // Initialiser à partir des dossiers pour avoir tous les pays actifs
    ;(folders || []).forEach(f => {
      const country = f.country?.name || 'Inconnu'
      if (!byCountry[country]) {
        byCountry[country] = { paid: 0, total: 0 }
      }
      
      const capital = Number(f.amount_requested) || 0
      const folderPlans = (plans || []).filter(p => p.folder.id === f.id)
      const interest = folderPlans.reduce((sum, p) => sum + (Number(p.interest_amount) || 0), 0)
      
      byCountry[country].total += (capital + interest)
    })

    // Ajouter les remboursements validés
    ;(repayments || []).filter(r => r.status === 'validated').forEach(r => {
      const country = r.folder.country?.name || 'Inconnu'
      if (!byCountry[country]) {
        byCountry[country] = { paid: 0, total: 0 }
      }
      byCountry[country].paid += (Number(r.amount) || 0)
    })

    return Object.entries(byCountry)
      .map(([name, { paid, total }]) => ({ 
        name, 
        paid: paid / 1000, 
        remaining: Math.max(0, total - paid) / 1000,
        total: total / 1000 
      }))
      .sort((a, b) => b.total - a.total)
      .slice(0, 5)
  }, [folders, repayments, plans])

  const folderDetails = useMemo(() => {
    return (folders || [])
      .filter(f => f.repayment_status === 'active' || f.repayment_status === 'overdue')
      .map(f => {
        const folderPlans = (plans || []).filter(p => p.folder.id === f.id)
        const folderRepayments = (repayments || []).filter(r => r.folder.id === f.id && r.status === 'validated')
        
        const capital = Number(f.amount_requested) || 0
        const totalInterest = folderPlans.reduce((sum, p) => sum + (Number(p.interest_amount) || 0), 0)
        const paid = folderRepayments.reduce((sum, r) => sum + (Number(r.amount) || 0), 0)
        const total = capital + totalInterest
        const remaining = total - paid
        const rate = total > 0 ? (paid / total) * 100 : 0

        return {
          id: f.id,
          folderNumber: f.folder_number,
          applicant: `${f.applicant?.last_name || ''} ${f.applicant?.first_name || ''}`.trim() || 'N/A',
          country: f.country?.name || 'N/A',
          capital,
          interest: totalInterest,
          total,
          paid,
          remaining,
          rate,
          status: f.repayment_status,
        }
      })
      .sort((a, b) => a.rate - b.rate)
  }, [folders, plans, repayments])

  const overdueAlerts = useMemo(() => {
    const now = new Date()
    return (plans || [])
      .filter(p => p.status === 'overdue')
      .map(p => ({
        ...p,
        daysOverdue: differenceInDays(now, parseISO(p.due_date)),
      }))
      .sort((a, b) => b.daysOverdue - a.daysOverdue)
  }, [plans])

  if (isLoading) {
    return (
      <div className="flex h-96 items-center justify-center">
        <div className="text-muted-foreground">Chargement des statistiques...</div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Frame>
          <FramePanel className="flex flex-col justify-between h-full">
            <div className="flex flex-row items-center justify-between space-y-0 pb-2">
              <FrameTitle className="text-sm font-medium">Total Payé</FrameTitle>
              <Banknote className="h-4 w-4 text-muted-foreground" />
            </div>
            <div>
              <div className="text-2xl font-bold">{formatAmount(stats.totalPaid || 0)}</div>
              <div className="flex items-center text-xs text-muted-foreground mt-1">
                {(stats.growthRate || 0) >= 0 ? (
                  <TrendingUp className="h-3 w-3 text-success mr-1" />
                ) : (
                  <TrendingDown className="h-3 w-3 text-destructive mr-1" />
                )}
                <span className={(stats.growthRate || 0) >= 0 ? 'text-success' : 'text-destructive'}>
                  {Math.abs(stats.growthRate || 0).toFixed(1)}%
                </span>
                <span className="ml-1">vs mois dernier</span>
              </div>
            </div>
          </FramePanel>
        </Frame>

        <Frame>
          <FramePanel className="flex flex-col justify-between h-full">
            <div className="flex flex-row items-center justify-between space-y-0 pb-2">
              <FrameTitle className="text-sm font-medium">En attente</FrameTitle>
              <Clock className="h-4 w-4 text-muted-foreground" />
            </div>
            <div>
              <div className="text-2xl font-bold">{formatAmount(stats.totalPending || 0)}</div>
              <FrameDescription className="text-xs text-muted-foreground mt-1">
                {plans.filter(p => p.status === 'pending').length} échéances à venir
              </FrameDescription>
            </div>
          </FramePanel>
        </Frame>

        <Frame>
          <FramePanel className="flex flex-col justify-between h-full">
            <div className="flex flex-row items-center justify-between space-y-0 pb-2">
              <FrameTitle className="text-sm font-medium text-destructive">En retard</FrameTitle>
              <AlertTriangle className="h-4 w-4 text-destructive" />
            </div>
            <div>
              <div className="text-2xl font-bold text-destructive">{formatAmount(stats.totalOverdue || 0)}</div>
              <FrameDescription className="text-xs text-muted-foreground mt-1">
                {stats.overdueFoldersCount || 0} dossiers en retard
              </FrameDescription>
            </div>
          </FramePanel>
        </Frame>

        <Frame>
          <FramePanel className="flex flex-col justify-between h-full">
            <div className="flex flex-row items-center justify-between space-y-0 pb-2">
              <FrameTitle className="text-sm font-medium text-success">Validés ce mois</FrameTitle>
              <CheckCircle2 className="h-4 w-4 text-success" />
            </div>
            <div>
              <div className="text-2xl font-bold">{stats.validatedCount || 0}</div>
              <FrameDescription className="text-xs text-muted-foreground mt-1">
                {formatAmount(stats.currentMonthPaid || 0)}
              </FrameDescription>
            </div>
          </FramePanel>
        </Frame>
      </div>

      {/* Secondary Stats */}
      <div className="grid gap-4 md:grid-cols-3">
        <Frame>
          <FramePanel className="flex flex-col justify-between h-full p-4">
            <div className="flex flex-row items-center justify-between space-y-0 pb-1">
              <FrameTitle className="text-sm font-medium">Dossiers actifs</FrameTitle>
              <FileText className="h-4 w-4 text-muted-foreground" />
            </div>
            <div className="text-2xl font-bold">{stats.activeFoldersCount || 0}</div>
          </FramePanel>
        </Frame>

        <Frame>
          <FramePanel className="flex flex-col justify-between h-full p-4">
            <div className="flex flex-row items-center justify-between space-y-0 pb-1">
              <FrameTitle className="text-sm font-medium">Remboursements terminés</FrameTitle>
              <CheckCircle2 className="h-4 w-4 text-success" />
            </div>
            <div className="text-2xl font-bold">{stats.completedFoldersCount || 0}</div>
          </FramePanel>
        </Frame>

        <Frame>
          <FramePanel className="flex flex-col justify-between h-full p-4">
            <div className="flex flex-row items-center justify-between space-y-0 pb-1">
              <FrameTitle className="text-sm font-medium">Enregistrés (à valider)</FrameTitle>
              <Receipt className="h-4 w-4 text-muted-foreground" />
            </div>
            <div>
              <div className="text-2xl font-bold">{stats.recordedCount || 0}</div>
              <FrameDescription className="text-xs text-muted-foreground mt-1">
                {formatAmount(stats.totalRecorded || 0)}
              </FrameDescription>
            </div>
          </FramePanel>
        </Frame>
      </div>

      {/* Charts Row */}
      <div className="grid gap-4 lg:grid-cols-2">
        {/* Evolution Chart */}
        <Frame>
          <FramePanel>
            <FrameHeader className="px-0 pt-0">
              <FrameTitle>Évolution des remboursements</FrameTitle>
              <FrameDescription>Comparaison mensuelle payé vs attendu (en milliers FCFA)</FrameDescription>
            </FrameHeader>
            <div className="h-[300px] w-full mt-4">
              {!isFiltered ? (
                <ChartContainer config={chartConfig} className="h-full w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={monthlyData} margin={{ top: 5, right: 5, left: 0, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} className="stroke-muted/50" />
                      <XAxis 
                        dataKey="month" 
                        tickLine={false}
                        axisLine={false}
                        tickMargin={8}
                        className="text-xs font-medium" 
                      />
                      <YAxis 
                        tickLine={false}
                        axisLine={false}
                        tickMargin={8}
                        className="text-xs font-medium" 
                        tickFormatter={(v) => `${Number(v).toLocaleString()}K`}
                      />
                      <ChartTooltip content={<ChartTooltipContent />} />
                      <Legend 
                        verticalAlign="top" 
                        height={36} 
                        iconType="circle" 
                        formatter={(value) => {
                          const config = chartConfig[value as keyof typeof chartConfig];
                          return config ? config.label : value;
                        }}
                      />
                      <Line 
                        type="monotone" 
                        dataKey="payé" 
                        stroke="var(--color-payé)" 
                        strokeWidth={3}
                        dot={false}
                        activeDot={{ r: 6, strokeWidth: 0 }}
                        name="Payé"
                      />
                      <Line 
                        type="monotone" 
                        dataKey="attendu" 
                        stroke="var(--color-attendu)" 
                        strokeWidth={3}
                        strokeDasharray="6 6"
                        dot={false}
                        activeDot={{ r: 6, strokeWidth: 0 }}
                        name="Attendu"
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </ChartContainer>
              ) : (
                <div className="flex h-full items-center justify-center text-muted-foreground border-2 border-dashed rounded-lg">
                  Le graphique d'évolution n'est pas disponible en vue filtrée
                </div>
              )}
            </div>
          </FramePanel>
        </Frame>

        {/* Status Distribution */}
        <Frame>
          <FramePanel>
            <FrameHeader className="px-0 pt-0">
              <FrameTitle>Répartition par statut</FrameTitle>
              <FrameDescription>Distribution des remboursements et échéances</FrameDescription>
            </FrameHeader>
            <div className="h-[300px] w-full mt-4">
              <ChartContainer config={chartConfig} className="h-full w-full">
                <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <ChartTooltip cursor={false} content={<ChartTooltipContent hideLabel />} />
                  <Pie
                    data={statusDistribution}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={60}
                    outerRadius={80}
                    strokeWidth={5}
                    paddingAngle={5}
                  >
                    {statusDistribution.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.fill} />
                    ))}
                  </Pie>
                  <Legend 
                    verticalAlign="bottom" 
                    height={36} 
                    iconType="circle" 
                    className="text-xs" 
                    formatter={(value) => {
                      const config = chartConfig[value as keyof typeof chartConfig];
                      return config ? config.label : value;
                    }}
                  />
                </PieChart>
                </ResponsiveContainer>
              </ChartContainer>
            </div>
          </FramePanel>
        </Frame>
      </div>

      {/* Country Distribution */}
      <Frame>
        <FramePanel>
          <FrameHeader className="px-0 pt-0">
            <FrameTitle>Répartition par pays</FrameTitle>
            <FrameDescription>Engagement et paiements par pays (Top 5 - en milliers FCFA)</FrameDescription>
          </FrameHeader>
          <div className="h-[300px] w-full mt-4">
            <ChartContainer config={chartConfig} className="h-full w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart 
                  data={countryDistribution} 
                  layout="vertical"
                  margin={{ left: -20, right: 20 }}
                >
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} className="stroke-muted/50" />
                  <XAxis 
                    type="number" 
                    tickLine={false}
                    axisLine={false}
                    className="text-xs font-medium" 
                    tickFormatter={(v) => `${Number(v).toLocaleString()}K`} 
                  />
                  <YAxis 
                    type="category" 
                    dataKey="name" 
                    tickLine={false}
                    axisLine={false}
                    className="text-xs font-medium" 
                    width={100} 
                  />
                  <ChartTooltip 
                    cursor={false}
                    content={<ChartTooltipContent indicator="dashed" />} 
                  />
                  <Legend 
                    verticalAlign="top" 
                    align="right"
                    height={36} 
                    iconType="circle" 
                    className="text-xs" 
                    formatter={(value) => {
                      const config = chartConfig[value as keyof typeof chartConfig];
                      return config ? config.label : value;
                    }}
                  />
                  <Bar dataKey="paid" name="payé" fill={COLORS.chart2} stackId="a" radius={[0, 0, 0, 0]} barSize={32} />
                  <Bar dataKey="remaining" name="remaining" fill={COLORS.muted} stackId="a" radius={[0, 4, 4, 0]} barSize={32} />
                </BarChart>
              </ResponsiveContainer>
            </ChartContainer>
          </div>
        </FramePanel>
      </Frame>

      {/* Alerts Section */}
      {overdueAlerts.length > 0 && (
        <Frame className="border-destructive/30">
          <FramePanel className="bg-destructive/5">
            <FrameHeader className="px-0 pt-0 pb-3">
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-5 w-5" style={{ color: COLORS.destructive }} />
                <FrameTitle style={{ color: COLORS.destructive }}>Alertes - Échéances en retard</FrameTitle>
              </div>
              <FrameDescription>
                {stats.overdueCritical || 0} critique(s) &gt; 30j • {stats.overdue30 || 0} modéré(s) 7-30j • {stats.overdue7 || 0} récent(s) &lt; 7j
              </FrameDescription>
            </FrameHeader>
            <div className="space-y-2 mt-2">
              {overdueAlerts.slice(0, 5).map((p) => (
                <div 
                  key={p.id} 
                  className="flex items-center justify-between p-3 rounded-lg bg-background/50 border border-muted/50 hover:bg-background transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <Badge 
                      variant={p.daysOverdue > 30 ? 'destructive' : p.daysOverdue > 7 ? 'warning' : 'neutral'}
                      style={{ 
                        backgroundColor: p.daysOverdue > 30 ? COLORS.destructive : p.daysOverdue > 7 ? COLORS.warning : COLORS.muted,
                        color: p.daysOverdue > 7 ? 'white' : 'inherit'
                      }}
                    >
                      {p.daysOverdue}j
                    </Badge>
                    <div>
                      <span className="font-mono font-bold text-sm">{p.folder.folder_number}</span>
                      <span className="text-muted-foreground text-sm ml-2">
                        {p.folder.applicant?.last_name} {p.folder.applicant?.first_name}
                      </span>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-mono font-bold text-sm">{formatAmount(p.total_amount)}</div>
                    <div className="text-xs text-muted-foreground">
                      Échéance: {format(parseISO(p.due_date), 'dd/MM/yyyy')}
                    </div>
                  </div>
                </div>
              ))}
              {overdueAlerts.length > 5 && (
                <p className="text-sm text-muted-foreground text-center pt-2">
                  +{overdueAlerts.length - 5} autres échéances en retard
                </p>
              )}
            </div>
          </FramePanel>
        </Frame>
      )}

      {/* Folder Details Table */}
      <Frame>
        <FramePanel>
          <FrameHeader className="px-0 pt-0 pb-4">
            <FrameTitle>Détail par dossier</FrameTitle>
            <FrameDescription>
              Dossiers avec remboursement en cours ({folderDetails.length} dossiers)
            </FrameDescription>
          </FrameHeader>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-muted/50">
                  <th className="text-left py-3 px-2 text-sm font-semibold text-muted-foreground">Dossier</th>
                  <th className="text-left py-3 px-2 text-sm font-semibold text-muted-foreground">Client</th>
                  <th className="text-left py-3 px-2 text-sm font-semibold text-muted-foreground">Pays</th>
                  <th className="text-right py-3 px-2 text-sm font-semibold text-muted-foreground">Capital</th>
                  <th className="text-right py-3 px-2 text-sm font-semibold text-muted-foreground">Intérêts</th>
                  <th className="text-right py-3 px-2 text-sm font-semibold text-muted-foreground">Payé</th>
                  <th className="text-right py-3 px-2 text-sm font-semibold text-muted-foreground">Reste</th>
                  <th className="text-center py-3 px-2 text-sm font-semibold text-muted-foreground w-[150px]">Progression</th>
                </tr>
              </thead>
              <tbody>
                {folderDetails.slice(0, 10).map((f) => (
                  <tr key={f.id} className="border-b border-muted/30 hover:bg-muted/30 transition-colors group">
                    <td className="py-3 px-2">
                      <span className="font-mono font-bold text-sm group-hover:text-primary transition-colors">{f.folderNumber}</span>
                    </td>
                    <td className="py-3 px-2 text-sm">{f.applicant}</td>
                    <td className="py-3 px-2 text-sm text-muted-foreground">{f.country}</td>
                    <td className="py-3 px-2 text-right font-mono text-sm">{formatAmount(f.capital)}</td>
                    <td className="py-3 px-2 text-right font-mono text-sm">{formatAmount(f.interest)}</td>
                    <td className="py-3 px-2 text-right font-mono text-sm font-bold" style={{ color: COLORS.success }}>{formatAmount(f.paid)}</td>
                    <td className="py-3 px-2 text-right font-mono text-sm font-bold" style={{ color: COLORS.destructive }}>{formatAmount(f.remaining)}</td>
                    <td className="py-3 px-2">
                      <div className="flex items-center gap-2 px-2">
                        <div className="flex-1 h-1.5 bg-muted/60 rounded-full overflow-hidden shadow-inner">
                          <div 
                            className="h-full rounded-full transition-all duration-500"
                            style={{ 
                              width: `${Math.min(f.rate || 0, 100)}%`,
                              backgroundColor: f.rate >= 80 ? COLORS.success : f.rate >= 50 ? COLORS.warning : COLORS.destructive
                            }}
                          />
                        </div>
                        <span className="text-[10px] font-bold w-9 text-right tabular-nums">{(f.rate || 0).toFixed(0)}%</span>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {folderDetails.length > 10 && (
              <p className="text-sm text-muted-foreground text-center pt-6 pb-2">
                +{folderDetails.length - 10} autres dossiers
              </p>
            )}
          </div>
        </FramePanel>
      </Frame>
    </div>
  )
}
