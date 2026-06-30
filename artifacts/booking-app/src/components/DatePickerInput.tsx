import { useState } from "react";
import { format, parseISO } from "date-fns";
import { CalendarIcon } from "lucide-react";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";

interface DatePickerInputProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  minDate?: string;
  className?: string;
  disabled?: boolean;
  /** inline: no border/button chrome — renders as bare text, suitable for search bar slots */
  variant?: "default" | "inline";
}

export default function DatePickerInput({
  value,
  onChange,
  placeholder = "Select date",
  minDate,
  className,
  disabled = false,
  variant = "default",
}: DatePickerInputProps) {
  const [open, setOpen] = useState(false);

  const selected = value ? parseISO(value) : undefined;
  const minDateObj = minDate ? parseISO(minDate) : new Date();

  const handleSelect = (date: Date | undefined) => {
    if (date) {
      onChange(format(date, "yyyy-MM-dd"));
      setOpen(false);
    }
  };

  const label = selected ? format(selected, "dd MMM yyyy") : placeholder;

  return (
    <Popover open={open} onOpenChange={disabled ? undefined : setOpen}>
      <PopoverTrigger asChild>
        {variant === "inline" ? (
          <button
            type="button"
            disabled={disabled}
            onClick={() => !disabled && setOpen(true)}
            className={cn(
              "w-full text-sm bg-transparent outline-none text-start mt-0.5",
              !value && "text-muted-foreground/60",
              className,
            )}
            style={{ color: value ? "var(--ink)" : undefined }}
          >
            {label}
          </button>
        ) : (
          <button
            type="button"
            disabled={disabled}
            onClick={() => !disabled && setOpen(true)}
            className={cn(
              "flex h-10 w-full items-center gap-2 rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background",
              "text-start focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
              "disabled:cursor-not-allowed disabled:opacity-50",
              !value && "text-muted-foreground",
              className,
            )}
          >
            <CalendarIcon className="h-4 w-4 shrink-0 opacity-50" />
            {label}
          </button>
        )}
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0" align="start">
        <Calendar
          mode="single"
          selected={selected}
          onSelect={handleSelect}
          disabled={(date) => date < minDateObj}
          defaultMonth={selected ?? minDateObj}
          initialFocus
        />
      </PopoverContent>
    </Popover>
  );
}
