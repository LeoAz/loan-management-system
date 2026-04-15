import { type UseFormReturn } from "react-hook-form";
import { type PermissionFormInput } from "../schema";
import {
  Field,
  FieldLabel,
  FieldError,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

interface PermissionFormFieldsProps {
  form: UseFormReturn<PermissionFormInput>;
}

export function PermissionFormFields({ form }: PermissionFormFieldsProps) {
  return (
    <div className="space-y-4">
      <Field invalid={!!form.formState.errors.name}>
        <FieldLabel>Nom de la permission</FieldLabel>
        <Input placeholder="manage_users" {...form.register("name")} />
        <FieldError>{form.formState.errors.name?.message}</FieldError>
      </Field>

      <Field invalid={!!form.formState.errors.description}>
        <FieldLabel>Description</FieldLabel>
        <Textarea 
          placeholder="Permet de gérer les utilisateurs du système" 
          {...form.register("description")} 
        />
        <FieldError>{form.formState.errors.description?.message}</FieldError>
      </Field>
    </div>
  );
}
