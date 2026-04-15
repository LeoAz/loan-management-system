import { createFileRoute } from '@tanstack/react-router'
import { LoanDetailsView } from '@/features/loans/components/loan-details-view'

export const Route = createFileRoute('/gestion-dossiers/$id')({
  component: LoanDetailsPage,
})

function LoanDetailsPage() {
  const { id } = Route.useParams()
  return <LoanDetailsView folderId={id} />
}
