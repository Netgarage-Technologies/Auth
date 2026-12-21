import React, { ReactNode } from "react";

export type FilterFieldType =
  | "select"
  | "multi-select"
  | "pill-group"
  | "date-range"
  | "date-preset"
  | "number-range"
  | "boolean"
  | "text";

export interface FilterOption {
  value: string | number;
  label: string;
  icon?: ReactNode;
  badgeColor?: string;
  count?: number;
}

export interface DateRangeValue {
  from?: string; // ISO date string or YYYY-MM-DD
  to?: string;
  preset?: "today" | "yesterday" | "this_week" | "this_month" | "last_30_days" | "custom";
}

export interface NumberRangeValue {
  min?: number;
  max?: number;
}

export type FilterValue =
  | string
  | number
  | boolean
  | (string | number)[]
  | DateRangeValue
  | NumberRangeValue
  | null
  | undefined;

export type FilterValues = Record<string, FilterValue>;

export interface FilterDefinition<T = any> {
  id: string;
  label: string;
  type: FilterFieldType;
  section?: string; // Grouping category (e.g., "Classification", "Timing & Dates", "Ownership")
  placeholder?: string;
  description?: string;
  options?: FilterOption[];
  defaultValue?: FilterValue;
  min?: number;
  max?: number;
  step?: number;
  unit?: string; // e.g. "$", "mins", "pts"
  icon?: ReactNode;
  // Optional predicate function to filter items in-memory
  matches?: (item: T, value: FilterValue) => boolean;
}

export interface FilterPreset {
  id: string;
  name: string;
  description?: string;
  icon?: ReactNode;
  values: FilterValues;
}

export interface FilterOverlayProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  filters: FilterDefinition[];
  values: FilterValues;
  onChange: (values: FilterValues) => void;
  onApply?: (values: FilterValues) => void;
  onReset?: () => void;
  presets?: FilterPreset[];
  totalItemCount?: number;
  filteredItemCount?: number;
}
