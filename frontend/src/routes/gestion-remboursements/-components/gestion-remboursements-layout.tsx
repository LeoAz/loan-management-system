import { Link, useLocation } from "@tanstack/react-router"
import { cn } from "@/lib/utils"
import type { ReactNode } from "react"
import { Banknote, Clock, ShieldCheck, History, BarChart3 } from "lucide-react"
import type { LucideIcon } from "lucide-react"

const menuItems: {
  title: string
  href: string
  search?: Record<string, string | number | boolean | undefined>
  icon: LucideIcon
  subItems?: {
    title: string
    search: Record<string, string | number | boolean | undefined>
    icon: LucideIcon
  }[]
}[] = [
  {
    title: "États des remboursements",
    href: "/gestion-remboursements",
    search: { view: 'stats' },
    icon: BarChart3,
  },
  {
    title: "Remboursements",
    href: "/gestion-remboursements",
    search: { view: 'all' },
    icon: Banknote,
    subItems: [
      {
        title: "Enregistrés",
        search: { view: 'all', status: 'recorded' },
        icon: History,
      },
      {
        title: "Validés",
        search: { view: 'all', status: 'validated' },
        icon: ShieldCheck,
      }
    ]
  },
  {
    title: "Échéances en attente",
    href: "/gestion-remboursements",
    search: { view: 'pending' },
    icon: Clock,
  },
]

interface GestionRemboursementsLayoutProps {
  children: ReactNode
}

export function GestionRemboursementsLayout({ children }: GestionRemboursementsLayoutProps) {
  const location = useLocation()
  const search = new URLSearchParams(location.search)
  const currentView = search.get('view') || 'all'
  const currentStatus = search.get('status')

  return (
    <div className="container max-w-screen-2xl py-6">
      <div className="flex flex-col gap-8 lg:flex-row lg:gap-10">
        <aside className="lg:w-56 shrink-0">
          <div className="sticky top-24">
            <nav className="space-y-1">
              {menuItems.map((item) => {
                const isActive = currentView === (item.search?.view || 'all') && !currentStatus
                return (
                  <div key={item.title}>
                    <Link
                      to={item.href}
                      search={item.search}
                      className={cn(
                        "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors w-full",
                        isActive
                          ? "bg-primary/10 text-primary"
                          : "text-muted-foreground hover:bg-muted hover:text-foreground"
                      )}
                    >
                      <item.icon className="h-4 w-4" />
                      {item.title}
                    </Link>
                    
                    {item.subItems && (
                      <div className="ml-4 mt-1 space-y-0.5 border-l border-border pl-3">
                        {item.subItems.map((subItem) => {
                          const isSubActive = currentStatus === subItem.search.status
                          return (
                            <Link
                              key={subItem.title}
                              to={item.href}
                              search={subItem.search}
                              className={cn(
                                "flex items-center gap-2 rounded-md px-3 py-1.5 text-xs font-medium transition-colors w-full",
                                isSubActive
                                  ? "bg-primary/10 text-primary"
                                  : "text-muted-foreground hover:bg-muted hover:text-foreground"
                              )}
                            >
                              <subItem.icon className="h-3.5 w-3.5" />
                              {subItem.title}
                            </Link>
                          )
                        })}
                      </div>
                    )}
                  </div>
                )
              })}
            </nav>
          </div>
        </aside>

        <main className="flex-1 min-w-0">
          {children}
        </main>
      </div>
    </div>
  )
}
