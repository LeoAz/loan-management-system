import { DataTable, type ColumnDef } from '@/components/shared/data-table'
import type { Role } from '@/features/auth/types'
import { Badge } from "@/components/ui/badge"
import { useRoles } from '../hooks/use-roles'
import { useLocation } from '@tanstack/react-router'
import { SettingsLayout } from '@/routes/admin/-components/settings-layout'
import { Button } from '@/components/ui/button'
import { MoreHorizontal, Pencil, Plus, Trash } from "lucide-react"
import { useState, useEffect } from 'react'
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
import { RoleFormFields } from './role-form'
import { useRoleForm } from '../hooks/use-role-form'
import { useRoleActions } from '../hooks/use-role-actions'
import type { RoleFormInput } from '../schema'

export function RolesManager() {
  const [isSheetOpen, setIsSheetOpen] = useState(false)
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false)
  const [selectedRole, setSelectedRole] = useState<Role | null>(null)
  
  const { data, isLoading } = useRoles()
  const location = useLocation()
  const isGestionDossiers = location.pathname.startsWith('/gestion-dossiers')

  const { createRole, updateRole, deleteRole, isCreating, isUpdating, isDeleting } = useRoleActions()
  const roleForm = useRoleForm(selectedRole || undefined)

  useEffect(() => {
    if (isSheetOpen) {
      roleForm.reset({
        name: selectedRole?.name || "",
        permission_ids: selectedRole?.permissions?.map(p => p.id) || [],
      })
    }
  }, [selectedRole, isSheetOpen, roleForm])

  const handleCreateOrUpdate = async (values: RoleFormInput) => {
    try {
      if (selectedRole) {
        await updateRole({ id: selectedRole.id, roleData: values })
      } else {
        await createRole(values)
      }
      setIsSheetOpen(false)
      setSelectedRole(null)
    } catch {
      // Erreur gérée dans le hook
    }
  }

  const handleDelete = async () => {
    if (selectedRole) {
      try {
        await deleteRole(selectedRole.id)
        setIsDeleteDialogOpen(false)
        setSelectedRole(null)
      } catch {
        // Erreur gérée dans le hook
      }
    }
  }

  const openEditSheet = (role: Role) => {
    setSelectedRole(role)
    setIsSheetOpen(true)
  }

  const openDeleteDialog = (role: Role) => {
    setSelectedRole(role)
    setIsDeleteDialogOpen(true)
  }

  // Transform data from JSONAPI format
  const roles = data?.data?.map((item: { id: string; attributes: Role }) => ({
    ...item.attributes,
    id: item.id,
    permissions: item.attributes.permissions || [],
  })) || []

  const columns: ColumnDef<Role>[] = [
    {
      accessorKey: "name",
      header: "Nom du rôle",
      cell: (role) => {
        return <div className="font-medium">{role.name}</div>
      },
    },
    {
      accessorKey: "permissions",
      header: "Permissions",
      cell: (role) => {
        const permissions = role.permissions || []
        return (
          <div className="flex flex-wrap gap-1">
            {permissions.length > 0 ? (
              permissions.slice(0, 5).map((p) => (
                <Badge key={p.id} variant="secondary" className="text-[10px]">
                  {p.name}
                </Badge>
              ))
            ) : (
              <span className="text-muted-foreground text-xs">Aucune permission</span>
            )}
            {permissions.length > 5 && (
              <Badge variant="secondary" className="text-[10px]">
                +{permissions.length - 5}
              </Badge>
            )}
          </div>
        )
      },
    },
    {
      header: 'Actions',
      accessorKey: 'actions',
      cell: (role) => !isGestionDossiers && (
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
            <DropdownMenuItem onClick={() => openEditSheet(role)}>
              <Pencil className="mr-2 h-4 w-4" />
              Modifier
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem 
              className="text-destructive focus:text-destructive"
              onClick={() => openDeleteDialog(role)}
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
          <h2 className="text-2xl font-bold tracking-tight">Rôles</h2>
          <p className="text-muted-foreground">Liste des rôles du système.</p>
        </div>
      )}
      <DataTable
        columns={columns}
        data={roles}
        isLoading={isLoading}
      />
    </div>
  )

  if (isGestionDossiers) {
    return content
  }

  return (
    <Sheet open={isSheetOpen} onOpenChange={setIsSheetOpen}>
      <SettingsLayout
        title="Rôles"
        description="Liste des rôles du système."
      >
        <DataTable
          columns={columns}
          data={roles}
          isLoading={isLoading}
          actions={
            <SheetTrigger 
              render={
                <Button onClick={() => setSelectedRole(null)}>
                  <Plus className="mr-2 h-4 w-4" />
                  Nouveau Rôle
                </Button>
              }
            />
          }
        />
      </SettingsLayout>

      <SheetPopup variant="inset">
        <Form className="h-full gap-0" onSubmit={roleForm.handleSubmit(handleCreateOrUpdate)}>
          <SheetHeader>
            <SheetTitle>
              {selectedRole ? "Modifier le rôle" : "Nouveau rôle"}
            </SheetTitle>
            <SheetDescription>
              {selectedRole 
                ? "Modifiez le nom et les permissions du rôle." 
                : "Créez un nouveau rôle dans le système."}
            </SheetDescription>
          </SheetHeader>

          <div className="flex-1 overflow-y-auto p-6">
            <RoleFormFields form={roleForm} />
          </div>

          <div className="mt-auto border-t p-6">
            <div className="flex justify-end gap-3">
              <Button type="button" variant="outline" onClick={() => setIsSheetOpen(false)}>
                Annuler
              </Button>
              <Button type="submit" isLoading={isCreating || isUpdating}>
                {selectedRole ? "Mettre à jour" : "Créer"}
              </Button>
            </div>
          </div>
        </Form>
      </SheetPopup>

      <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Supprimer le rôle</AlertDialogTitle>
            <AlertDialogDescription>
              Êtes-vous sûr de vouloir supprimer ce rôle ? Cette action est irréversible.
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
