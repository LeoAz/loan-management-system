import { DataTable, type ColumnDef } from '@/components/shared/data-table'
import type { User } from '@/features/auth/types'
import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"
import { useState, useEffect } from 'react'
import { useUsers } from '../hooks/use-users'
import { useLocation } from '@tanstack/react-router'
import { useQuery } from '@tanstack/react-query'
import { loanService } from '@/features/loans/api/loan-service'
import { SettingsLayout } from '@/routes/admin/-components/settings-layout'
import { Button } from '@/components/ui/button'
import { MoreHorizontal, Pencil, Plus, Trash } from "lucide-react"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Sheet,
  SheetHeader,
  SheetPopup,
  SheetTitle,
  SheetDescription,
  SheetTrigger,
} from "@/components/ui/sheet"
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogClose,
} from "@/components/ui/alert-dialog"
import { Form } from '@/components/ui/form'
import { UserFormFields } from './user-form'
import { useUserForm } from '../hooks/use-user-form'
import { useUserActions } from '../hooks/use-user-actions'
import type { UserFormInput } from '../schema'

export function UsersManager() {
  const [page, setPage] = useState(1)
  const [perPage] = useState(20)
  const [searchQuery, setSearchQuery] = useState("")
  const [isSheetOpen, setIsSheetOpen] = useState(false)
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false)
  const [selectedUser, setSelectedUser] = useState<User | null>(null)
  
  const location = useLocation()
  const isGestionDossiers = location.pathname.startsWith('/gestion-dossiers')

  const { createUser, updateUser, deleteUser, isCreating, isUpdating, isDeleting } = useUserActions()
  const userForm = useUserForm(selectedUser || undefined)

  useEffect(() => {
    if (isSheetOpen) {
      if (selectedUser) {
        userForm.reset({
          first_name: selectedUser.first_name || "",
          last_name: selectedUser.last_name || "",
          email: selectedUser.email || "",
          username: selectedUser.username || "",
          job_title: selectedUser.job_title || "",
          role_id: selectedUser.role_id?.toString() || "",
          password: "",
          password_confirmation: "",
        })
      } else {
        userForm.reset({
          first_name: "",
          last_name: "",
          email: "",
          username: "",
          job_title: "",
          role_id: "",
          password: "",
          password_confirmation: "",
        })
      }
    }
  }, [selectedUser, isSheetOpen, userForm])

  const handleCreateOrUpdate = async (values: UserFormInput) => {
    try {
      if (selectedUser) {
        await updateUser({ id: selectedUser.id, userData: values })
      } else {
        await createUser(values)
      }
      setIsSheetOpen(false)
      setSelectedUser(null)
    } catch {
      // Erreur gérée dans le hook
    }
  }

  const handleDelete = async () => {
    if (selectedUser) {
      try {
        await deleteUser(selectedUser.id)
        setIsDeleteDialogOpen(false)
        setSelectedUser(null)
      } catch {
        // Erreur gérée dans le hook
      }
    }
  }

  const openEditSheet = (user: User) => {
    setSelectedUser(user)
    setIsSheetOpen(true)
  }

  const openDeleteDialog = (user: User) => {
    setSelectedUser(user)
    setIsDeleteDialogOpen(true)
  }

  // On utilise loanService.getUsers() (Core Service) quand on est dans la gestion des dossiers
  const coreUsersQuery = useQuery({
    queryKey: ['core_users'],
    queryFn: () => loanService.getUsers(),
    enabled: isGestionDossiers
  })

  const { data: authUsersData, isLoading: isAuthLoading } = useUsers({ 
    page, 
    per_page: perPage,
    query: searchQuery
  })

  const isLoading = isGestionDossiers ? coreUsersQuery.isLoading : isAuthLoading

  // Transformation des données
  const users = isGestionDossiers 
    ? coreUsersQuery.data || []
    : authUsersData?.data?.map((item: { id: string; attributes: User }) => ({
        ...item.attributes,
        id: item.id,
      })) || []

  const meta = isGestionDossiers
    ? { current_page: 1, total_pages: 1, total_count: users.length }
    : (authUsersData?.meta || { current_page: 1, total_pages: 1, total_count: 0 })

  const columns: ColumnDef<User>[] = [
    {
      header: 'NOM',
      accessorKey: 'last_name',
      cell: (user) => (
        <div className="text-foreground font-medium">
          {user.first_name} {user.last_name}
        </div>
      ),
    },
    {
      header: 'EMAIL',
      accessorKey: 'email',
    },
    {
      header: 'RÔLE',
      accessorKey: 'role',
      cell: (user) => {
        const role = user.role?.toLowerCase() || 'user'
        const badgeConfig: Record<string, { color: string }> = {
          super_admin: { color: 'bg-red-500' },
          administrator: { color: 'bg-amber-500' },
          supervisor: { color: 'bg-blue-500' },
          internal: { color: 'bg-emerald-500' },
          student: { color: 'bg-indigo-500' },
          user: { color: 'bg-muted-foreground/64' },
        }
        
        const config = badgeConfig[role] || badgeConfig.user

        return (
          <Badge variant="outline" className="bg-muted/10 tracking-tight py-0.5 px-2 rounded-md border-muted">
            <span
              aria-hidden="true"
              className={cn("size-1.5 rounded-full mr-2", config.color)}
            />
            {role.toUpperCase()}
          </Badge>
        )
      },
    },
    {
      header: 'Actions',
      accessorKey: 'actions',
      cell: (user) => !isGestionDossiers && (
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <Button variant="ghost" size="icon">
                <MoreHorizontal className="h-4 w-4" />
                <span className="sr-only">Ouvrir le menu</span>
              </Button>
            }
          />
          <DropdownMenuContent align="end">
            <DropdownMenuLabel>Actions</DropdownMenuLabel>
            <DropdownMenuItem onClick={() => openEditSheet(user)}>
              <Pencil className="mr-2 h-4 w-4" />
              Modifier
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem 
              className="text-destructive focus:text-destructive"
              onClick={() => openDeleteDialog(user)}
            >
              <Trash className="mr-2 h-4 w-4" />
              Supprimer
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      ),
    }
  ]

  const content = (
    <div className="space-y-4">
      {!isGestionDossiers && (
        <div className="flex flex-col gap-1">
          <h2 className="text-2xl font-bold tracking-tight">Utilisateurs</h2>
          <p className="text-muted-foreground">Liste des utilisateurs du système.</p>
        </div>
      )}
      <DataTable 
        columns={columns} 
        data={users} 
        isLoading={isLoading} 
        searchPlaceholder="Rechercher par email..."
        onSearch={(query) => {
          setSearchQuery(query)
          setPage(1)
        }}
        pagination={{
          currentPage: meta.current_page,
          totalPages: meta.total_pages,
          totalCount: meta.total_count,
          onPageChange: (newPage) => setPage(newPage)
        }}
      />
    </div>
  )

  if (isGestionDossiers) {
    return content
  }

  return (
    <Sheet open={isSheetOpen} onOpenChange={setIsSheetOpen}>
      <SettingsLayout
        title="Utilisateurs"
        description="Liste des utilisateurs du système."
      >
        <DataTable 
          columns={columns} 
          data={users} 
          isLoading={isLoading} 
          searchPlaceholder="Rechercher par email..."
          onSearch={(query) => {
            setSearchQuery(query)
            setPage(1)
          }}
          pagination={{
            currentPage: meta.current_page,
            totalPages: meta.total_pages,
            totalCount: meta.total_count,
            onPageChange: (newPage) => setPage(newPage)
          }}
          actions={
            <SheetTrigger 
              render={
                <Button onClick={() => setSelectedUser(null)}>
                  <Plus className="mr-2 h-4 w-4" />
                  Nouvel Utilisateur
                </Button>
              }
            />
          }
        />
      </SettingsLayout>

      <SheetPopup variant="inset">
        <Form className="h-full gap-0" onSubmit={userForm.handleSubmit(handleCreateOrUpdate)}>
          <SheetHeader>
            <SheetTitle>
              {selectedUser ? "Modifier l'utilisateur" : "Nouvel utilisateur"}
            </SheetTitle>
            <SheetDescription>
              {selectedUser 
                ? "Modifiez les informations de l'utilisateur." 
                : "Créez un nouvel utilisateur dans le système."}
            </SheetDescription>
          </SheetHeader>

          <div className="flex-1 overflow-y-auto p-6">
            <UserFormFields form={userForm} user={selectedUser || undefined} />
          </div>

          <div className="mt-auto border-t p-6">
            <div className="flex justify-end gap-3">
              <Button type="button" variant="outline" onClick={() => setIsSheetOpen(false)}>
                Annuler
              </Button>
              <Button type="submit" isLoading={isCreating || isUpdating}>
                {selectedUser ? "Mettre à jour" : "Créer"}
              </Button>
            </div>
          </div>
        </Form>
      </SheetPopup>

      <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Supprimer l'utilisateur</AlertDialogTitle>
            <AlertDialogDescription>
              Êtes-vous sûr de vouloir supprimer cet utilisateur ? Cette action est irréversible.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogClose render={<Button variant="outline">Annuler</Button>} />
            <Button 
              variant="destructive" 
              onClick={handleDelete}
              isLoading={isDeleting}
            >
              Supprimer
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Sheet>
  )
}
