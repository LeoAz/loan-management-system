import { memo } from 'react';

export const LoansListLoading = memo(() => (
  <div className="flex flex-col gap-4">
    {[1, 2, 3].map((i) => (
      <div 
        key={i} 
        className="h-48 w-full bg-gray-100 animate-pulse" 
      />
    ))}
  </div>
));

LoansListLoading.displayName = 'LoansListLoading';
