"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import {
  X,
  Save,
  Plus,
  RotateCcw,
  Sparkles,
  Sliders,
  Building2,
  User,
  Mail,
  Phone,
  Globe,
  MapPin,
  DollarSign,
  Briefcase,
  Layers,
  Calendar,
  FileText,
  AlertCircle,
  CheckCircle2,
  Loader2,
  Trash2,
  Copy,
  ChevronDown,
  Upload,
  Image as ImageIcon,
  HelpCircle,
  ExternalLink,
} from "lucide-react";
import { Button } from "./button";
import { Badge } from "./badge";
import { FormPageLayout } from "./form-page";
import { CrmEntityType, CrmFieldDefinition } from "@netgarage/api-client";
import { IdentityTypeahead, IdentitySuggestionItem } from "./identity-typeahead";
export type { IdentitySuggestionItem } from "./identity-typeahead";

export interface ComprehensiveEntityModalProps {
  isOpen: boolean;
  onClose: () => void;
  entityType: CrmEntityType;
  renderMode?: "modal" | "page";
  backHref?: string;
  title?: string;
  subtitle?: string;
  initialData?: Record<string, any>;
  fieldDefinitions?: CrmFieldDefinition[];
  tenantId?: string;
  isSubmitting?: boolean;
  error?: string | null;
  onSave: (data: Record<string, any>, saveAndNew?: boolean) => Promise<boolean | void>;
  // Optional Lookups and contexts
  organizations?: Array<{ id: string; name: string }>;
  contacts?: Array<{ id: string; first_name: string; last_name: string; organization_id?: string | null }>;
  pipelines?: Array<{ id: string; name: string; stages: Array<{ id: string; name: string; win_probability?: number }> }>;
  opportunities?: Array<{ id: string; name: string; organization_id?: string | null }>;
  // Optional Identity Resolution Hook (for Leads)
  onIdentityLookup?: (formData: Record<string, any>) => void;
  resolvedIdentity?: {
    organization?: { id: string; name: string; match_type: string } | null;
    contact?: { id: string; name: string; match_type: string } | null;
  } | null;
  identityResolving?: boolean;
  onApplyResolvedOrg?: (orgId: string, orgName: string) => Record<string, any> | void;
  onApplyResolvedContact?: (contactId: string, contactName: string) => Record<string, any> | void;
  onRejectResolvedIdentity?: () => void;
  /** Google-style typeahead on opportunity create: receives a suggested
   *  lead/org/contact and returns a form-data patch to pre-fill links. */
  onIdentitySuggest?: (item: IdentitySuggestionItem) => Record<string, any> | void;
  identityTenantId?: string;
}

const SALUTATIONS = ["-None-", "Mr.", "Mrs.", "Ms.", "Dr.", "Prof."];

const LEAD_STATUSES = [
  { value: "new", label: "New" },
  { value: "contacted", label: "Contacted" },
  { value: "qualified", label: "Qualified" },
  { value: "unqualified", label: "Unqualified" },
  { value: "converted", label: "Converted" },
];

const LEAD_SOURCES = [
  "-None-",
  "Website",
  "Referral",
  "Cold Outreach",
  "Inbound Call",
  "Event / Conference",
  "Advertisement",
  "Partner",
  "Organic Search",
  "Social Media",
  "Other",
];

const INDUSTRIES = [
  "-None-",
  "Software & Technology",
  "Manufacturing & Industrial",
  "Financial Services & Banking",
  "Healthcare & Pharma",
  "Automotive & Mobility",
  "Real Estate & Construction",
  "Retail & E-Commerce",
  "Telecommunications",
  "Professional Consulting",
  "Energy & Utilities",
  "Education",
  "Media & Entertainment",
  "Other",
];

const RATINGS = [
  "-None-",
  "Hot",
  "Warm",
  "Cold",
  "Acquired",
  "Active",
  "Market Failed",
  "Project Cancelled",
  "Shut Down",
];

const CURRENCIES = [
  { code: "INR", symbol: "₹", label: "INR (₹)" },
  { code: "USD", symbol: "$", label: "USD ($)" },
  { code: "EUR", symbol: "€", label: "EUR (€)" },
  { code: "GBP", symbol: "£", label: "GBP (£)" },
  { code: "AED", symbol: "AED", label: "AED" },
  { code: "SGD", symbol: "S$", label: "SGD (S$)" },
];

const COUNTRIES = [
  "-None-",
  "India",
  "United States",
  "United Kingdom",
  "United Arab Emirates",
  "Singapore",
  "Germany",
  "Canada",
  "Australia",
  "France",
  "Japan",
  "Netherlands",
  "Saudi Arabia",
  "Other",
];

const ORG_TYPES = [
  { value: "prospect", label: "Prospect" },
  { value: "customer", label: "Customer" },
  { value: "partner", label: "Partner" },
  { value: "vendor", label: "Vendor / Supplier" },
  { value: "reseller", label: "Reseller / Distributor" },
  { value: "competitor", label: "Competitor" },
  { value: "investor", label: "Investor" },
];

const ORG_TIERS = [
  { value: "standard", label: "Standard" },
  { value: "tier1", label: "Tier 1 (Enterprise)" },
  { value: "tier2", label: "Tier 2 (Mid-Market)" },
  { value: "tier3", label: "Tier 3 (SMB)" },
  { value: "strategic", label: "Strategic Account" },
];

const CONTACT_ROLES = [
  "-None-",
  "Decision Maker",
  "Executive Sponsor",
  "Champion",
  "Budget Holder",
  "Technical Evaluator",
  "Influencer",
  "End User",
  "Procurement Officer",
  "Legal Counsel",
  "Gatekeeper",
  "Blocker",
];

const FORECAST_CATEGORIES = [
  { value: "pipeline", label: "Pipeline" },
  { value: "best_case", label: "Best Case" },
  { value: "commit", label: "Commit" },
  { value: "closed", label: "Closed" },
  { value: "omitted", label: "Omitted" },
];

export function ComprehensiveEntityModal({
  isOpen,
  onClose,
  entityType,
  renderMode = "modal",
  backHref,
  title,
  subtitle,
  initialData = {},
  fieldDefinitions = [],
  tenantId,
  isSubmitting = false,
  error = null,
  onSave,
  organizations = [],
  contacts = [],
  pipelines = [],
  opportunities = [],
  onIdentityLookup,
  resolvedIdentity,
  identityResolving,
  onApplyResolvedOrg,
  onApplyResolvedContact,
  onRejectResolvedIdentity,
  onIdentitySuggest,
}: ComprehensiveEntityModalProps) {
  const identityTenantId = tenantId;
  const [identityQuery, setIdentityQuery] = useState("");
  const [viewMode, setViewMode] = useState<"standard" | "custom">("standard");
  const [formData, setFormData] = useState<Record<string, any>>(initialData);
  const [customFields, setCustomFields] = useState<Record<string, any>>(
    initialData.custom_fields || {}
  );
  const [lineItems, setLineItems] = useState<Array<any>>(
    initialData.line_items || [
      {
        id: "item-1",
        product_name: "Enterprise Platform License",
        description: "Annual cloud subscription",
        quantity: 1,
        unit_price: 15000,
        discount_percent: 0,
        tax_rate: 18,
      },
    ]
  );

  useEffect(() => {
    setFormData(initialData);
    setCustomFields(initialData.custom_fields || {});
    if (initialData.line_items) {
      setLineItems(initialData.line_items);
    }
  }, [initialData]);

  if (!isOpen) return null;

  const handleFieldChange = (field: string, value: any) => {
    const updated = { ...formData, [field]: value };
    setFormData(updated);

    if (
      onIdentityLookup &&
      (field === "company_name" ||
        field === "email" ||
        field === "first_name" ||
        field === "last_name")
    ) {
      onIdentityLookup(updated);
    }
  };

  const handleCustomFieldChange = (slug: string, value: any) => {
    setCustomFields((prev) => ({ ...prev, [slug]: value }));
  };

  const handleClearAll = () => {
    if (confirm("Are you sure you want to clear all form fields?")) {
      setFormData({});
      setCustomFields({});
      setLineItems([]);
    }
  };

  const handleCopyOrgAddress = () => {
    const selectedOrg = organizations.find((o) => o.id === formData.organization_id);
    if (!selectedOrg) {
      alert("Please select an Organization first to copy its address.");
      return;
    }
    setFormData((prev) => ({
      ...prev,
      country: prev.country || "India",
      city: prev.city || "Mumbai",
      state: prev.state || "Maharashtra",
      postal_code: prev.postal_code || "400001",
      street: prev.street || "Business Park, Western Express Highway",
    }));
  };

  const handleSaveInternal = async (saveAndNew = false) => {
    const payload = {
      ...formData,
      custom_fields: customFields,
      ...(entityType === "quote" || entityType === "opportunity" ? { line_items: lineItems } : {}),
    };

    await onSave(payload, saveAndNew);
    if (saveAndNew) {
      setFormData({});
      setCustomFields({});
    }
  };

  // Calculations for Quotes / Line Items
  const calculateTotals = () => {
    let subtotal = 0;
    let totalDiscount = 0;
    let totalTax = 0;

    lineItems.forEach((item) => {
      const itemSub = (Number(item.quantity) || 0) * (Number(item.unit_price) || 0);
      const discount = itemSub * ((Number(item.discount_percent) || 0) / 100);
      const taxable = itemSub - discount;
      const tax = taxable * ((Number(item.tax_rate) || 0) / 100);

      subtotal += itemSub;
      totalDiscount += discount;
      totalTax += tax;
    });

    const grandTotal = subtotal - totalDiscount + totalTax;
    return { subtotal, totalDiscount, totalTax, grandTotal };
  };

  const totals = calculateTotals();

  const renderFormBody = () => (
    <div className="space-y-6">
      {error && (
        <div className="p-3.5 rounded-xl border border-red-500/20 bg-red-500/10 text-red-700 dark:text-red-400 text-xs flex items-center gap-2.5">
          <AlertCircle size={16} className="shrink-0" />
          <span>{error}</span>
        </div>
      )}

          {/* Real-Time Identity Resolution Banner for Leads */}
          {entityType === "lead" && (resolvedIdentity?.organization || resolvedIdentity?.contact || identityResolving) && (
            <div className="p-3.5 rounded-xl border border-indigo-500/20 bg-indigo-500/5 space-y-2.5 animate-in fade-in">
              <div className="flex items-center justify-between text-xs text-indigo-700 dark:text-indigo-400 font-semibold">
                <div className="flex items-center gap-1.5">
                  {identityResolving ? (
                    <Loader2 size={13} className="animate-spin text-indigo-600" />
                  ) : (
                    <Sparkles size={13} className="text-indigo-600" />
                  )}
                  <span>Real-Time Identity Resolution</span>
                </div>
                <span className="text-[10px] uppercase tracking-wider font-mono opacity-80">
                  {identityResolving ? "Matching..." : "Match Found"}
                </span>
              </div>

              {resolvedIdentity?.organization && (
                <div className="flex items-center justify-between gap-2 p-2.5 rounded-lg bg-[var(--surface-default)] border border-[var(--border-subtle)] text-xs">
                  <div className="flex items-center gap-2 min-w-0">
                    <Building2 size={14} className="text-indigo-600 shrink-0" />
                    <div className="truncate">
                      <span className="font-semibold text-[var(--ink-primary)]">
                        {resolvedIdentity.organization.name}
                      </span>
                      <span className="text-[10px] text-[var(--ink-tertiary)] ml-1.5">
                        ({resolvedIdentity.organization.match_type})
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {onApplyResolvedOrg && (
                      <button
                        type="button"
                        onClick={() => {
                          const patch = onApplyResolvedOrg(
                            resolvedIdentity.organization!.id,
                            resolvedIdentity.organization!.name
                          );
                          if (patch) setFormData((prev) => ({ ...prev, ...patch }));
                        }}
                        className="text-xs font-semibold px-2.5 py-1 rounded-md bg-indigo-600 text-white hover:bg-indigo-700 transition-all cursor-pointer"
                      >
                        ✓ Link Account
                      </button>
                    )}
                    {onApplyResolvedOrg && onRejectResolvedIdentity && (
                      <button
                        type="button"
                        onClick={onRejectResolvedIdentity}
                        title="Keep this as a separate record"
                        className="text-xs font-medium px-2.5 py-1 rounded-md border border-[var(--border-default)] text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] transition-all cursor-pointer"
                      >
                        + New
                      </button>
                    )}
                  </div>
                </div>
              )}

              {resolvedIdentity?.contact && (
                <div className="flex items-center justify-between gap-2 p-2.5 rounded-lg bg-[var(--surface-default)] border border-[var(--border-subtle)] text-xs">
                  <div className="flex items-center gap-2 min-w-0">
                    <User size={14} className="text-indigo-600 shrink-0" />
                    <div className="truncate">
                      <span className="font-semibold text-[var(--ink-primary)]">
                        {resolvedIdentity.contact.name}
                      </span>
                      <span className="text-[10px] text-[var(--ink-tertiary)] ml-1.5">
                        ({resolvedIdentity.contact.match_type})
                      </span>
                    </div>
                  </div>
                  {onApplyResolvedContact && (
                    <button
                      type="button"
                      onClick={() => {
                        const patch = onApplyResolvedContact(
                          resolvedIdentity.contact!.id,
                          resolvedIdentity.contact!.name
                        );
                        if (patch) setFormData((prev) => ({ ...prev, ...patch }));
                      }}
                      className="text-xs font-semibold px-2.5 py-1 rounded-md bg-indigo-600 text-white hover:bg-indigo-700 transition-all cursor-pointer"
                    >
                      ✓ Link Contact
                    </button>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Section: Entity Avatar / Photo Upload */}
          <div className="p-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--canvas-subtle)] flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-14 h-14 rounded-xl border border-dashed border-[var(--border-default)] bg-[var(--canvas-default)] flex flex-col items-center justify-center text-[var(--ink-tertiary)] hover:border-indigo-500 hover:text-indigo-600 transition-all cursor-pointer">
                <ImageIcon size={20} />
                <span className="text-[9px] mt-1 font-medium">Image</span>
              </div>
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-[var(--ink-secondary)]">
                  {entityType === "organization" ? "Company Brand Logo" : `${entityType.toUpperCase()} Image / Avatar`}
                </h4>
                <p className="text-[11px] text-[var(--ink-tertiary)]">
                  Upload profile photo or badge (JPG, PNG, WebP up to 5MB)
                </p>
              </div>
            </div>
            <label className="px-3 py-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-default)] text-xs font-medium hover:bg-[var(--surface-hover)] transition-colors cursor-pointer flex items-center gap-1.5">
              <Upload size={13} />
              <span>Browse File</span>
              <input
                type="file"
                className="hidden"
                accept="image/*"
                onChange={(e) => {
                  if (e.target.files?.[0]) {
                    handleFieldChange("avatar_url", URL.createObjectURL(e.target.files[0]));
                  }
                }}
              />
            </label>
          </div>

          {/* SECTION 1: PRIMARY ENTITY INFORMATION */}
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400 flex items-center gap-2">
                <User size={14} />
                {entityType === "organization" ? "Organization Information" : `${entityType} Information`}
              </h3>
              <span className="text-[10px] text-[var(--ink-tertiary)]">Core Properties</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Salutation + First Name (for Lead & Contact) */}
              {(entityType === "lead" || entityType === "contact") && (
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-[var(--ink-secondary)]">
                    First Name
                  </label>
                  <div className="flex gap-2">
                    <select
                      value={formData.salutation || "-None-"}
                      onChange={(e) => handleFieldChange("salutation", e.target.value)}
                      className="w-24 h-9 px-2.5 rounded-lg bg-[var(--canvas-inset)] border border-[var(--border-default)] text-xs text-[var(--ink-primary)] focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    >
                      {SALUTATIONS.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      placeholder="e.g. Aditya"
                      value={formData.first_name || ""}
                      onChange={(e) => handleFieldChange("first_name", e.target.value)}
                      className="flex-1 h-9 px-3 rounded-lg bg-[var(--canvas-inset)] border border-[var(--border-default)] text-sm text-[var(--ink-primary)] focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                </div>
              )}

              {/* Last Name (for Lead & Contact) */}
              {(entityType === "lead" || entityType === "contact") && (
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-[var(--ink-secondary)] flex items-center justify-between">
                    <span>Last Name <span className="text-red-500">*</span></span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Mali"
                    value={formData.last_name || ""}
                    onChange={(e) => handleFieldChange("last_name", e.target.value)}
                    className="w-full h-9 px-3 rounded-lg bg-[var(--canvas-inset)] border border-[var(--border-default)] text-sm text-[var(--ink-primary)] focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              )}

              {/* Organization Name (for Org) or Company Name (for Lead) */}
              {entityType === "organization" && (
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-[var(--ink-secondary)]">
                    Organization Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. NetGarage Technologies Pvt Ltd"
                    value={formData.name || ""}
                    onChange={(e) => handleFieldChange("name", e.target.value)}
                    className="w-full h-9 px-3 rounded-lg bg-[var(--canvas-inset)] border border-[var(--border-default)] text-sm text-[var(--ink-primary)] focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              )}

              {entityType === "lead" && (
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-[var(--ink-secondary)]">
                    Company <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Acme Corp / NetGarage"
                    value={formData.company_name || ""}
                    onChange={(e) => handleFieldChange("company_name", e.target.value)}
                    className="w-full h-9 px-3 rounded-lg bg-[var(--canvas-inset)] border border-[var(--border-default)] text-sm text-[var(--ink-primary)] focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              )}

              {/* Organization Picker (for Contact, Opportunity, Quote) */}
              {(entityType === "contact" || entityType === "opportunity" || entityType === "quote") && (
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-[var(--ink-secondary)]">
                    Organization / Company <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={formData.organization_id || ""}
                    onChange={(e) => handleFieldChange("organization_id", e.target.value)}
                    className="w-full h-9 px-3 rounded-lg bg-[var(--canvas-inset)] border border-[var(--border-default)] text-sm text-[var(--ink-primary)] focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="">- Select Organization -</option>
                    {organizations.map((org) => (
                      <option key={org.id} value={org.id}>
                        {org.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Title / Designation */}
              {(entityType === "lead" || entityType === "contact") && (
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-[var(--ink-secondary)]">
                    Title / Job Role
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Chief Technology Officer"
                    value={formData.title || ""}
                    onChange={(e) => handleFieldChange("title", e.target.value)}
                    className="w-full h-9 px-3 rounded-lg bg-[var(--canvas-inset)] border border-[var(--border-default)] text-sm text-[var(--ink-primary)] focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              )}

              {/* Contact Role / Stakeholder Type (for Contact) */}
              {entityType === "contact" && (
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-[var(--ink-secondary)]">
                    Decision Role / Stakeholder Type
                  </label>
                  <select
                    value={formData.contact_role || "-None-"}
                    onChange={(e) => handleFieldChange("contact_role", e.target.value)}
                    className="w-full h-9 px-3 rounded-lg bg-[var(--canvas-inset)] border border-[var(--border-default)] text-sm text-[var(--ink-primary)] focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    {CONTACT_ROLES.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Opportunity Name (for Opportunity) */}
              {entityType === "opportunity" && (
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-[var(--ink-secondary)]">
                    Opportunity / Deal Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Acme Corp Enterprise Cloud ERP Upgrade"
                    value={formData.name || ""}
                    onChange={(e) => handleFieldChange("name", e.target.value)}
                    className="w-full h-9 px-3 rounded-lg bg-[var(--canvas-inset)] border border-[var(--border-default)] text-sm text-[var(--ink-primary)] focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                  {/* Google-style typeahead: suggest matching leads/orgs/contacts
                      and pre-fill graph links on selection (plan §1.8). */}
                  {onIdentitySuggest && (
                    <div className="pt-1">
                      <IdentityTypeahead
                        tenantId={identityTenantId}
                        value={identityQuery}
                        onValueChange={setIdentityQuery}
                        onSelect={(item) => {
                          const patch = onIdentitySuggest(item);
                          if (patch) setFormData((prev) => ({ ...prev, ...patch }));
                          if (item.entity_type === "lead") {
                            const company = item.subtitle.split(" • ")[0];
                            setFormData((prev) => ({
                              ...prev,
                              name: prev.name || (company && company !== "No Company" ? `${company} — Deal` : prev.name),
                              organization_id: item.organization_id || prev.organization_id,
                              contact_id: item.contact_id || prev.contact_id,
                            }));
                          }
                        }}
                      />
                    </div>
                  )}
                </div>
              )}

              {/* Quote Subject & Number (for Quote) */}
              {entityType === "quote" && (
                <>
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-[var(--ink-secondary)]">
                      Quote Subject <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. NetGarage Enterprise Software Proposal"
                      value={formData.subject || ""}
                      onChange={(e) => handleFieldChange("subject", e.target.value)}
                      className="w-full h-9 px-3 rounded-lg bg-[var(--canvas-inset)] border border-[var(--border-default)] text-sm text-[var(--ink-primary)] focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-[var(--ink-secondary)]">
                      Quote Number
                    </label>
                    <input
                      type="text"
                      placeholder="Auto-generated e.g. QT-2026-008"
                      value={formData.quote_number || ""}
                      onChange={(e) => handleFieldChange("quote_number", e.target.value)}
                      className="w-full h-9 px-3 rounded-lg bg-[var(--canvas-inset)] border border-[var(--border-default)] text-sm text-[var(--ink-primary)] font-mono focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                </>
              )}

              {/* Status */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[var(--ink-secondary)]">
                  Status
                </label>
                <select
                  value={formData.status || (entityType === "lead" ? "new" : "active")}
                  onChange={(e) => handleFieldChange("status", e.target.value)}
                  className="w-full h-9 px-3 rounded-lg bg-[var(--canvas-inset)] border border-[var(--border-default)] text-sm text-[var(--ink-primary)] capitalize focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  {entityType === "lead" &&
                    LEAD_STATUSES.map((st) => (
                      <option key={st.value} value={st.value}>
                        {st.label}
                      </option>
                    ))}
                  {entityType === "organization" &&
                    ORG_TYPES.map((t) => (
                      <option key={t.value} value={t.value}>
                        {t.label}
                      </option>
                    ))}
                  {entityType === "contact" && (
                    <>
                      <option value="active">Active</option>
                      <option value="inactive">Inactive</option>
                      <option value="archived">Archived</option>
                    </>
                  )}
                  {entityType === "opportunity" && (
                    <>
                      <option value="open">Open</option>
                      <option value="won">Closed Won</option>
                      <option value="lost">Closed Lost</option>
                    </>
                  )}
                  {entityType === "quote" && (
                    <>
                      <option value="draft">Draft</option>
                      <option value="pending_approval">Pending Approval</option>
                      <option value="approved">Approved</option>
                      <option value="sent">Sent to Client</option>
                      <option value="accepted">Accepted</option>
                      <option value="declined">Declined</option>
                    </>
                  )}
                </select>
              </div>

              {/* Lead Source */}
              {(entityType === "lead" || entityType === "opportunity" || entityType === "contact") && (
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-[var(--ink-secondary)]">
                    Lead Source
                  </label>
                  <select
                    value={formData.source || "-None-"}
                    onChange={(e) => handleFieldChange("source", e.target.value)}
                    className="w-full h-9 px-3 rounded-lg bg-[var(--canvas-inset)] border border-[var(--border-default)] text-sm text-[var(--ink-primary)] focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    {LEAD_SOURCES.map((src) => (
                      <option key={src} value={src.toLowerCase().replace(/\s+/g, "_")}>
                        {src}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Industry */}
              {(entityType === "lead" || entityType === "organization") && (
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-[var(--ink-secondary)]">
                    Industry
                  </label>
                  <select
                    value={formData.industry || "-None-"}
                    onChange={(e) => handleFieldChange("industry", e.target.value)}
                    className="w-full h-9 px-3 rounded-lg bg-[var(--canvas-inset)] border border-[var(--border-default)] text-sm text-[var(--ink-primary)] focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    {INDUSTRIES.map((ind) => (
                      <option key={ind} value={ind}>
                        {ind}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Rating */}
              {(entityType === "lead" || entityType === "organization") && (
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-[var(--ink-secondary)]">
                    Rating
                  </label>
                  <select
                    value={formData.rating || "-None-"}
                    onChange={(e) => handleFieldChange("rating", e.target.value)}
                    className="w-full h-9 px-3 rounded-lg bg-[var(--canvas-inset)] border border-[var(--border-default)] text-sm text-[var(--ink-primary)] focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    {RATINGS.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Annual Revenue */}
              {(entityType === "lead" || entityType === "organization") && (
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-[var(--ink-secondary)]">
                    Annual Revenue
                  </label>
                  <div className="flex gap-2">
                    <select
                      value={formData.currency || "INR"}
                      onChange={(e) => handleFieldChange("currency", e.target.value)}
                      className="w-24 h-9 px-2 rounded-lg bg-[var(--canvas-inset)] border border-[var(--border-default)] text-xs text-[var(--ink-primary)] font-mono focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    >
                      {CURRENCIES.map((c) => (
                        <option key={c.code} value={c.code}>
                          {c.label}
                        </option>
                      ))}
                    </select>
                    <input
                      type="number"
                      placeholder="0.00"
                      value={formData.annual_revenue || ""}
                      onChange={(e) => handleFieldChange("annual_revenue", Number(e.target.value))}
                      className="flex-1 h-9 px-3 rounded-lg bg-[var(--canvas-inset)] border border-[var(--border-default)] text-sm text-[var(--ink-primary)] font-mono focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                </div>
              )}

              {/* No. of Employees */}
              {(entityType === "lead" || entityType === "organization") && (
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-[var(--ink-secondary)]">
                    No. of Employees
                  </label>
                  <input
                    type="number"
                    placeholder="e.g. 150"
                    value={formData.employee_count || formData.no_of_employees || ""}
                    onChange={(e) => handleFieldChange("employee_count", Number(e.target.value))}
                    className="w-full h-9 px-3 rounded-lg bg-[var(--canvas-inset)] border border-[var(--border-default)] text-sm text-[var(--ink-primary)] focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              )}

              {/* Email Opt Out */}
              <div className="sm:col-span-2 flex items-center gap-3 pt-2">
                <input
                  type="checkbox"
                  id="email_opt_out"
                  checked={Boolean(formData.email_opt_out || formData.do_not_call)}
                  onChange={(e) => {
                    handleFieldChange("email_opt_out", e.target.checked);
                    handleFieldChange("do_not_call", e.target.checked);
                  }}
                  className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                />
                <label htmlFor="email_opt_out" className="text-xs font-medium text-[var(--ink-primary)] cursor-pointer">
                  Email Opt Out / Do Not Call (Honor privacy & marketing suppression)
                </label>
              </div>
            </div>
          </div>

          {/* SECTION 2: COMMUNICATION & SOCIAL CHANNELS */}
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400 flex items-center gap-2">
                <Phone size={14} />
                Communication & Social Channels
              </h3>
              <span className="text-[10px] text-[var(--ink-tertiary)]">Reachability & Profiles</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[var(--ink-secondary)] flex items-center gap-1.5">
                  <Mail size={12} />
                  Email Address
                </label>
                <input
                  type="email"
                  placeholder="name@company.com"
                  value={formData.email || ""}
                  onChange={(e) => handleFieldChange("email", e.target.value)}
                  className="w-full h-9 px-3 rounded-lg bg-[var(--canvas-inset)] border border-[var(--border-default)] text-sm text-[var(--ink-primary)] focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[var(--ink-secondary)] flex items-center gap-1.5">
                  <Mail size={12} />
                  Secondary Email
                </label>
                <input
                  type="email"
                  placeholder="personal@gmail.com"
                  value={formData.secondary_email || ""}
                  onChange={(e) => handleFieldChange("secondary_email", e.target.value)}
                  className="w-full h-9 px-3 rounded-lg bg-[var(--canvas-inset)] border border-[var(--border-default)] text-sm text-[var(--ink-primary)] focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[var(--ink-secondary)] flex items-center gap-1.5">
                  <Phone size={12} />
                  Phone (Office / Direct)
                </label>
                <input
                  type="tel"
                  placeholder="+91 22 4000 1234"
                  value={formData.phone || ""}
                  onChange={(e) => handleFieldChange("phone", e.target.value)}
                  className="w-full h-9 px-3 rounded-lg bg-[var(--canvas-inset)] border border-[var(--border-default)] text-sm text-[var(--ink-primary)] focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[var(--ink-secondary)] flex items-center gap-1.5">
                  <Phone size={12} />
                  Mobile Phone
                </label>
                <input
                  type="tel"
                  placeholder="+91 98200 12345"
                  value={formData.mobile || formData.mobile_phone || ""}
                  onChange={(e) => {
                    handleFieldChange("mobile", e.target.value);
                    handleFieldChange("mobile_phone", e.target.value);
                  }}
                  className="w-full h-9 px-3 rounded-lg bg-[var(--canvas-inset)] border border-[var(--border-default)] text-sm text-[var(--ink-primary)] focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[var(--ink-secondary)] flex items-center gap-1.5">
                  <Globe size={12} />
                  Website URL
                </label>
                <input
                  type="url"
                  placeholder="https://example.com"
                  value={formData.website || ""}
                  onChange={(e) => handleFieldChange("website", e.target.value)}
                  className="w-full h-9 px-3 rounded-lg bg-[var(--canvas-inset)] border border-[var(--border-default)] text-sm text-[var(--ink-primary)] focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[var(--ink-secondary)]">
                  Fax Number
                </label>
                <input
                  type="text"
                  placeholder="+91 22 4000 5678"
                  value={formData.fax || ""}
                  onChange={(e) => handleFieldChange("fax", e.target.value)}
                  className="w-full h-9 px-3 rounded-lg bg-[var(--canvas-inset)] border border-[var(--border-default)] text-sm text-[var(--ink-primary)] focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[var(--ink-secondary)]">
                  Twitter / X Handle
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-2.5 text-xs text-[var(--ink-tertiary)]">@</span>
                  <input
                    type="text"
                    placeholder="adityamali"
                    value={formData.twitter || ""}
                    onChange={(e) => handleFieldChange("twitter", e.target.value.replace(/^@/, ""))}
                    className="w-full h-9 pl-7 pr-3 rounded-lg bg-[var(--canvas-inset)] border border-[var(--border-default)] text-sm text-[var(--ink-primary)] focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[var(--ink-secondary)]">
                  Skype ID
                </label>
                <input
                  type="text"
                  placeholder="live:skype_user"
                  value={formData.skype_id || ""}
                  onChange={(e) => handleFieldChange("skype_id", e.target.value)}
                  className="w-full h-9 px-3 rounded-lg bg-[var(--canvas-inset)] border border-[var(--border-default)] text-sm text-[var(--ink-primary)] focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>
          </div>

          {/* SECTION 3: ADDRESS INFORMATION */}
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400 flex items-center gap-2">
                <MapPin size={14} />
                Address Information
              </h3>
              <div className="flex items-center gap-2">
                {entityType === "contact" && (
                  <button
                    type="button"
                    onClick={handleCopyOrgAddress}
                    className="text-[11px] text-indigo-600 hover:text-indigo-700 font-medium flex items-center gap-1 cursor-pointer"
                  >
                    <Copy size={11} />
                    Copy Org Address
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    handleFieldChange("country", "");
                    handleFieldChange("building", "");
                    handleFieldChange("street", "");
                    handleFieldChange("city", "");
                    handleFieldChange("state", "");
                    handleFieldChange("postal_code", "");
                    handleFieldChange("coordinates", "");
                  }}
                  className="text-[11px] text-[var(--ink-tertiary)] hover:text-[var(--ink-primary)] transition-colors cursor-pointer"
                >
                  Clear Address
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[var(--ink-secondary)]">
                  Country / Region
                </label>
                <select
                  value={formData.country || "-None-"}
                  onChange={(e) => handleFieldChange("country", e.target.value)}
                  className="w-full h-9 px-3 rounded-lg bg-[var(--canvas-inset)] border border-[var(--border-default)] text-sm text-[var(--ink-primary)] focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  {COUNTRIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[var(--ink-secondary)]">
                  Flat / House No. / Building / Apartment Name
                </label>
                <input
                  type="text"
                  placeholder="e.g. Unit 402, Signature Towers"
                  value={formData.building || formData.flat_no || ""}
                  onChange={(e) => handleFieldChange("building", e.target.value)}
                  className="w-full h-9 px-3 rounded-lg bg-[var(--canvas-inset)] border border-[var(--border-default)] text-sm text-[var(--ink-primary)] focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="sm:col-span-2 space-y-1.5">
                <label className="text-xs font-semibold text-[var(--ink-secondary)]">
                  Street Address
                </label>
                <input
                  type="text"
                  placeholder="e.g. Main Avenue, Tech Boulevard"
                  value={formData.street || ""}
                  onChange={(e) => handleFieldChange("street", e.target.value)}
                  className="w-full h-9 px-3 rounded-lg bg-[var(--canvas-inset)] border border-[var(--border-default)] text-sm text-[var(--ink-primary)] focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[var(--ink-secondary)]">
                  City
                </label>
                <input
                  type="text"
                  placeholder="e.g. Mumbai / San Francisco"
                  value={formData.city || ""}
                  onChange={(e) => handleFieldChange("city", e.target.value)}
                  className="w-full h-9 px-3 rounded-lg bg-[var(--canvas-inset)] border border-[var(--border-default)] text-sm text-[var(--ink-primary)] focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[var(--ink-secondary)]">
                  State / Province
                </label>
                <input
                  type="text"
                  placeholder="e.g. Maharashtra / California"
                  value={formData.state || ""}
                  onChange={(e) => handleFieldChange("state", e.target.value)}
                  className="w-full h-9 px-3 rounded-lg bg-[var(--canvas-inset)] border border-[var(--border-default)] text-sm text-[var(--ink-primary)] focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[var(--ink-secondary)]">
                  Zip / Postal Code
                </label>
                <input
                  type="text"
                  placeholder="e.g. 400001 / 94107"
                  value={formData.postal_code || formData.zip || ""}
                  onChange={(e) => handleFieldChange("postal_code", e.target.value)}
                  className="w-full h-9 px-3 rounded-lg bg-[var(--canvas-inset)] border border-[var(--border-default)] text-sm text-[var(--ink-primary)] font-mono focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[var(--ink-secondary)]">
                  Geo Coordinates (Lat, Long)
                </label>
                <input
                  type="text"
                  placeholder="19.0760, 72.8777"
                  value={formData.coordinates || ""}
                  onChange={(e) => handleFieldChange("coordinates", e.target.value)}
                  className="w-full h-9 px-3 rounded-lg bg-[var(--canvas-inset)] border border-[var(--border-default)] text-sm text-[var(--ink-primary)] font-mono focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>
          </div>

          {/* SECTION 4: PIPELINE & DEAL DETAILS (Opportunity Specific) */}
          {entityType === "opportunity" && (
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400 flex items-center gap-2">
                  <DollarSign size={14} />
                  Pipeline & Forecast Details
                </h3>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-[var(--ink-secondary)]">
                    Pipeline & Stage <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={formData.pipeline_id || (pipelines[0]?.id || "")}
                    onChange={(e) => handleFieldChange("pipeline_id", e.target.value)}
                    className="w-full h-9 px-3 rounded-lg bg-[var(--canvas-inset)] border border-[var(--border-default)] text-sm text-[var(--ink-primary)] focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    {pipelines.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-[var(--ink-secondary)]">
                    Deal Amount
                  </label>
                  <div className="flex gap-2">
                    <select
                      value={formData.currency || "INR"}
                      onChange={(e) => handleFieldChange("currency", e.target.value)}
                      className="w-24 h-9 px-2 rounded-lg bg-[var(--canvas-inset)] border border-[var(--border-default)] text-xs text-[var(--ink-primary)] font-mono focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    >
                      {CURRENCIES.map((c) => (
                        <option key={c.code} value={c.code}>
                          {c.label}
                        </option>
                      ))}
                    </select>
                    <input
                      type="number"
                      placeholder="50000"
                      value={formData.amount || ""}
                      onChange={(e) => handleFieldChange("amount", Number(e.target.value))}
                      className="flex-1 h-9 px-3 rounded-lg bg-[var(--canvas-inset)] border border-[var(--border-default)] text-sm text-[var(--ink-primary)] font-mono font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-[var(--ink-secondary)]">
                    Expected Close Date <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="date"
                    required
                    value={formData.expected_close_date || new Date().toISOString().split("T")[0]}
                    onChange={(e) => handleFieldChange("expected_close_date", e.target.value)}
                    className="w-full h-9 px-3 rounded-lg bg-[var(--canvas-inset)] border border-[var(--border-default)] text-sm text-[var(--ink-primary)] focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-[var(--ink-secondary)]">
                    Forecast Category
                  </label>
                  <select
                    value={formData.forecast_category || "pipeline"}
                    onChange={(e) => handleFieldChange("forecast_category", e.target.value)}
                    className="w-full h-9 px-3 rounded-lg bg-[var(--canvas-inset)] border border-[var(--border-default)] text-sm text-[var(--ink-primary)] focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    {FORECAST_CATEGORIES.map((fc) => (
                      <option key={fc.value} value={fc.value}>
                        {fc.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* SECTION 5: LINE ITEMS (Quote Specific) */}
          {entityType === "quote" && (
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400 flex items-center gap-2">
                  <FileText size={14} />
                  Quote Line Items & Pricing
                </h3>
                <button
                  type="button"
                  onClick={() =>
                    setLineItems([
                      ...lineItems,
                      {
                        id: `item-${Date.now()}`,
                        product_name: "Additional Service Item",
                        description: "Standard service tier",
                        quantity: 1,
                        unit_price: 5000,
                        discount_percent: 0,
                        tax_rate: 18,
                      },
                    ])
                  }
                  className="px-2.5 py-1 rounded-md bg-indigo-600 text-white text-xs font-semibold flex items-center gap-1 hover:bg-indigo-700 cursor-pointer"
                >
                  <Plus size={12} />
                  Add Line Item
                </button>
              </div>

              <div className="overflow-x-auto rounded-xl border border-[var(--border-subtle)]">
                <table className="w-full text-xs text-left">
                  <thead className="bg-[var(--canvas-subtle)] border-b border-[var(--border-subtle)] text-[var(--ink-secondary)] font-semibold">
                    <tr>
                      <th className="p-2.5">Product / Item</th>
                      <th className="p-2.5 w-20">Qty</th>
                      <th className="p-2.5 w-28">Price (₹)</th>
                      <th className="p-2.5 w-20">Disc %</th>
                      <th className="p-2.5 w-20">Tax %</th>
                      <th className="p-2.5 w-28 text-right">Total</th>
                      <th className="p-2.5 w-10"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-subtle)]">
                    {lineItems.map((item, idx) => {
                      const itemTotal =
                        (item.quantity * item.unit_price * (1 - item.discount_percent / 100)) *
                        (1 + item.tax_rate / 100);
                      return (
                        <tr key={item.id || idx}>
                          <td className="p-2.5">
                            <input
                              type="text"
                              value={item.product_name}
                              onChange={(e) => {
                                const copy = [...lineItems];
                                copy[idx].product_name = e.target.value;
                                setLineItems(copy);
                              }}
                              className="w-full px-2 py-1 rounded bg-[var(--canvas-inset)] border border-[var(--border-default)] text-xs"
                            />
                          </td>
                          <td className="p-2.5">
                            <input
                              type="number"
                              value={item.quantity}
                              onChange={(e) => {
                                const copy = [...lineItems];
                                copy[idx].quantity = Number(e.target.value);
                                setLineItems(copy);
                              }}
                              className="w-full px-2 py-1 rounded bg-[var(--canvas-inset)] border border-[var(--border-default)] text-xs text-center"
                            />
                          </td>
                          <td className="p-2.5">
                            <input
                              type="number"
                              value={item.unit_price}
                              onChange={(e) => {
                                const copy = [...lineItems];
                                copy[idx].unit_price = Number(e.target.value);
                                setLineItems(copy);
                              }}
                              className="w-full px-2 py-1 rounded bg-[var(--canvas-inset)] border border-[var(--border-default)] text-xs"
                            />
                          </td>
                          <td className="p-2.5">
                            <input
                              type="number"
                              value={item.discount_percent}
                              onChange={(e) => {
                                const copy = [...lineItems];
                                copy[idx].discount_percent = Number(e.target.value);
                                setLineItems(copy);
                              }}
                              className="w-full px-2 py-1 rounded bg-[var(--canvas-inset)] border border-[var(--border-default)] text-xs text-center"
                            />
                          </td>
                          <td className="p-2.5">
                            <input
                              type="number"
                              value={item.tax_rate}
                              onChange={(e) => {
                                const copy = [...lineItems];
                                copy[idx].tax_rate = Number(e.target.value);
                                setLineItems(copy);
                              }}
                              className="w-full px-2 py-1 rounded bg-[var(--canvas-inset)] border border-[var(--border-default)] text-xs text-center"
                            />
                          </td>
                          <td className="p-2.5 text-right font-mono font-semibold">
                            ₹{itemTotal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                          </td>
                          <td className="p-2.5 text-center">
                            <button
                              type="button"
                              onClick={() => setLineItems(lineItems.filter((_, i) => i !== idx))}
                              className="text-red-500 hover:text-red-700 p-1"
                            >
                              <Trash2 size={13} />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Financial Totals Summary Box */}
              <div className="flex justify-end pt-2">
                <div className="w-64 p-3 rounded-xl bg-[var(--canvas-subtle)] border border-[var(--border-subtle)] space-y-1.5 text-xs font-mono">
                  <div className="flex justify-between text-[var(--ink-secondary)]">
                    <span>Subtotal:</span>
                    <span>₹{totals.subtotal.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between text-[var(--ink-secondary)]">
                    <span>Discount:</span>
                    <span>-₹{totals.totalDiscount.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between text-[var(--ink-secondary)]">
                    <span>Tax (GST/VAT):</span>
                    <span>+₹{totals.totalTax.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between font-bold text-sm text-indigo-600 border-t border-[var(--border-subtle)] pt-1.5">
                    <span>Grand Total:</span>
                    <span>₹{totals.grandTotal.toLocaleString()}</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* SECTION 6: DESCRIPTION & COLLABORATION NOTES */}
          <div className="space-y-2">
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400 flex items-center gap-2">
                <FileText size={14} />
                Description & Internal Notes
              </h3>
            </div>
            <textarea
              rows={4}
              placeholder="Provide background context, prospect qualification details, stakeholder pain points, or meeting minutes..."
              value={formData.description || ""}
              onChange={(e) => handleFieldChange("description", e.target.value)}
              className="w-full p-3 rounded-xl bg-[var(--canvas-inset)] border border-[var(--border-default)] text-sm text-[var(--ink-primary)] focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          {/* SECTION 7: DYNAMIC CUSTOM FIELDS (From Database Field Definitions) */}
          {fieldDefinitions.length > 0 && (
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400 flex items-center gap-2">
                  <Sliders size={14} />
                  Custom Form Fields
                </h3>
                <Link
                  href={`/settings/fields?entity=${entityType}`}
                  className="text-[11px] text-indigo-600 hover:text-indigo-700 flex items-center gap-1 font-medium"
                >
                  Manage Fields
                  <ExternalLink size={10} />
                </Link>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {fieldDefinitions.map((f) => (
                  <div key={f.id} className="space-y-1.5">
                    <label className="text-xs font-semibold text-[var(--ink-secondary)] flex items-center justify-between">
                      <span>
                        {f.label} {f.is_required && <span className="text-red-500">*</span>}
                      </span>
                    </label>

                    {f.field_type === "boolean" ? (
                      <div className="flex items-center gap-2 pt-1">
                        <input
                          type="checkbox"
                          id={`cf_${f.slug}`}
                          checked={Boolean(customFields[f.slug])}
                          onChange={(e) => handleCustomFieldChange(f.slug, e.target.checked)}
                          className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                        />
                        <label htmlFor={`cf_${f.slug}`} className="text-xs text-[var(--ink-primary)] cursor-pointer">
                          {f.help_text || f.label}
                        </label>
                      </div>
                    ) : f.field_type === "textarea" ? (
                      <textarea
                        rows={2}
                        value={customFields[f.slug] || ""}
                        onChange={(e) => handleCustomFieldChange(f.slug, e.target.value)}
                        className="w-full px-3 py-2 rounded-lg bg-[var(--canvas-inset)] border border-[var(--border-default)] text-sm text-[var(--ink-primary)] focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      />
                    ) : f.field_type === "number" ? (
                      <input
                        type="number"
                        value={customFields[f.slug] || ""}
                        onChange={(e) => handleCustomFieldChange(f.slug, Number(e.target.value))}
                        className="w-full h-9 px-3 rounded-lg bg-[var(--canvas-inset)] border border-[var(--border-default)] text-sm text-[var(--ink-primary)] font-mono focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      />
                    ) : f.field_type === "date" ? (
                      <input
                        type="date"
                        value={customFields[f.slug] || ""}
                        onChange={(e) => handleCustomFieldChange(f.slug, e.target.value)}
                        className="w-full h-9 px-3 rounded-lg bg-[var(--canvas-inset)] border border-[var(--border-default)] text-sm text-[var(--ink-primary)] focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      />
                    ) : (
                      <input
                        type="text"
                        placeholder={f.help_text || ""}
                        value={customFields[f.slug] || ""}
                        onChange={(e) => handleCustomFieldChange(f.slug, e.target.value)}
                        className="w-full h-9 px-3 rounded-lg bg-[var(--canvas-inset)] border border-[var(--border-default)] text-sm text-[var(--ink-primary)] focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      />
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
    </div>
  );

  if (renderMode === "page") {
    return (
      <FormPageLayout
        title={title || `Create New ${entityType.toUpperCase()}`}
        subtitle={subtitle || "Fill in comprehensive details, address, communication channels, and custom fields."}
        icon={
          entityType === "lead" ? User :
          entityType === "contact" ? Briefcase :
          entityType === "organization" ? Building2 :
          entityType === "opportunity" ? Layers : FileText
        }
        badge={{ label: entityType, variant: "outline" }}
        backHref={backHref}
        onBack={onClose}
        onCancel={onClose}
        onSubmit={() => handleSaveInternal(false)}
        isSubmitting={isSubmitting}
        submitLabel={`Save ${entityType}`}
        error={error}
        maxWidth="5xl"
        secondaryActions={
          <Button
            type="button"
            variant="outline"
            size="sm"
            shape="pill"
            onClick={() => handleSaveInternal(true)}
            disabled={isSubmitting}
            className="gap-1.5 text-xs border-[var(--border-subtle)]"
          >
            <Plus size={13} />
            Save and New
          </Button>
        }
      >
        <div className="flex items-center justify-between gap-3 p-3 bg-[var(--surface-default)] rounded-2xl border border-[var(--border-subtle)] shadow-[var(--shadow-xs)]">
          <div className="flex items-center bg-[var(--canvas-inset)] p-1 rounded-lg border border-[var(--border-subtle)] text-xs">
            <button
              type="button"
              onClick={() => setViewMode("standard")}
              className={`px-2.5 py-1 rounded-md font-medium transition-all cursor-pointer ${
                viewMode === "standard"
                  ? "bg-[var(--surface-default)] text-[var(--ink-primary)] shadow-2xs font-semibold"
                  : "text-[var(--ink-tertiary)] hover:text-[var(--ink-primary)]"
              }`}
            >
              Standard View
            </button>
            <button
              type="button"
              onClick={() => setViewMode("custom")}
              className={`px-2.5 py-1 rounded-md font-medium transition-all cursor-pointer ${
                viewMode === "custom"
                  ? "bg-[var(--surface-default)] text-[var(--ink-primary)] shadow-2xs font-semibold"
                  : "text-[var(--ink-tertiary)] hover:text-[var(--ink-primary)]"
              }`}
            >
              Custom Form View
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleClearAll}
              className="text-xs text-[var(--ink-tertiary)] hover:text-red-600 transition-colors flex items-center gap-1 cursor-pointer px-2 py-1"
            >
              <RotateCcw size={12} />
              Clear All
            </button>
            <Link
              href={`/settings/fields?entity=${entityType}`}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[var(--border-subtle)] text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:bg-[var(--surface-hover)] transition-colors"
            >
              <Sliders size={13} />
              <span>Customize Form</span>
            </Link>
          </div>
        </div>

        {renderFormBody()}
      </FormPageLayout>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-[var(--surface-default)] rounded-2xl border border-[var(--border-subtle)] shadow-2xl max-w-4xl w-full overflow-hidden flex flex-col max-h-[92vh] text-[var(--ink-primary)]">
        {/* Top Header Bar */}
        <div className="px-6 py-4 border-b border-[var(--border-subtle)] bg-[var(--canvas-subtle)] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-600/10 text-indigo-600 flex items-center justify-center font-bold text-lg shrink-0">
              {entityType === "lead" && <User size={20} />}
              {entityType === "contact" && <Briefcase size={20} />}
              {entityType === "organization" && <Building2 size={20} />}
              {entityType === "opportunity" && <Layers size={20} />}
              {entityType === "quote" && <FileText size={20} />}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-bold tracking-tight">
                  {title || `Create New ${entityType.toUpperCase()}`}
                </h2>
                <Badge variant="outline" className="text-[10px] uppercase font-mono tracking-wider">
                  {entityType}
                </Badge>
              </div>
              <p className="text-xs text-[var(--ink-secondary)]">
                {subtitle || "Fill in comprehensive details, address, communication channels, and custom fields."}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex items-center bg-[var(--canvas-inset)] p-1 rounded-lg border border-[var(--border-subtle)] text-xs">
              <button
                type="button"
                onClick={() => setViewMode("standard")}
                className={`px-2.5 py-1 rounded-md font-medium transition-all cursor-pointer ${
                  viewMode === "standard"
                    ? "bg-[var(--surface-default)] text-[var(--ink-primary)] shadow-2xs font-semibold"
                    : "text-[var(--ink-tertiary)] hover:text-[var(--ink-primary)]"
                }`}
              >
                Standard View
              </button>
              <button
                type="button"
                onClick={() => setViewMode("custom")}
                className={`px-2.5 py-1 rounded-md font-medium transition-all cursor-pointer ${
                  viewMode === "custom"
                    ? "bg-[var(--surface-default)] text-[var(--ink-primary)] shadow-2xs font-semibold"
                    : "text-[var(--ink-tertiary)] hover:text-[var(--ink-primary)]"
                }`}
              >
                Custom Form View
              </button>
            </div>

            <Link
              href={`/settings/fields?entity=${entityType}`}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[var(--border-subtle)] text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:bg-[var(--surface-hover)] transition-colors"
              title="Create custom form page or manage fields"
            >
              <Sliders size={13} />
              <span className="hidden sm:inline">Customize Form</span>
            </Link>

            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-[var(--ink-tertiary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)] transition-colors cursor-pointer"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Action Toolbar (Top) */}
        <div className="px-6 py-2.5 border-b border-[var(--border-subtle)] bg-[var(--surface-default)] flex items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              onClick={() => handleSaveInternal(false)}
              disabled={isSubmitting}
              className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold gap-1.5 h-8 px-4 rounded-lg shadow-2xs"
            >
              {isSubmitting ? <Loader2 size={13} className="animate-spin" /> : <Save size={13} />}
              Save
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => handleSaveInternal(true)}
              disabled={isSubmitting}
              className="gap-1.5 h-8 px-3 rounded-lg border-[var(--border-subtle)]"
            >
              <Plus size={13} />
              Save and New
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={onClose}
              className="h-8 px-3 text-[var(--ink-tertiary)] hover:text-[var(--ink-primary)]"
            >
              Cancel
            </Button>
          </div>

          <button
            type="button"
            onClick={handleClearAll}
            className="text-[11px] text-[var(--ink-tertiary)] hover:text-red-600 transition-colors flex items-center gap-1 cursor-pointer"
          >
            <RotateCcw size={12} />
            Clear All
          </button>
        </div>

        {/* Scrollable Form Content Body */}
        <div className="flex-1 overflow-y-auto p-6">
          {renderFormBody()}
        </div>

        {/* Footer Bar */}
        <div className="px-6 py-3.5 border-t border-[var(--border-subtle)] bg-[var(--canvas-subtle)] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Button
              onClick={() => handleSaveInternal(false)}
              disabled={isSubmitting}
              className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold gap-1.5 h-9 px-5 rounded-lg shadow-2xs"
            >
              {isSubmitting ? <Loader2 size={14} className="animate-spin" /> : <CheckCircle2 size={14} />}
              Save {entityType}
            </Button>
            <Button
              variant="outline"
              onClick={() => handleSaveInternal(true)}
              disabled={isSubmitting}
              className="gap-1.5 h-9 px-4 rounded-lg border-[var(--border-subtle)]"
            >
              <Plus size={14} />
              Save and New
            </Button>
            <Button
              variant="ghost"
              onClick={onClose}
              className="h-9 px-4 text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
            >
              Cancel
            </Button>
          </div>

          <div className="text-right hidden sm:block">
            <span className="text-[11px] text-[var(--ink-tertiary)]">
              Press Esc or Cancel to close without saving
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

export function ComprehensiveEntityFormPage(
  props: Omit<ComprehensiveEntityModalProps, "isOpen" | "renderMode">
) {
  return <ComprehensiveEntityModal {...props} isOpen={true} renderMode="page" />;
}
