import { createFileRoute, redirect } from '@tanstack/react-router'
import { z } from 'zod'
import AppLayout from '@/components/layout/app-layout'

const searchSchema = z.object({
  countryId: z.string().optional(),
  from: z.string().optional(),
  to: z.string().optional(),
  view: z.enum(['all', 'pending', 'stats']).optional().default('stats'),
  status: z.enum(['recorded', 'validated']).optional(),
})

export const Route = createFileRoute('/gestion-remboursements')({
  validateSearch: (search) => searchSchema.parse(search),
  beforeLoad: () => {
    const token = localStorage.getItem('token')
    if (!token) {
      throw redirect({
        to: '/login',
      })
    }
  },
  component: AppLayout,
})
