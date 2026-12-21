import React from "react";
import { Table, Kanban, BarChart3, Calendar, Grid, LayoutGrid } from "lucide-react";
import { DataViewConfig, DataViewType, DataTableColumn } from "./types";
import { TableView } from "./views/table-view";
import { KanbanView } from "./views/kanban-view";
import { ChartView } from "./views/chart-view";
import { TimelineView } from "./views/timeline-view";
import { GridView } from "./views/grid-view";

export type ViewRenderer<T extends Record<string, any> = any> = React.ComponentType<{
  columns: DataTableColumn<T>[];
  data: T[];
  loading?: boolean;
  selectedIds: Set<string>;
  onToggleSelect: (id: string) => void;
  onToggleSelectAll: () => void;
  onRowClick?: (row: T) => void;
  onItemMove?: (itemId: string, newGroup: string, item: T) => void | Promise<void>;
  config: DataViewConfig;
  onConfigChange?: (newConfig: Partial<DataViewConfig>) => void;
  groupByOptions?: { label: string; field: string; colors?: Record<string, string> }[];
  dateFieldOptions?: { label: string; field: string }[];
  numericFieldOptions?: { label: string; field: string }[];
  titleField?: string;
  subtitleField?: string;
  emptyState?: React.ReactNode;
}>;

export interface ViewDefinition {
  type: DataViewType;
  label: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
  renderer: ViewRenderer<any>;
}

export class DataViewFactoryRegistry {
  private static registry = new Map<DataViewType, ViewDefinition>();

  public static register(def: ViewDefinition) {
    this.registry.set(def.type, def);
  }

  public static get(type: DataViewType): ViewDefinition | undefined {
    return this.registry.get(type);
  }

  public static getRegisteredTypes(): ViewDefinition[] {
    return Array.from(this.registry.values());
  }

  public static createDefaultViews<T extends Record<string, any>>(
    columns: DataTableColumn<T>[],
    storageKey: string,
    defaultType: DataViewType = "table"
  ): DataViewConfig[] {
    const visibleCols = columns.filter((c) => !c.defaultHidden).map((c) => c.id);

    return [
      {
        id: "default_all",
        name: "All",
        viewType: defaultType,
        isDefault: true,
        visibleColumns: visibleCols,
        density: "compact",
        groupByField: "status",
        cardFields: visibleCols.slice(0, 4),
        dateField: "created_at",
      },
    ];
  }
}

function GridViewRenderer(props: any) {
  return React.createElement(GridView, { ...props, isTileMode: false });
}

function TileViewRenderer(props: any) {
  return React.createElement(GridView, { ...props, isTileMode: true });
}

// Register standard built-in view engines
DataViewFactoryRegistry.register({
  type: "table",
  label: "Table",
  icon: Table,
  renderer: TableView as any,
});

DataViewFactoryRegistry.register({
  type: "kanban",
  label: "Kanban",
  icon: Kanban,
  renderer: KanbanView as any,
});

DataViewFactoryRegistry.register({
  type: "chart",
  label: "Chart",
  icon: BarChart3,
  renderer: ChartView as any,
});

DataViewFactoryRegistry.register({
  type: "timeline",
  label: "Timeline",
  icon: Calendar,
  renderer: TimelineView as any,
});

DataViewFactoryRegistry.register({
  type: "grid",
  label: "Grid",
  icon: Grid,
  renderer: GridViewRenderer as any,
});

DataViewFactoryRegistry.register({
  type: "tile",
  label: "Tile",
  icon: LayoutGrid,
  renderer: TileViewRenderer as any,
});

export const DataViewFactory = DataViewFactoryRegistry;
