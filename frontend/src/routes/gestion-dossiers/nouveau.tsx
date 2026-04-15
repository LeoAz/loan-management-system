import { createFileRoute } from '@tanstack/react-router'
import { CreateLoanFolderWizard } from '@/features/loans/components/create-loan-wizard'

export const Route = createFileRoute('/gestion-dossiers/nouveau')({
  validateSearch: (search: Record<string, unknown>): { id?: string } => {
    return {
      id: search.id as string | undefined,
    }
  },
  component: CreateLoanFolderPage,
})

function CreateLoanFolderPage() {
  const { id } = Route.useSearch();

  return (
    <div className="container mx-auto py-6 space-y-8">
      <div className="flex flex-col gap-1">
        <h3 className="text-3xl font-bold tracking-tight">
          {id ? 'Reprendre le dossier' : 'Nouveau Dossier de Prêt'}
        </h3>
        <p className="text-muted-foreground">
          {id 
            ? 'Continuez la saisie des informations pour ce dossier.' 
            : 'Remplissez les informations ci-dessous pour initier une nouvelle demande de crédit.'}
        </p>
      </div>
      
      <CreateLoanFolderWizard folderId={id} />
    </div>
  )
}
