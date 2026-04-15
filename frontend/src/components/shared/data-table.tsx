import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  TableFooter,
} from "@/components/ui/table";
import { Checkbox } from "@/components/ui/checkbox";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import type { ReactNode } from "react";
import { useState, useMemo } from "react";
import { SearchIcon, ArrowUpDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Frame } from "@/components/ui/frame";
import { cn } from "@/lib/utils";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Empty,
  EmptyDescription,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";

export interface ColumnDef<T> {
  header: string;
  accessorKey?: keyof T | string;
  id?: string;
  cell?: (item: T) => ReactNode;
  sortable?: boolean;
}

interface DataTableProps<T> {
  columns: ColumnDef<T>[];
  data: T[];
  isLoading?: boolean;
  searchPlaceholder?: string;
  enableSelection?: boolean;
  onSelectionChange?: (selectedItems: T[]) => void;
  footer?: ReactNode;
  onSearch?: (query: string) => void;
  actions?: ReactNode;
  hideSearch?: boolean;
  pagination?: {
    currentPage: number;
    totalPages: number;
    totalCount: number;
    onPageChange: (page: number) => void;
  };
}

export function DataTable<T extends { id: string | number }>({
  columns,
  data,
  isLoading = false,
  searchPlaceholder = "Rechercher...",
  enableSelection = false,
  onSelectionChange,
  footer,
  onSearch,
  actions,
  hideSearch = false,
  pagination,
}: DataTableProps<T>) {
  const [searchQuery, setSearchQuery] = useState("");

  const handleSearchChange = (value: string) => {
    setSearchQuery(value);
    onSearch?.(value);
  };
  const [sortConfig, setSortConfig] = useState<{ key: string; direction: 'asc' | 'desc' | null }>({
    key: '',
    direction: null,
  });
  const [selectedIds, setSelectedIds] = useState<Set<string | number>>(new Set());

  // Filtrage
  const filteredData = useMemo(() => {
    if (!Array.isArray(data)) return [];
    return data.filter((item) => {
      return Object.values(item).some((val) =>
        String(val).toLowerCase().includes(searchQuery.toLowerCase())
      );
    });
  }, [data, searchQuery]);

  // Tri
  const sortedData = useMemo(() => {
    if (!sortConfig.key || !sortConfig.direction) return filteredData;

    return [...filteredData].sort((a, b) => {
      const aValue = a[sortConfig.key as keyof T];
      const bValue = b[sortConfig.key as keyof T];
      
      if (aValue === bValue) return 0;
      if (aValue === null || aValue === undefined) return 1;
      if (bValue === null || bValue === undefined) return -1;

      let comparison = 0;
      if (typeof aValue === 'string' && typeof bValue === 'string') {
        comparison = aValue.localeCompare(bValue);
      } else if (aValue < bValue) {
        comparison = -1;
      } else if (aValue > bValue) {
        comparison = 1;
      }
      
      return sortConfig.direction === 'asc' ? comparison : -comparison;
    });
  }, [filteredData, sortConfig]);

  const handleSort = (key: string) => {
    setSortConfig((prev) => ({
      key,
      direction: prev.key === key && prev.direction === 'asc' ? 'desc' : 'asc',
    }));
  };

  const handleSelectAll = (checked: boolean) => {
    const newSelected = checked ? new Set(sortedData.map((item) => item.id)) : new Set<string | number>();
    setSelectedIds(newSelected);
    onSelectionChange?.(checked ? sortedData : []);
  };

  const handleSelectRow = (id: string | number, checked: boolean) => {
    const newSelected = new Set(selectedIds);
    if (checked) {
      newSelected.add(id);
    } else {
      newSelected.delete(id);
    }
    setSelectedIds(newSelected);
    onSelectionChange?.(data.filter((item) => newSelected.has(item.id)));
  };

  return (
    <div className="space-y-4">
      {(!hideSearch || actions) && (
        <div className="flex items-center justify-between gap-2">
          {!hideSearch ? (
            <InputGroup className="max-w-[480px]">
              <InputGroupAddon>
                <SearchIcon className="size-4 text-muted-foreground" />
              </InputGroupAddon>
              <InputGroupInput
                placeholder={searchPlaceholder}
                value={searchQuery}
                onChange={(e) => handleSearchChange(e.target.value)}
                className="rounded-xl h-11 border-muted/50 bg-background"
                type="search"
              />
            </InputGroup>
          ) : <div />}

          {actions && (
            <div className="flex items-center gap-2">
              {actions}
            </div>
          )}
        </div>
      )}

      <Frame>
        <Table className="border-collapse">
          <TableHeader className="bg-muted/10 border-b">
            <TableRow className="hover:bg-transparent">
              {enableSelection && (
                <TableHead className="w-12 h-10 align-middle">
                  <Checkbox
                    checked={sortedData.length > 0 && selectedIds.size === sortedData.length}
                    onCheckedChange={(checked) => handleSelectAll(!!checked)}
                  />
                </TableHead>
              )}
              {columns.map((column, index) => {
                const isSortable = column.sortable !== false && column.accessorKey !== 'actions' && column.accessorKey !== '';
                return (
                  <TableHead key={index} className="h-10 align-middle">
                    {isSortable ? (
                      <Button 
                        variant="ghost" 
                        size="sm" 
                        className="-ml-3 h-8 data-[state=open]:bg-accent font-bold uppercase text-[11px] tracking-wider text-muted-foreground hover:text-foreground transition-colors"
                        onClick={() => handleSort(column.accessorKey as string)}
                      >
                        {column.header}
                        <ArrowUpDown className={cn(
                          "ml-1.5 h-3 w-3 transition-opacity",
                          sortConfig.key === column.accessorKey ? "opacity-100" : "opacity-40"
                        )} />
                      </Button>
                    ) : (
                      <span className="font-bold uppercase text-[11px] tracking-wider text-muted-foreground">{column.header}</span>
                    )}
                  </TableHead>
                );
              })}
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              Array.from({ length: 5 }).map((_, rowIndex) => (
                <TableRow key={`skeleton-row-${rowIndex}`}>
                  {enableSelection && (
                    <TableCell>
                      <Skeleton className="h-4 w-4" />
                    </TableCell>
                  )}
                  {columns.map((_, colIndex) => (
                    <TableCell key={`skeleton-col-${colIndex}`}>
                      <Skeleton className="h-4 w-full" />
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : sortedData.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={columns.length + (enableSelection ? 1 : 0)}
                  className="h-72 text-center"
                >
                  <Empty>
                    <EmptyMedia variant="icon">
                      <SearchIcon className="size-8" />
                    </EmptyMedia>
                    <EmptyTitle>Aucun résultat trouvé</EmptyTitle>
                    <EmptyDescription>
                      Essayez d'ajuster vos filtres ou vos termes de recherche.
                    </EmptyDescription>
                  </Empty>
                </TableCell>
              </TableRow>
            ) : (
              sortedData.map((item, rowIndex) => (
                <TableRow 
                  key={item.id || rowIndex} 
                  data-state={selectedIds.has(item.id) ? "selected" : undefined}
                  className="group hover:bg-muted/30 transition-colors border-b last:border-0"
                >
                  {enableSelection && (
                    <TableCell className="w-12 align-middle">
                      <Checkbox
                        checked={selectedIds.has(item.id)}
                        onCheckedChange={(checked) => handleSelectRow(item.id, !!checked)}
                      />
                    </TableCell>
                  )}
                  {columns.map((column, colIndex) => (
                    <TableCell key={colIndex} className="py-3 align-middle">
                      {column.cell
                        ? column.cell(item)
                        : (item[column.accessorKey as keyof T] as ReactNode)}
                    </TableCell>
                  ))}
                </TableRow>
              ))
            )}
          </TableBody>
          {footer && (
            <TableFooter>
              {footer}
            </TableFooter>
          )}
        </Table>
      </Frame>

      {pagination && (
        <div className="flex items-center justify-between">
          <div className="text-sm text-muted-foreground font-medium">
            Affichage de <span className="text-foreground">{sortedData.length}</span> sur <span className="text-foreground">{pagination.totalCount}</span> résultats
          </div>
          <Pagination className="mx-0 w-auto">
            <PaginationContent>
              <PaginationItem>
                <PaginationPrevious
                  href="#"
                  onClick={(e) => {
                    e.preventDefault();
                    if (pagination.currentPage > 1) pagination.onPageChange(pagination.currentPage - 1);
                  }}
                  className={cn(
                    pagination.currentPage === 1 ? "pointer-events-none opacity-50" : "cursor-pointer"
                  )}
                />
              </PaginationItem>
              
              <PaginationItem>
                <span className="text-sm font-medium px-4">
                  Page {pagination.currentPage} sur {pagination.totalPages}
                </span>
              </PaginationItem>

              <PaginationItem>
                <PaginationNext
                  href="#"
                  onClick={(e) => {
                    e.preventDefault();
                    if (pagination.currentPage < pagination.totalPages) pagination.onPageChange(pagination.currentPage + 1);
                  }}
                  className={cn(
                    pagination.currentPage === pagination.totalPages ? "pointer-events-none opacity-50" : "cursor-pointer"
                  )}
                />
              </PaginationItem>
            </PaginationContent>
          </Pagination>
        </div>
      )}
    </div>
  );
}
