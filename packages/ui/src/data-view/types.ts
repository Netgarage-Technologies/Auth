import { ReactNode } from "react";

export type DataViewType =
  | "table"
  | "kanban"
  | "chart"
  | "timeline"
  | "grid"
  | "tile";

export interface DataTableColumn<T = any> {
  id: string;
  header: string;
  accessorKey?: keyof T | string;
  accessorFn?: (row: T) => any;
  cell?: (row: T, index?: number) => ReactNode;
  sortable?: boolean;
  filterable?: boolean;
  filterType?: "text" | "select" | "date" | "number";
  filterOptions?: { label: string; value: string }[];
  width?: number | string;
  minWidth?: number;
  maxWidth?: number;
  align?: "left" | "center" | "right";
  isNumeric?: boolean;
  isDate?: boolean;
  isCategory?: boolean;
  priority?: "critical" | "high" | "medium" | "low";
  hideable?: boolean;
  defaultHidden?: boolean;
}

export interface BulkAction<T = any> {
  id: string;
  label: string;
  icon?: ReactNode;
  variant?: "default" | "primary" | "destructive" | "outline";
  onClick: (selectedRows: T[]) => void | Promise<void>;
  disabled?: (selectedRows: T[]) => boolean;
}

export interface ChartAggregationConfig {
  xAxisField: string; // Category field (e.g., status, stage, type, priority)
  metricField?: string; // Numeric field to sum/average (e.g., amount, duration, count)
  aggregationType: "count" | "sum" | "avg" | "min" | "max";
  chartStyle: "bar" | "donut" | "line" | "metric_summary";
}

export interface DataViewConfig {
  id: string;
  name: string;
  viewType: DataViewType;
  isDefault?: boolean;
  isShared?: boolean;
  // View specific customizations
  groupByField?: string; // For Kanban, Timeline, Chart
  dateField?: string; // For Timeline
  visibleColumns?: string[]; // Column IDs
  pinnedColumns?: string[]; // Column IDs
  density?: "compact" | "normal" | "comfortable";
  sortBy?: string;
  sortDirection?: "asc" | "desc";
  chartConfig?: ChartAggregationConfig;
  cardFields?: string[]; // For Grid / Tile / Kanban cards
  cardTitleField?: string;
  cardSubtitleField?: string;
  filterValues?: Record<string, any>;
  search?: string;
}

export interface DataViewProps<T extends Record<string, any> = any> {
  columns: DataTableColumn<T>[];
  data: T[];
  loading?: boolean;
  storageKey: string;
  tenantId?: string | null;
  teamspaceId?: string | null;

  // Filter & Search synchronization with active tab view
  filterValues?: Record<string, any>;
  onFilterChange?: (filters: Record<string, any>) => void;
  search?: string;
  onSearchChange?: (search: string) => void;
  onActiveViewChange?: (view: DataViewConfig) => void;
  
  // Embedded KPI Grid
  kpiGrid?: ReactNode;
  onConfigureKpis?: () => void;
  kpiCustomizeAction?: ReactNode;

  // Views Configuration
  defaultViewType?: DataViewType;
  availableViews?: DataViewType[];
  initialViews?: DataViewConfig[];
  allowCustomViews?: boolean;
  
  // Handlers
  onRowClick?: (row: T) => void;
  onItemClick?: (row: T) => void;
  onItemMove?: (itemId: string, newGroup: string, item: T) => void | Promise<void>;
  onCellEdit?: (row: T, columnId: string, newValue: any) => Promise<void> | void;
  
  // Toolbar and Actions
  bulkActions?: BulkAction<T>[];
  filters?: ReactNode;
  toolbarActions?: ReactNode;
  searchPlaceholder?: string;
  emptyState?: ReactNode;
  actions?: ReactNode;
  
  // Field mappings for non-table views
  groupByOptions?: {
    label: string;
    field: string;
    colors?: Record<string, string>;
    options?: (string | { key: string; label?: string; color?: string })[];
  }[];
  dateFieldOptions?: { label: string; field: string }[];
  numericFieldOptions?: { label: string; field: string }[];
  titleField?: string;
  subtitleField?: string;
  
  // Layout
  className?: string;
}

// Alias for backward compatibility
export type DataTableProps<T extends Record<string, any> = any> = DataViewProps<T>;
