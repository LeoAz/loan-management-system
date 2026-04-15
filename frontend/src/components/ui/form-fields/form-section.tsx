import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

type FormSectionProps = {
  title: string;
  icon?: ReactNode;
  description?: string;
  children: ReactNode;
  className?: string;
};

export function FormSection({ title, icon, description, children, className }: FormSectionProps) {
  return (
    <div className={cn('space-y-6', className)}>
      <div className="space-y-1 border-b pb-3">
        <h3 className="text-base font-semibold flex items-center gap-2 text-foreground">
          {icon}
          {title}
        </h3>
        {description && (
          <p className="text-sm text-muted-foreground">{description}</p>
        )}
      </div>
      <div className="space-y-4">{children}</div>
    </div>
  );
}

type FormRowProps = {
  children: ReactNode;
  className?: string;
  columns?: 1 | 2 | 3 | 4;
};

export function FormRow({ children, className, columns = 2 }: FormRowProps) {
  return (
    <div
      className={cn(
        'grid gap-4',
        columns === 1 && 'grid-cols-1',
        columns === 2 && 'grid-cols-1 md:grid-cols-2',
        columns === 3 && 'grid-cols-1 md:grid-cols-3',
        columns === 4 && 'grid-cols-1 md:grid-cols-2 lg:grid-cols-4',
        className
      )}
    >
      {children}
    </div>
  );
}
