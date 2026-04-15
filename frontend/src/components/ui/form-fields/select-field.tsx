import { forwardRef } from 'react';
import { Controller, type Control, type FieldPath, type FieldValues } from 'react-hook-form';
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from '@/components/ui/select';
import { cn } from '@/lib/utils';

type SelectOption = {
  value: string;
  label: string;
  description?: string;
};

type FormFieldBaseProps = {
  label: string;
  error?: string;
  description?: string;
  required?: boolean;
};

type SelectFieldProps<T extends FieldValues> = FormFieldBaseProps & {
  control: Control<T>;
  name: FieldPath<T>;
  options: SelectOption[];
  placeholder?: string;
};

function SelectFieldInner<T extends FieldValues>(
  { control, name, label, error, description, required, options, placeholder, className }: SelectFieldProps<T>,
  ref: React.ForwardedRef<HTMLButtonElement>
) {
  return (
    <div className={cn('space-y-2', className)}>
      <label htmlFor={name} className="text-sm font-medium text-foreground">
        {label}
        {required && <span className="text-destructive ml-1">*</span>}
      </label>
      <Controller
        control={control}
        name={name}
        render={({ field }) => {
          const selectedOption = options.find((opt) => opt.value === field.value);
          return (
            <Select onValueChange={field.onChange} value={field.value || ''}>
              <SelectTrigger
                id={name}
                ref={ref}
                aria-invalid={!!error}
                aria-describedby={error ? `${name}-error` : description ? `${name}-description` : undefined}
                className={cn(error && 'border-destructive focus:ring-destructive')}
              >
                <SelectValue placeholder={placeholder || 'Sélectionnez...'}>
                  {selectedOption?.label || placeholder || 'Sélectionnez...'}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                {options.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                    {option.description && (
                      <span className="text-muted-foreground ml-2 text-xs">
                        {option.description}
                      </span>
                    )}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          );
        }}
      />
      {description && !error && (
        <p id={`${name}-description`} className="text-xs text-muted-foreground">
          {description}
        </p>
      )}
      {error && (
        <p id={`${name}-error`} className="text-xs text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}

export const SelectField = forwardRef(SelectFieldInner) as <T extends FieldValues>(
  props: SelectFieldProps<T> & { ref?: React.ForwardedRef<HTMLButtonElement> }
) => React.ReactElement;
