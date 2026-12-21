import { fetchWithAuth } from "../transport";

export interface FulfillmentLine {
  id: string; item_name: string; kind: "stocked" | "service" | "free_text";
  bin_location?: string | null; item_id: string | null; sku: string | null; unit: string;
  quantity: string; shipped_quantity: string; remaining_quantity: string;
  reserved_quantity: string; reserved_here: string; picked_here: string;
  backorder_quantity: string; available_here: string;
}
export interface FulfillmentOrder {
  id: string; order_number: string; customer_name: string; delivery_date: string | null;
  status: "confirmed" | "cancelled"; version: number; shipping_address: Record<string, unknown>;
  can_fulfill: boolean; lines: FulfillmentLine[];
  allocations: { id: string; line_id: string; remaining_quantity: string; picked_quantity: string }[];
  shipments: { id: string; shipment_number: string; created_at: string }[];
}
export interface FulfillmentEntry { line_id: string; allocation_id?: string | null; quantity: string }
export interface FulfillmentAction {
  request_key: string; version: number; warehouse_id: string; lines: FulfillmentEntry[];
}
export interface SalesShipment {
  id: string; order_id: string; shipment_number: string; customer_name: string;
  shipping_address: Record<string, unknown>; order_number: string; warehouse_name: string; created_at: string;
  lines: { id: string; line_id: string; item_name: string; unit: string; quantity: string }[];
}
async function call<T>(path: string, tenant?: string, method = "GET", body?: unknown): Promise<T> {
  const response = await fetchWithAuth("/api/v1/crm/fulfillment" + path, {
    method, ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  }, tenant);
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || "Unable to complete fulfillment.");
  return result;
}
export const fulfillment = {
  warehouses: (tenant?: string) => call<{ items: { id: string; name: string; code: string }[] }>("/warehouses", tenant),
  queue: (warehouse: string, tenant?: string, offset = 0) => call<{ has_more: boolean; items: {
    id: string; order_number: string; customer_name: string; delivery_date: string | null;
    queue_status: string; lines: FulfillmentLine[];
  }[] }>("?warehouse_id=" + warehouse + "&offset=" + offset, tenant),
  get: (id: string, warehouse: string, tenant?: string) => call<FulfillmentOrder>("/" + id + "?warehouse_id=" + warehouse, tenant),
  act: (id: string, action: "allocate" | "pick" | "release" | "dispatch", body: FulfillmentAction, tenant?: string) =>
    call<{ order_id: string; version: number; shipment_id: string | null }>("/" + id + "/" + action, tenant, "POST", body),
  shipment: (order: string, id: string, tenant?: string) => call<SalesShipment>("/" + order + "/shipments/" + id, tenant),
};
