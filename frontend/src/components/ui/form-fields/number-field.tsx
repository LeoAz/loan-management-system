import { forwardRef, type InputHTMLAttributes } from 'react';
import { Controller, type Control, type FieldPath, type FieldValues } from 'react-hook-form';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';

type FormFieldBaseProps = {
  label: string;
  error?: string;
  description?: string;
  required?: boolean;
};

type NumberFieldProps<T extends FieldValues> = FormFieldBaseProps &
  Omit<InputHTMLAttributes<HTMLInputElement>, 'name' | 'type' | 'onChange' | 'value'> & {
    control: Control<T>;
    name: FieldPath<T>;
  };

function NumberFieldInner<T extends FieldValues>(
  { control, name, label, error, description, required, className, placeholder, ...props }: NumberFieldProps<T>,
  ref: React.ForwardedRef<HTMLInputElement>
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
        render={({ field }) => (
          <Input
            {...props}
            id={name}
            ref={ref}
            type="number"
            placeholder={placeholder}
            value={field.value ?? ''}
            onChange={(e) => {
              const value = e.target.value === '' ? 0 : Number(e.target.value);
              field.onChange(value);
            }}
            aria-invalid={!!error}
            aria-describedby={error ? `${name}-error` : description ? `${name}-description` : undefined}
            className={cn(error && 'border-destructive focus-visible:ring-destructive')}
          />
        )}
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

export const NumberField = forwardRef(NumberFieldInner) as <T extends FieldValues>(
  props: NumberFieldProps<T> & { ref?: React.ForwardedRef<HTMLInputElement> }
) => React.ReactElement;
