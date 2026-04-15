import { DataTable, type ColumnDef } from '@/components/shared/data-table'
import { usePermissions } from '../hooks/use-roles'
import type { Permission } from '../types'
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
import { PermissionFormFields } from './permission-form'
import { usePermissionForm } from '../hooks/use-permission-form'
import { usePermissionActions } from '../hooks/use-permission-actions'
import type { PermissionFormInput } from '../schema'

export function AuthPermissions() {
  const [isSheetOpen, setIsSheetOpen] = useState(false)
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false)
  const [selectedPermission, setSelectedPermission] = useState<Permission | null>(null)

  const { data, isLoading } = usePermissions()

  const { createPermission, updatePermission, deletePermission, isCreating, isUpdating, isDeleting } = usePermissionActions()
  const permissionForm = usePermissionForm(selectedPermission || undefined)

  useEffect(() => {
    if (isSheetOpen) {
      permissionForm.reset({
        name: selectedPermission?.name || "",
        description: selectedPermission?.description || "",
      })
    }
  }, [selectedPermission, isSheetOpen, permissionForm])

  const handleCreateOrUpdate = async (values: PermissionFormInput) => {
    try {
      if (selectedPermission) {
        await updatePermission({ id: selectedPermission.id, permissionData: values })
      } else {
        await createPermission(values)
      }
      setIsSheetOpen(false)
      setSelectedPermission(null)
    } catch {
      // Erreur gérée dans le hook
    }
  }

  const handleDelete = async () => {
    if (selectedPermission) {
      try {
        await deletePermission(selectedPermission.id)
        setIsDeleteDialogOpen(false)
        setSelectedPermission(null)
      } catch {
        // Erreur gérée dans le hook
      }
    }
  }

  const openEditSheet = (permission: Permission) => {
    setSelectedPermission(permission)
    setIsSheetOpen(true)
  }

  const openDeleteDialog = (permission: Permission) => {
    setSelectedPermission(permission)
    setIsDeleteDialogOpen(true)
  }

  // Transform data from JSONAPI format
  const permissions = (data as { data: { id: string; attributes: Permission }[] })?.data?.map((item) => ({
    ...item.attributes,
    id: item.id,
  })) || []

  const columns: ColumnDef<Permission>[] = [
    {
      accessorKey: "name",
      header: "Nom de la permission",
      cell: (permission) => {
        return <div className="font-medium">{permission.name}</div>
      },
    },
    {
      accessorKey: "description",
      header: "Description",
      cell: (permission) => {
        return <div className="text-muted-foreground">{permission.description || "-"}</div>
      },
    },
    {
      header: 'Actions',
      accessorKey: 'actions',
      cell: (permission) => (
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
            <DropdownMenuItem onClick={() => openEditSheet(permission)}>
              <Pencil className="mr-2 h-4 w-4" />
              Modifier
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem 
              className="text-destructive focus:text-destructive"
              onClick={() => openDeleteDialog(permission)}
            >
              <Trash className="mr-2 h-4 w-4" />
              Supprimer
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      ),
    }
  ]

  return (
    <Sheet open={isSheetOpen} onOpenChange={setIsSheetOpen}>
      <SettingsLayout
        title="Permissions"
        description="Liste des permissions disponibles dans le service d'authentification."
      >
        <DataTable
          columns={columns}
          data={permissions}
          isLoading={isLoading}
          actions={
            <SheetTrigger 
              render={
                <Button onClick={() => setSelectedPermission(null)}>
                  <Plus className="mr-2 h-4 w-4" />
                  Nouvelle Permission
                </Button>
              }
            />
          }
        />
      </SettingsLayout>

      <SheetPopup variant="inset">
        <Form className="h-full gap-0" onSubmit={permissionForm.handleSubmit(handleCreateOrUpdate)}>
          <SheetHeader>
            <SheetTitle>
              {selectedPermission ? "Modifier la permission" : "Nouvelle permission"}
            </SheetTitle>
            <SheetDescription>
              {selectedPermission 
                ? "Modifiez le nom et la description de la permission." 
                : "Créez une nouvelle permission dans le système."}
            </SheetDescription>
          </SheetHeader>

          <div className="flex-1 overflow-y-auto p-6">
            <PermissionFormFields form={permissionForm} />
          </div>

          <div className="mt-auto border-t p-6">
            <div className="flex justify-end gap-3">
              <Button type="button" variant="outline" onClick={() => setIsSheetOpen(false)}>
                Annuler
              </Button>
              <Button type="submit" isLoading={isCreating || isUpdating}>
                {selectedPermission ? "Mettre à jour" : "Créer"}
              </Button>
            </div>
          </div>
        </Form>
      </SheetPopup>

      <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Supprimer la permission</AlertDialogTitle>
            <AlertDialogDescription>
              Êtes-vous sûr de vouloir supprimer cette permission ? Cette action est irréversible.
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
