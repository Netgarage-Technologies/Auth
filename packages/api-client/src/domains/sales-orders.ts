import { fetchWithAuth } from "../transport";
import type { QuoteConversionPreview } from "./quote-conversion";

export interface SalesOrder {
  id: string; order_number: string; quote_id: string; source_revision: string;
  preparation_version: number; version: number; status: "draft" | "confirmed" | "cancelled";
  delivery_date: string | null; customer_reference: string; notes: string;
  billing_address: Record<string, unknown>; shipping_address: Record<string, unknown>;
  source_snapshot: QuoteConversionPreview; confirmation_snapshot: unknown;
  created_at: string; confirmed_at: string | null;
  actions?: ("update" | "confirm" | "cancel")[];
  fulfillment_status?: string; invoicing_status?: string;
  lines?: {
    id: string; source_line_id: string; quantity: string; shipped_quantity: string;
    reserved_quantity?: string; backorder_quantity?: string;
    cancelled_quantity: string; remaining_quantity: string; invoiced_quantity: string;
    snapshot: QuoteConversionPreview["source"]["lines"][number];
  }[];
  events?: { version: number; kind: string; actor_id: string; created_at: string; details: { reason?: string } }[];
}
async function call<T>(path: string, tenantId?: string, method = "GET", body?: unknown): Promise<T> {
  const response = await fetchWithAuth("/api/v1/crm/" + path, {
    method, ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  }, tenantId);
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || "Sales order request failed.");
  return result;
}
export const salesOrders = {
  list: (offset = 0, tenantId?: string, quoteId?: string) =>
    call<{ items: SalesOrder[] }>("sales-orders?limit=30&offset=" + offset + (quoteId ? "&quote_id=" + encodeURIComponent(quoteId) : ""), tenantId),
  get: (id: string, tenantId?: string) => call<SalesOrder>("sales-orders/" + id, tenantId),
  convert: (quoteId: string, source_revision: string, preparation_version: number, tenantId?: string) =>
    call<SalesOrder>("quotes/" + quoteId + "/sales-order", tenantId, "POST", { source_revision, preparation_version }),
  edit: (id: string, input: Pick<SalesOrder, "version" | "delivery_date" | "customer_reference" | "notes" | "billing_address" | "shipping_address">, tenantId?: string) =>
    call<SalesOrder>("sales-orders/" + id, tenantId, "PUT", input),
  confirm: (id: string, version: number, tenantId?: string) =>
    call<SalesOrder>("sales-orders/" + id + "/confirm", tenantId, "POST", { version }),
  cancel: (id: string, version: number, reason: string, lines: { line_id: string; quantity: string }[], tenantId?: string) =>
    call<SalesOrder>("sales-orders/" + id + "/cancel", tenantId, "POST", { version, reason, lines }),
};
