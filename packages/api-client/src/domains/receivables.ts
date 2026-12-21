import { fetchWithAuth } from "../transport";
import type { SalesOrder } from "./sales-orders";
export interface InvoiceDocument {
  order_number: string; customer_id: string; customer_name: string; currency: string;
  seller_name: string; seller_address: string; billing_address: Record<string, unknown>;
  invoice_date: string; due_date: string; notes: string;
  subtotal: string; discount: string; tax: string; total: string;
  shipments: { id: string; shipment_number: string }[];
  lines: { line_id: string; item_name: string; quantity: string; unit_price: string;
    discount_percent: string; tax_percent: string; subtotal: string; discount: string; tax: string; total: string }[];
}
export interface Invoice {
  id: string; order_id: string; status: "draft" | "issued" | "discarded"; version: number;
  invoice_number: string | null; issued_at: string | null; created_at: string;
  document: InvoiceDocument; actions?: string[];
}
export interface InvoiceInput {
  order_id: string; request_key: string; shipment_ids: string[]; invoice_date: string;
  due_date: string; seller_name: string; seller_address: string; notes: string;
}
async function call<T>(path: string, tenant?: string, method = "GET", body?: unknown): Promise<T> {
  const response = await fetchWithAuth("/api/v1/crm/invoices" + path,
    { method, ...(body === undefined ? {} : { body: JSON.stringify(body) }) }, tenant);
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "Invoice request failed.");
  return data;
}
export const receivables = {
  list: (offset = 0, tenant?: string) => call<{items: Invoice[]; has_more: boolean; balances: {
    customer_id: string; customer: string; currency: string; outstanding: string; overdue: string;
  }[]}>("?offset=" + offset, tenant),
  available: (order: string, tenant?: string) => call<{order: SalesOrder; shipments: {id: string; shipment_number: string; created_at: string}[]; draft_id: string | null}>("/order/" + order, tenant),
  create: (input: InvoiceInput, tenant?: string) => call<Invoice>("", tenant, "POST", input),
  get: (id: string, tenant?: string) => call<Invoice>("/" + id, tenant),
  action: (id: string, action: "issue" | "discard", version: number, tenant?: string) => call<Invoice>("/" + id + "/" + action, tenant, "POST", {version}),
  pdf: async (id: string, tenant?: string) => {
    const response = await fetchWithAuth("/api/v1/crm/invoices/" + id + "/pdf", {}, tenant);
    if (!response.ok) throw new Error((await response.json()).error || "PDF download failed.");
    return response.blob();
  },
};
