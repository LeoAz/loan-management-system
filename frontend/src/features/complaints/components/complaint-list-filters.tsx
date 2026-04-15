import { memo } from 'react';
import { 
  Select, 
  SelectTrigger, 
  SelectValue, 
  SelectContent, 
  SelectItem 
} from '@/components/ui/select';
import DateRangePicker from '@/components/comp-512';
import type { DateRange } from 'react-day-picker';

interface ComplaintListFiltersProps {
  countryId: string;
  dateRange: DateRange | undefined;
  countries: { id: string; name: string; code: string }[];
  onCountryChange: (countryId: string) => void;
  onDateRangeChange: (dateRange: DateRange | undefined) => void;
}

export const ComplaintListFilters = memo<ComplaintListFiltersProps>(({
  countryId,
  dateRange,
  countries,
  onCountryChange,
  onDateRangeChange,
}) => {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Select value={countryId} onValueChange={onCountryChange}>
        <SelectTrigger className="w-[180px] h-9 text-sm bg-white border-gray-200 hover:border-gray-300 focus:ring-2 focus:ring-gray-100 transition-all">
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
          placeholder="Période de demande" 
        />
      </div>
    </div>
  );
});

ComplaintListFilters.displayName = 'ComplaintListFilters';
