"use client";

import { format } from "date-fns";
import { CalendarIcon } from "lucide-react";
import { useId, useState } from "react";
import type { DateRange } from "react-day-picker";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

type Props = {
  value?: DateRange | undefined;
  onChange?: (value: DateRange | undefined) => void;
  placeholder?: string;
};

export default function Component({ value, onChange, placeholder }: Props) {
  const id = useId();
  const [date, setDate] = useState<DateRange | undefined>(value);

  const handleSelect = (next: DateRange | undefined) => {
    setDate(next);
    onChange?.(next);
  };

  return (
    <div>
      <div className="*:not-first:mt-2">
        <Popover>
          <PopoverTrigger
            render={
              <Button
                className="group w-full h-9 justify-between border-input bg-background px-3 text-sm font-normal outline-none outline-offset-0 hover:bg-background focus-visible:outline-[3px]"
                id={id}
                variant="outline"
              >
                <span
                  className={cn("truncate", !date && "text-muted-foreground")}
                >
                  {date?.from ? (
                    date.to ? (
                      <>
                        {format(date.from, "LLL dd, y")} -{" "}
                        {format(date.to, "LLL dd, y")}
                      </>
                    ) : (
                      format(date.from, "LLL dd, y")
                    )
                  ) : (
                    placeholder || "Sélectionner une période"
                  )}
                </span>
                <CalendarIcon
                  aria-hidden="true"
                  className="shrink-0 text-muted-foreground/80 transition-colors group-hover:text-foreground"
                  size={16}
                />
              </Button>
            }
          />
          <PopoverContent align="start" className="w-auto p-2">
            <Calendar mode="range" onSelect={handleSelect} selected={date} />
          </PopoverContent>
        </Popover>
      </div>
    </div>
  );
}
