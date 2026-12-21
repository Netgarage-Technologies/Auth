import { fetchWithAuth } from "../transport";

export type QuoteLineMapping =
  | { kind: "stocked"; line_id: string; item_id: string; unit: string }
  | { kind: "service" | "free_text"; line_id: string };

export interface QuoteConversionPreview {
  source_revision: string;
  preparation_version: number;
  source_changed: boolean;
  ready: boolean;
  currency_precision: number | null;
  mappings: QuoteLineMapping[];
  issues: string[];
  source: {
    customer_name: string | null;
    quote: {
      quote_number: string; title: string; status: string; currency: string;
      organization_id: string | null; billing_address: Record<string, unknown>;
      shipping_address: Record<string, unknown>; total_amount: string;
    };
    totals: {
      subtotal: string; discount_amount: string; tax_amount: string;
      total_amount: string; matches: boolean;
    };
    lines: {
      source: {
        id: string; item_name: string; product_reference_id: string | null;
        quantity: string; unit_price: string; discount_percent: string;
        tax_percent: string; line_total: string; calculated_total: string;
      };
      mapping: QuoteLineMapping | null;
      item: { id: string; sku: string; name: string; unit: string } | null;
      issues: string[];
    }[];
  };
}

export async function getQuoteConversionPreview(id: string, tenantId?: string): Promise<QuoteConversionPreview> {
  const response = await fetchWithAuth(`/api/v1/crm/quotes/${id}/conversion-preview`, {}, tenantId);
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "Unable to load quote preparation.");
  return data;
}

export async function saveQuoteConversionPreview(
  id: string,
  input: { source_revision: string; preparation_version: number; mappings: QuoteLineMapping[] },
  tenantId?: string,
): Promise<QuoteConversionPreview> {
  const response = await fetchWithAuth(`/api/v1/crm/quotes/${id}/conversion-preview`, {
    method: "PUT", body: JSON.stringify(input),
  }, tenantId);
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "Unable to save quote preparation.");
  return data;
}
