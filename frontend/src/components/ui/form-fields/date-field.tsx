import { Controller, type Control, type FieldPath, type FieldValues } from 'react-hook-form';
import { DatePicker } from '@/components/ui/datepicker';
import { cn } from '@/lib/utils';
import { format, parseISO, isValid } from 'date-fns';

type FormFieldBaseProps = {
  label: string;
  error?: string;
  description?: string;
  required?: boolean;
};

type DateFieldProps<T extends FieldValues> = FormFieldBaseProps & {
  control: Control<T>;
  name: FieldPath<T>;
  dateFormat?: string;
};

export function DateField<T extends FieldValues>({
  control,
  name,
  label,
  error,
  description,
  required,
  dateFormat = 'yyyy-MM-dd',
  className,
}: DateFieldProps<T>) {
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
          const parsedDate = field.value ? parseISO(field.value) : undefined;
          const selectedDate = parsedDate && isValid(parsedDate) ? parsedDate : undefined;

          return (
            <DatePicker
              date={selectedDate}
              setDate={(date) => {
                field.onChange(date ? format(date, dateFormat) : '');
              }}
            />
          );
        }}
      />
      {description && !error && (
        <p className="text-xs text-muted-foreground">{description}</p>
      )}
      {error && (
        <p id={`${name}-error`} className="text-xs text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
