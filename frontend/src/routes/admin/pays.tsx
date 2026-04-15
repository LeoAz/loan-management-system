import { createFileRoute } from '@tanstack/react-router'
import { CountriesManager } from '../../features/countries/components/countries-manager'

export const Route = createFileRoute('/admin/pays')({
  component: CountriesManager,
})
