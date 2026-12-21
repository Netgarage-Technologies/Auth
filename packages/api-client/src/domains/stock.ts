export interface StockTolerance {
  kind: "percentage" | "fixed";
  value: string;
  scope: "cumulative" | "delivery_budget";
}
export interface StockRules {
  allow_partial: boolean;
  tolerance: StockTolerance;
  negative_issue: boolean;
  negative_transfer: boolean;
  negative_adjustment: boolean;
  require_reason: boolean;
  adjustment_review: boolean;
  protect_reserved: boolean;
  deficit_reductions: boolean;
  precision: number;
  tolerance_rounding: "nearest" | "down" | "up";
  rounding: "reject" | "nearest" | "down" | "up";
}
export type StockOverrides = { [K in keyof StockRules]?: StockRules[K] | null };
export interface StockPolicy {
  defaults: StockRules;
  warehouses: Record<string, StockOverrides>;
  items: Record<string, StockOverrides>;
  precedence: "item_first" | "warehouse_first";
  conversions: { item_id: string; unit: string; factor: string }[];
  reserve_shortage: boolean;
  return_reopens: boolean;
  allow_corrections: boolean;
  allow_returns: boolean;
  review_self: boolean;
  reviewer_roles: string[];
  provisional_cost: "item_cost" | "zero";
  adjustment_prefix: string;
  transfer_prefix: string;
  operation_prefix: string;
  number_digits: number;
}
export interface EffectiveStockPolicy {
  revision: number;
  rules: StockRules;
  sources: Record<keyof StockRules, string>;
  base_unit: string;
}
export interface StockLineLimit {
  line_id: string;
  effective: EffectiveStockPolicy;
  allowed_quantity: number;
  remaining_allowance: number;
}
export interface StockConfig {
  history: { revision: number; definition: StockPolicy; created_at: string }[];
  draft: { version: number; revision: number; definition: StockPolicy };
  published: { revision: number; definition: StockPolicy };
  rights: string[];
}
export interface StockRequest {
  request_key: string;
  kind:
    | "issue"
    | "increase"
    | "adjustment"
    | "reserve"
    | "release"
    | "correction"
    | "supplier_return";
  item_id: string;
  warehouse_id: string;
  quantity: string;
  unit?: string;
  reason?: string;
  reference?: string;
  reservation_id?: string;
  receipt_line_id?: string;
}
export interface StockOperation {
  operation_number: string;
  id: string;
  request_key: string;
  kind: StockRequest["kind"];
  request: StockRequest;
  evidence: {
    policy: EffectiveStockPolicy;
    conversion: Record<string, unknown>;
    reservation_id?: string;
    previous_on_hand?: number;
    new_on_hand?: number;
    reserved_before?: number;
    reserved_after?: number;
    [key: string]: unknown;
  };
  actor_id: string;
  status: "posted" | "pending_review" | "rejected";
  reviewed_by: string | null;
  created_at: string;
}
export function createStockApi(
  fetcher: (
    url: string,
    options?: RequestInit,
    tenantId?: string,
  ) => Promise<Response>,
) {
  async function call<T>(
    path: string,
    method = "GET",
    body?: unknown,
    tenantId?: string,
  ): Promise<T> {
    const response = await fetcher(
      "/api/v1/inventory/stock" + path,
      { method, ...(body === undefined ? {} : { body: JSON.stringify(body) }) },
      tenantId,
    );
    const data = await response.json();
    if (!response.ok) throw new Error(data.error ?? "Stock request failed.");
    return data;
  }
  return {
    getStockConfig: (t?: string) =>
      call<StockConfig>("/config", "GET", undefined, t),
    saveStockConfig: (version: number, definition: StockPolicy, t?: string) =>
      call<StockConfig["draft"]>("/config", "PUT", { version, definition }, t),
    publishStockConfig: (version: number, t?: string) =>
      call<StockConfig["draft"]>("/config/publish", "POST", { version }, t),
    previewStockPolicy: (
      sample: {
        item_id: string;
        warehouse_id: string;
        ordered_quantity?: number;
        use_draft?: boolean;
        quantity?: string;
        unit?: string;
      },
      t?: string,
    ) =>
      call<{
        effective: EffectiveStockPolicy;
        allowed_quantity: number;
        allowance: number;
      }>("/preview", "POST", sample, t),
    postStockOperation: (request: StockRequest, t?: string) =>
      call<StockOperation>("/operations", "POST", request, t),
    getStockOperations: (t?: string) =>
      call<StockOperation[]>("/operations", "GET", undefined, t),
    reviewStockOperation: (id: string, approve: boolean, t?: string) =>
      call<StockOperation>(
        "/operations/" + id + "/review",
        "POST",
        { approve },
        t,
      ),
    registerDeliveryBudget: (
      b: {
        purchase_order_id: string;
        line_id: string;
        reference: string;
        base_quantity: string;
        allowance: string;
      },
      t?: string,
    ) => call<{ registered: boolean }>("/delivery-budgets", "POST", b, t),
  };
}
