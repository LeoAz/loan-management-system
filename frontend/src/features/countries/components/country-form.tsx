import { type UseFormReturn } from "react-hook-form";
import { type CountryFormInput } from "../schema";
import {
  Field,
  FieldLabel,
  FieldError,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";

interface CountryFormFieldsProps {
  form: UseFormReturn<CountryFormInput>;
}

export function CountryFormFields({ form }: CountryFormFieldsProps) {
  return (
    <div className="space-y-4">
      <Field invalid={!!form.formState.errors.name}>
        <FieldLabel>Nom du pays</FieldLabel>
        <Input placeholder="Sénégal" {...form.register("name")} />
        <FieldError>{form.formState.errors.name?.message}</FieldError>
      </Field>

      <Field invalid={!!form.formState.errors.code}>
        <FieldLabel>Code (ISO)</FieldLabel>
        <Input placeholder="SN" {...form.register("code")} />
        <FieldError>{form.formState.errors.code?.message}</FieldError>
      </Field>
    </div>
  );
}
