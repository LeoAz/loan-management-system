import { memo } from 'react';
import { Input } from '@/components/ui/input';
import { 
  Select, 
  SelectTrigger, 
  SelectValue, 
  SelectContent, 
  SelectItem 
} from '@/components/ui/select';
import DateRangePicker from '@/components/comp-512';
import type { DateRange } from 'react-day-picker';
import type { Country } from '@/features/loans/types';
import type { SortField, SortDirection } from '../types/filters';

interface LoansListFiltersProps {
  query: string;
  countryId: string;
  dateRange: DateRange | undefined;
  sort: SortField;
  direction: SortDirection;
  countries: Country[];
  onQueryChange: (query: string) => void;
  onCountryChange: (countryId: string) => void;
  onDateRangeChange: (dateRange: DateRange | undefined) => void;
  onSortChange: (sort: SortField, direction: SortDirection) => void;
}

const SORT_OPTIONS = [
  { value: 'created_at:desc', label: 'Plus récents' },
  { value: 'created_at:asc', label: 'Plus anciens' },
  { value: 'amount_requested:desc', label: 'Montant élevé' },
  { value: 'amount_requested:asc', label: 'Montant faible' },
] as const;

export const LoansListFilters = memo<LoansListFiltersProps>(({
  query,
  countryId,
  dateRange,
  sort,
  direction,
  countries,
  onQueryChange,
  onCountryChange,
  onDateRangeChange,
  onSortChange,
}) => {
  const handleSortChange = (value: string) => {
    const [s, d] = value.split(':');
    onSortChange(s as SortField, d as SortDirection);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex-1">
          <div className="relative w-full max-w-lg">
            <Input 
              placeholder="Rechercher par N° dossier ou nom du demandeur..." 
              value={query} 
              onChange={(e) => onQueryChange(e.target.value)} 
              className="pl-9 h-9 text-sm bg-white border-gray-200 focus:border-gray-300 focus:ring-2 focus:ring-gray-100 transition-all"
            />
            <div className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="11" cy="11" r="8"/>
                <path d="m21 21-4.3-4.3"/>
              </svg>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Select value={countryId} onValueChange={onCountryChange}>
            <SelectTrigger className="w-[160px] h-9 text-sm bg-white border-gray-200 hover:border-gray-300 focus:ring-2 focus:ring-gray-100 transition-all">
              <SelectValue placeholder="Tous les pays">
                {countryId === 'all' ? 'Tous les pays' : countries.find(c => c.id === countryId)?.name}
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Tous les pays</SelectItem>
              {countries.map((c) => (
                <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>

          <div className="h-9">
            <DateRangePicker 
              value={dateRange} 
              onChange={onDateRangeChange} 
              placeholder="Période de création" 
            />
          </div>

          <Select value={`${sort}:${direction}`} onValueChange={handleSortChange}>
            <SelectTrigger className="w-[160px] h-9 text-sm bg-white border-gray-200 hover:border-gray-300 focus:ring-2 focus:ring-gray-100 transition-all">
              <SelectValue placeholder="Trier par">
                {SORT_OPTIONS.find(opt => opt.value === `${sort}:${direction}`)?.label || 'Trier par'}
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              {SORT_OPTIONS.map((opt) => (
                <SelectItem key={opt.value} value={opt.value}>
                  {opt.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
    </div>
  );
});

LoansListFilters.displayName = 'LoansListFilters';
