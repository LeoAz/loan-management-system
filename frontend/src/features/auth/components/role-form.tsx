import { Controller, type UseFormReturn } from "react-hook-form";
import { type RoleFormInput } from "../schema";
import {
  Field,
  FieldLabel,
  FieldError,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { usePermissions } from "../hooks/use-roles";
import { Checkbox } from "@/components/ui/checkbox";
import type { Permission } from "../types";

interface RoleFormFieldsProps {
  form: UseFormReturn<RoleFormInput>;
}

export function RoleFormFields({ form }: RoleFormFieldsProps) {
  const { data: permissionsResponse, isLoading } = usePermissions();
  const permissions = permissionsResponse?.data?.map((item: { id: string; attributes: Permission }) => ({
    ...item.attributes,
    id: item.id,
  })) || [];

  return (
    <div className="space-y-6">
      <Field invalid={!!form.formState.errors.name}>
        <FieldLabel>Nom du rôle</FieldLabel>
        <Input placeholder="Administrateur" {...form.register("name")} />
        <FieldError>{form.formState.errors.name?.message}</FieldError>
      </Field>

      <Field invalid={!!form.formState.errors.permission_ids}>
        <FieldLabel>Permissions</FieldLabel>
        {isLoading ? (
          <p className="text-sm text-muted-foreground">Chargement des permissions...</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {permissions.map((permission) => (
              <Controller
                key={permission.id}
                control={form.control}
                name="permission_ids"
                render={({ field }) => {
                  const isChecked = field.value?.includes(permission.id);
                  return (
                    <div className="flex items-start space-x-3 space-y-0">
                      <Checkbox
                        id={permission.id}
                        checked={isChecked}
                        onCheckedChange={(checked) => {
                          const current = field.value || [];
                          const updated = checked
                            ? [...current, permission.id]
                            : current.filter((id) => id !== permission.id);
                          field.onChange(updated);
                        }}
                      />
                      <div className="grid gap-1.5 leading-none">
                        <label
                          htmlFor={permission.id}
                          className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 cursor-pointer"
                        >
                          {permission.name}
                        </label>
                        {permission.description && (
                          <p className="text-sm text-muted-foreground">
                            {permission.description}
                          </p>
                        )}
                      </div>
                    </div>
                  );
                }}
              />
            ))}
          </div>
        )}
        <FieldError>{form.formState.errors.permission_ids?.message as string}</FieldError>
      </Field>
    </div>
  );
}
