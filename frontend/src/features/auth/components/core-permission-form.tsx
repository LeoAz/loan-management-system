import { Controller, type UseFormReturn } from "react-hook-form";
import { type CorePermissionFormInput } from "../schema";
import {
  Field,
  FieldLabel,
  FieldError,
} from "@/components/ui/field";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { useQuery } from "@tanstack/react-query";
import { loanService } from "@/features/loans/api/loan-service";

interface CorePermissionFormFieldsProps {
  form: UseFormReturn<CorePermissionFormInput>;
}

export function CorePermissionFormFields({ form }: CorePermissionFormFieldsProps) {
  const { data: users, isLoading: isLoadingUsers } = useQuery({
    queryKey: ['core_users'],
    queryFn: () => loanService.getUsers(),
  });

  const { data: loanTypes, isLoading: isLoadingLoanTypes } = useQuery({
    queryKey: ['loan_types'],
    queryFn: () => loanService.getLoanTypes(),
  });

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Controller
          control={form.control}
          name="user_id"
          render={({ field }) => (
            <Field invalid={!!form.formState.errors.user_id}>
              <FieldLabel>Utilisateur</FieldLabel>
              <Select onValueChange={field.onChange} value={field.value}>
                <SelectTrigger>
                  <SelectValue placeholder={isLoadingUsers ? "Chargement..." : "Sélectionner un utilisateur"} />
                </SelectTrigger>
                <SelectContent>
                  {users?.map((user) => (
                    <SelectItem key={user.id} value={user.id}>
                      {user.first_name} {user.last_name} ({user.email})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FieldError>{form.formState.errors.user_id?.message}</FieldError>
            </Field>
          )}
        />

        <Controller
          control={form.control}
          name="loan_type_id"
          render={({ field }) => (
            <Field invalid={!!form.formState.errors.loan_type_id}>
              <FieldLabel>Type de Prêt</FieldLabel>
              <Select onValueChange={field.onChange} value={field.value}>
                <SelectTrigger>
                  <SelectValue placeholder={isLoadingLoanTypes ? "Chargement..." : "Sélectionner un type de prêt"} />
                </SelectTrigger>
                <SelectContent>
                  {loanTypes?.map((type) => (
                    <SelectItem key={type.id} value={type.id}>
                      {type.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FieldError>{form.formState.errors.loan_type_id?.message}</FieldError>
            </Field>
          )}
        />
      </div>

      <div className="space-y-4">
        <Field>
          <FieldLabel>Permissions</FieldLabel>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 border rounded-lg p-4 bg-muted/5">
            {[
              { id: "can_read", label: "Lecture" },
              { id: "can_create", label: "Création" },
              { id: "can_update", label: "Modification" },
              { id: "can_delete", label: "Suppression" },
              { id: "can_validate", label: "Validation" },
            ].map((item) => (
              <Controller
                key={item.id}
                control={form.control}
                name={item.id as keyof CorePermissionFormInput}
                render={({ field }) => (
                  <div className="flex items-center space-x-3">
                    <Checkbox
                      id={item.id}
                      checked={field.value}
                      onCheckedChange={field.onChange}
                    />
                    <label
                      htmlFor={item.id}
                      className="text-sm font-medium leading-none cursor-pointer"
                    >
                      {item.label}
                    </label>
                  </div>
                )}
              />
            ))}
          </div>
        </Field>
      </div>

      <Field invalid={!!form.formState.errors.description}>
        <FieldLabel>Description (optionnel)</FieldLabel>
        <Textarea 
          placeholder="Raison de l'attribution de ces permissions..." 
          {...form.register("description")} 
        />
        <FieldError>{form.formState.errors.description?.message}</FieldError>
      </Field>
    </div>
  );
}
