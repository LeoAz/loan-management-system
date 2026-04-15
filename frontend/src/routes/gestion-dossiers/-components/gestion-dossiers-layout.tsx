import { Link, useLocation } from "@tanstack/react-router"
import { cn } from "@/lib/utils"
import type { ReactNode } from "react"
import { Users, Lock, FileText, Plus, CheckCircle, XCircle, Clock, Archive } from "lucide-react"
import type { LucideIcon } from "lucide-react"
import { useAuth } from "@/features/auth/hooks/use-auth"

import { Badge } from "@/components/ui/badge"
import type { LoanStatus } from "@/features/loans/types"

const adminItems: {
  title: string
  href: string
  icon: LucideIcon
}[] = [
  {
    title: "Utilisateurs",
    href: "/gestion-dossiers/utilisateurs",
    icon: Users,
  },
  {
    title: "Permissions",
    href: "/gestion-dossiers/permissions",
    icon: Lock,
  },
]

const statusItems: {
  title: string
  value: string
  icon: LucideIcon
  color?: string
}[] = [
  { title: "Tous les dossiers", value: "", icon: FileText },
  { title: "En création", value: "creation", icon: Plus, color: "text-orange-500" },
  { title: "Soumis", value: "submitted", icon: Clock, color: "text-blue-500" },
  { title: "Validés", value: "validated", icon: CheckCircle, color: "text-green-500" },
  { title: "Rejetés", value: "rejected", icon: XCircle, color: "text-red-500" },
  { title: "Clos", value: "closed", icon: Archive, color: "text-gray-500" },
  { title: "Résiliés", value: "terminated", icon: XCircle, color: "text-gray-600" },
]

interface GestionDossiersLayoutProps {
  children: ReactNode
  currentStatus?: string
  statusCounts?: Partial<Record<LoanStatus | string, number>>
}

export function GestionDossiersLayout({ children, currentStatus, statusCounts: manualCounts }: GestionDossiersLayoutProps) {
  const location = useLocation()
  const { hasRole } = useAuth()
  const isSuperAdmin = hasRole('super_admin')

  const rawCounts = manualCounts || {}
  const computedAll = (rawCounts as Record<string, number>) && Object.keys(rawCounts).length > 0
    ? (rawCounts as Record<string, number>)['all'] ?? Object.values(rawCounts as Record<string, number>).reduce((acc, v) => acc + (v || 0), 0)
    : 0
  const statusCounts = { ...(rawCounts as Record<string, number>), all: computedAll }

  return (
    <div className="container max-w-screen-2xl pt-4">
      <div className="flex flex-col lg:flex-row lg:space-x-12 lg:space-y-0">
        <aside className="lg:w-64 shrink-0">
          <div className="sticky top-42">
            <div className="py-2">
              <h2 className="mb-2 px-4 font-semibold tracking-tight text-xl">
                Etat des dossiers
              </h2>
              <nav className="flex space-x-2 lg:flex-col lg:space-x-0 lg:space-y-1">
                {statusItems.map((item) => (
                  <Link
                    key={item.value}
                    to="/gestion-dossiers"
                    search={{ status: item.value || "" }}
                    className={cn(
                      "flex items-center justify-between rounded-lg px-3 py-2 text-sm font-medium transition-colors hover:bg-accent hover:text-accent-foreground w-full",
                      currentStatus === item.value
                        ? "bg-accent text-accent-foreground"
                        : "text-muted-foreground"
                    )}
                  >
                    <div className="flex items-center gap-3">
                      <item.icon className={cn("h-4 w-4", item.color)} />
                      {item.title}
                    </div>
                    {statusCounts && (statusCounts[item.value] !== undefined || (item.value === "" && statusCounts["all"] !== undefined)) && (
                      <Badge variant="outline" size="sm" className="ml-auto font-semibold">
                        {item.value === "" ? (statusCounts["all"] || 0) : (statusCounts[item.value] || 0)}
                      </Badge>
                    )}
                  </Link>
                ))}
              </nav>
            </div>

            {isSuperAdmin && (
              <>
                <div className="h-px bg-border mx-6" />

                <div className="px-3 py-2">
                  <h2 className="mb-2 px-4 text-lg font-semibold tracking-tight">
                    Accès aux dossiers
                  </h2>
                  <nav className="flex space-x-2 lg:flex-col lg:space-x-0 lg:space-y-1">
                    {adminItems.map((item) => (
                      <Link
                        key={item.href}
                        to={item.href}
                        className={cn(
                          "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors hover:bg-accent hover:text-accent-foreground",
                          location.pathname === item.href
                            ? "bg-accent text-accent-foreground"
                            : "text-muted-foreground"
                        )}
                      >
                        <item.icon className="h-4 w-4" />
                        {item.title}
                      </Link>
                    ))}
                  </nav>
                </div>
              </>
            )}
          </div>
        </aside>

        <main className="flex-1 min-w-0">
          {children}
        </main>
      </div>
    </div>
  )
}
