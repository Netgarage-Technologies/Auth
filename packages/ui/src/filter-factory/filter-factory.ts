import { FilterDefinition, FilterOption, FilterPreset, FilterValues } from "./types";
import { DataTableColumn } from "../data-view/types";

class FilterRegistry {
  private definitions: Map<string, FilterDefinition[]> = new Map();
  private presets: Map<string, FilterPreset[]> = new Map();

  constructor() {
    this.registerBuiltinFilters();
  }

  /**
   * Register custom filter definitions for a page or storage key
   */
  public register(key: string, filters: FilterDefinition[], presets?: FilterPreset[]): void {
    this.definitions.set(key, filters);
    if (presets) {
      this.presets.set(key, presets);
    }
  }

  /**
   * Get filter definitions for a specific page key
   */
  public getFiltersForPage(key: string): FilterDefinition[] {
    return this.definitions.get(key) || [];
  }

  /**
   * Get filter presets for a specific page key
   */
  public getPresetsForPage(key: string): FilterPreset[] {
    return this.presets.get(key) || [];
  }

  /**
   * Check if filters exist for a page key
   */
  public hasFiltersForPage(key: string): boolean {
    return this.definitions.has(key) && (this.definitions.get(key)?.length ?? 0) > 0;
  }

  /**
   * Derive filters dynamically from DataTableColumn definitions
   */
  public fromColumns<T extends Record<string, any>>(columns: DataTableColumn<T>[]): FilterDefinition<T>[] {
    const derived: FilterDefinition<T>[] = [];

    columns.forEach((col) => {
      const fieldId = (col.accessorKey as string) || col.id;
      if (!fieldId || col.id === "actions" || col.id === "selection") return;

      const headerName = typeof col.header === "string" ? col.header : fieldId;
      const lower = fieldId.toLowerCase();

      if (lower.includes("status") || lower.includes("stage") || lower.includes("type") || lower.includes("priority")) {
        derived.push({
          id: fieldId,
          label: headerName,
          type: "multi-select",
          section: "Classification",
        });
      } else if (lower.includes("date") || lower.includes("at") || lower.includes("time")) {
        derived.push({
          id: fieldId,
          label: headerName,
          type: "date-range",
          section: "Dates & Timeline",
        });
      } else if (lower.includes("amount") || lower.includes("price") || lower.includes("cost") || lower.includes("value") || lower.includes("total") || lower.includes("score")) {
        derived.push({
          id: fieldId,
          label: headerName,
          type: "number-range",
          section: "Financials & Metrics",
        });
      } else if (lower.includes("is_") || lower.includes("has_") || lower.includes("active")) {
        derived.push({
          id: fieldId,
          label: headerName,
          type: "boolean",
          section: "General",
        });
      }
    });

    return derived;
  }

  /**
   * Helper to evaluate whether an item satisfies a set of active filter values
   */
  public evaluateItem<T extends Record<string, any>>(
    item: T,
    filters: FilterDefinition<T>[],
    values: FilterValues
  ): boolean {
    for (const filter of filters) {
      const val = values[filter.id];
      if (val === undefined || val === null || val === "" || (Array.isArray(val) && val.length === 0)) {
        continue;
      }

      if (filter.matches) {
        if (!filter.matches(item, val)) return false;
        continue;
      }

      const itemVal = item[filter.id];

      if (filter.type === "multi-select" || filter.type === "pill-group") {
        const selected = Array.isArray(val) ? val : [val];
        if (selected.length > 0 && !selected.includes(itemVal)) {
          return false;
        }
      } else if (filter.type === "select") {
        if (val !== "all" && itemVal !== val) {
          return false;
        }
      } else if (filter.type === "boolean") {
        if (Boolean(itemVal) !== Boolean(val)) {
          return false;
        }
      } else if (filter.type === "number-range") {
        const range = val as { min?: number; max?: number };
        const num = Number(itemVal);
        if (isNaN(num)) return false;
        if (range.min !== undefined && num < range.min) return false;
        if (range.max !== undefined && num > range.max) return false;
      } else if (filter.type === "date-range" || filter.type === "date-preset") {
        const range = val as { from?: string; to?: string };
        if (!itemVal) return false;
        const itemDate = new Date(itemVal).getTime();
        if (range.from) {
          const fromDate = new Date(range.from).getTime();
          if (itemDate < fromDate) return false;
        }
        if (range.to) {
          const toDate = new Date(range.to).getTime();
          if (itemDate > toDate) return false;
        }
      }
    }

    return true;
  }

  /**
   * Register standard platform & CRM page filter definitions
   */
  private registerBuiltinFilters(): void {
    // 1. CRM Activities
    this.register(
      "crm_activities",
      [
        {
          id: "activity_type",
          label: "Activity Type",
          type: "pill-group",
          section: "Classification",
          options: [
            { value: "call", label: "Phone Call", badgeColor: "blue" },
            { value: "meeting", label: "Meeting", badgeColor: "emerald" },
            { value: "email", label: "Email", badgeColor: "amber" },
          ],
        },
        {
          id: "outcome",
          label: "Outcome",
          type: "multi-select",
          section: "Classification",
          options: [
            { value: "connected", label: "Connected" },
            { value: "left_voicemail", label: "Left Voicemail" },
            { value: "no_answer", label: "No Answer" },
            { value: "rescheduled", label: "Rescheduled" },
            { value: "completed", label: "Completed" },
          ],
        },
        {
          id: "entity_type",
          label: "Associated Entity",
          type: "multi-select",
          section: "Association",
          options: [
            { value: "lead", label: "Lead" },
            { value: "contact", label: "Contact" },
            { value: "organization", label: "Organization" },
            { value: "opportunity", label: "Opportunity" },
          ],
        },
        {
          id: "occurred_at",
          label: "Activity Date",
          type: "date-range",
          section: "Timeline",
        },
        {
          id: "duration_minutes",
          label: "Duration (minutes)",
          type: "number-range",
          section: "Details",
          min: 0,
          max: 240,
          step: 5,
          unit: "min",
        },
      ],
      [
        {
          id: "calls_today",
          name: "Today's Calls",
          values: { activity_type: ["call"], occurred_at: { preset: "today" } },
        },
        {
          id: "connected_meetings",
          name: "Connected Meetings",
          values: { activity_type: ["meeting"], outcome: ["connected", "completed"] },
        },
      ]
    );

    // 2. CRM Tasks
    this.register(
      "crm_tasks",
      [
        {
          id: "status",
          label: "Task Status",
          type: "pill-group",
          section: "Status",
          options: [
            { value: "pending", label: "Pending", badgeColor: "amber" },
            { value: "in_progress", label: "In Progress", badgeColor: "blue" },
            { value: "completed", label: "Completed", badgeColor: "emerald" },
          ],
        },
        {
          id: "priority",
          label: "Priority Level",
          type: "multi-select",
          section: "Classification",
          options: [
            { value: "urgent", label: "Urgent", badgeColor: "red" },
            { value: "high", label: "High", badgeColor: "amber" },
            { value: "medium", label: "Medium", badgeColor: "blue" },
            { value: "low", label: "Low", badgeColor: "gray" },
          ],
        },
        {
          id: "entity_type",
          label: "Linked Entity",
          type: "multi-select",
          section: "Association",
          options: [
            { value: "lead", label: "Lead" },
            { value: "contact", label: "Contact" },
            { value: "organization", label: "Organization" },
            { value: "opportunity", label: "Opportunity" },
          ],
        },
        {
          id: "due_date",
          label: "Due Date Range",
          type: "date-range",
          section: "Timeline",
        },
      ],
      [
        {
          id: "urgent_open",
          name: "Urgent & High Open",
          values: { priority: ["urgent", "high"], status: ["pending", "in_progress"] },
        },
        {
          id: "due_this_week",
          name: "Due This Week",
          values: { due_date: { preset: "this_week" } },
        },
      ]
    );

    // 3. CRM Leads
    this.register(
      "crm_leads",
      [
        {
          id: "status",
          label: "Lead Status",
          type: "pill-group",
          section: "Pipeline",
          options: [
            { value: "new", label: "New" },
            { value: "contacted", label: "Contacted" },
            { value: "qualified", label: "Qualified" },
            { value: "unqualified", label: "Unqualified" },
            { value: "converted", label: "Converted" },
          ],
        },
        {
          id: "source",
          label: "Lead Source",
          type: "multi-select",
          section: "Acquisition",
          options: [
            { value: "website", label: "Website" },
            { value: "referral", label: "Referral" },
            { value: "outbound", label: "Outbound" },
            { value: "event", label: "Event / Conference" },
            { value: "organic", label: "Organic Search" },
            { value: "paid_ad", label: "Paid Campaign" },
          ],
        },
        {
          id: "score",
          label: "Lead Score",
          type: "number-range",
          section: "Qualification",
          min: 0,
          max: 100,
          step: 5,
          unit: "pts",
        },
        {
          id: "created_at",
          label: "Created Date",
          type: "date-range",
          section: "Timeline",
        },
      ],
      [
        {
          id: "hot_leads",
          name: "Hot Qualified Leads",
          values: { status: ["new", "qualified"], score: { min: 70 } },
        },
      ]
    );

    // 4. CRM Opportunities
    this.register(
      "crm_opportunities",
      [
        {
          id: "status",
          label: "Deal Status",
          type: "pill-group",
          section: "Status",
          options: [
            { value: "open", label: "Open", badgeColor: "blue" },
            { value: "won", label: "Won", badgeColor: "emerald" },
            { value: "lost", label: "Lost", badgeColor: "red" },
          ],
        },
        {
          id: "stage_id",
          label: "Pipeline Stage",
          type: "multi-select",
          section: "Pipeline",
          options: [
            { value: "discovery", label: "Discovery" },
            { value: "proposal", label: "Proposal / Quote" },
            { value: "negotiation", label: "Negotiation" },
            { value: "closing", label: "Closing" },
          ],
        },
        {
          id: "value",
          label: "Deal Value ($)",
          type: "number-range",
          section: "Financials",
          min: 0,
          max: 500000,
          step: 1000,
          unit: "$",
        },
        {
          id: "probability",
          label: "Win Probability (%)",
          type: "number-range",
          section: "Forecast",
          min: 0,
          max: 100,
          step: 10,
          unit: "%",
        },
        {
          id: "expected_close_date",
          label: "Expected Close Date",
          type: "date-range",
          section: "Forecast",
        },
      ],
      [
        {
          id: "high_value_deals",
          name: "High Value (> $10k)",
          values: { status: ["open"], value: { min: 10000 } },
        },
        {
          id: "closing_soon",
          name: "Closing This Month",
          values: { status: ["open"], expected_close_date: { preset: "this_month" } },
        },
      ]
    );

    // 5. CRM Organizations
    this.register(
      "crm_organizations",
      [
        {
          id: "tier",
          label: "Account Tier",
          type: "pill-group",
          section: "Classification",
          options: [
            { value: "enterprise", label: "Enterprise" },
            { value: "mid_market", label: "Mid-Market" },
            { value: "smb", label: "SMB" },
            { value: "startup", label: "Startup" },
          ],
        },
        {
          id: "industry",
          label: "Industry",
          type: "multi-select",
          section: "Classification",
          options: [
            { value: "technology", label: "Technology & Software" },
            { value: "automotive", label: "Automotive" },
            { value: "finance", label: "Finance & Banking" },
            { value: "healthcare", label: "Healthcare & Med" },
            { value: "retail", label: "Retail & E-commerce" },
            { value: "manufacturing", label: "Manufacturing" },
          ],
        },
        {
          id: "status",
          label: "Account Status",
          type: "multi-select",
          section: "Status",
          options: [
            { value: "active", label: "Active" },
            { value: "prospect", label: "Prospect" },
            { value: "inactive", label: "Inactive" },
            { value: "churned", label: "Churned" },
          ],
        },
        {
          id: "annual_revenue",
          label: "Annual Revenue ($)",
          type: "number-range",
          section: "Financials",
          min: 0,
          max: 10000000,
          step: 50000,
          unit: "$",
        },
      ]
    );

    // 6. CRM Contacts
    this.register(
      "crm_contacts",
      [
        {
          id: "department",
          label: "Department",
          type: "multi-select",
          section: "Organization",
          options: [
            { value: "executive", label: "Executive / C-Level" },
            { value: "engineering", label: "Engineering" },
            { value: "sales", label: "Sales & Marketing" },
            { value: "finance", label: "Finance & Operations" },
            { value: "product", label: "Product & Design" },
          ],
        },
        {
          id: "is_primary",
          label: "Primary Contact",
          type: "boolean",
          section: "Classification",
        },
      ]
    );

    // 7. CRM Quotes
    this.register(
      "crm_quotes",
      [
        {
          id: "status",
          label: "Quote Status",
          type: "pill-group",
          section: "Status",
          options: [
            { value: "draft", label: "Draft", badgeColor: "gray" },
            { value: "sent", label: "Sent", badgeColor: "blue" },
            { value: "accepted", label: "Accepted", badgeColor: "emerald" },
            { value: "declined", label: "Declined", badgeColor: "red" },
            { value: "expired", label: "Expired", badgeColor: "amber" },
          ],
        },
        {
          id: "total_amount",
          label: "Quote Total ($)",
          type: "number-range",
          section: "Financials",
          min: 0,
          max: 250000,
          step: 500,
          unit: "$",
        },
        {
          id: "valid_until",
          label: "Expiration Date",
          type: "date-range",
          section: "Timeline",
        },
      ]
    );
  }
}

export const FilterFactory = new FilterRegistry();
