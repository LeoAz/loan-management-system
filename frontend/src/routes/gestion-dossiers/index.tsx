import { createFileRoute, Link, useSearch } from '@tanstack/react-router'
import { LoansList } from '@/features/loans/components/loans-list'
import { Button } from '@/components/ui/button'
import { Plus } from 'lucide-react'
import { GestionDossiersLayout } from './-components/gestion-dossiers-layout'
import { useState } from 'react'

export const Route = createFileRoute('/gestion-dossiers/')({
  component: GestionDossiers,
  validateSearch: (search: Record<string, unknown>) => {
    return {
      status: (search.status as string) || '',
    }
  },
})

function GestionDossiers() {
  const { status } = useSearch({ from: '/gestion-dossiers/' })
  const [statusCounts, setStatusCounts] = useState<Record<string, number>>({})

  return (
    <GestionDossiersLayout 
      currentStatus={status} 
      statusCounts={statusCounts}
    >
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Gestion des dossiers de crédit</h1>
            <p className="text-sm text-muted-foreground">
              Visualisez et gérez l'ensemble des demandes de prêt.
            </p>
          </div>
          <Button
            size="sm"
            className="h-9 px-4"
            render={(props) => (
              <Link to="/gestion-dossiers/nouveau" {...props}>
                <Plus className="mr-2 h-4 w-4" />
                Nouveau Dossier
              </Link>
            )}
          />
        </div>
        <LoansList status={status} onCountsChange={setStatusCounts} />
      </div>
    </GestionDossiersLayout>
  )
}
