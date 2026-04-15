import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { corePermissionFormSchema, type CorePermissionFormInput } from '../schema';
import type { PermissionAttributes } from '@/features/loans/types';

export function useCorePermissionForm(permission?: PermissionAttributes) {
  return useForm<CorePermissionFormInput>({
    resolver: zodResolver(corePermissionFormSchema),
    defaultValues: {
      user_id: permission?.user_id || "",
      loan_type_id: permission?.loan_type_id || "",
      can_read: permission?.can_read || false,
      can_create: permission?.can_create || false,
      can_update: permission?.can_update || false,
      can_delete: permission?.can_delete || false,
      can_validate: permission?.can_validate || false,
      description: permission?.description || "",
    },
  });
}
