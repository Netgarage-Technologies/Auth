export { getAccessToken, clearAuthToken } from "./auth-token";
export * from "./domains/stock";
import {createStockApi} from "./domains/stock";
import type {StockLineLimit} from "./domains/stock";
export * from "./domains/approvals";
import type {ApprovalPolicy,ApprovalTrace,ApprovalOptions,ApprovalManagement,ApprovalProviderState,ApprovalPublication} from "./domains/approvals";
export * from "./domains/crm";
export * from "./domains/mail";
export * from "./domains/custom-objects";
import { createCustomObjectsApi } from "./domains/custom-objects";
import { crmApi } from "./domains/crm";
import { mailApi } from "./domains/mail";
import type { ForecastOpportunityItem } from "./domains/crm";


export { API_BASE_URL, fetchWithAuth } from "./transport";
import { API_BASE_URL, fetchWithAuth } from "./transport";

export const customObjects = createCustomObjectsApi(fetchWithAuth);

// Strongly Typed Models

export interface TeamInvitation {
  id: string; email: string; first_name: string; last_name: string; role_ids: string[];
  status: "PENDING" | "EXPIRED" | "ACCEPTED" | "REVOKED";
  delivery_status: "PENDING" | "SENT" | "FAILED"; expires_at: string; created_at: string;
}
export interface InvitationPreview { email: string; first_name: string; workspace: string; expires_at: string }
async function teamRequest<T>(path: string, options: RequestInit = {}, tenantId?: string): Promise<T> {
  const response = await fetchWithAuth(path, options, tenantId);
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || data.details || "Team operation failed");
  return data as T;
}

export interface PlatformHealth {
  status: string;
  service: string;
  databases?: {
    platform_db: string;
    tenant_db: string;
  };
  active_tenant_id?: string;
}

export interface ApplicationResponse {
  id: string;
  name: string;
  slug: string;
  icon: string;
  url: string;
  enabled: boolean;
  requires_subscription: boolean;
}

export interface AuditLogItem {
  id: string;
  tenant_id?: string;
  user_id?: string;
  event_type: string;
  resource: string;
  details?: any;
  created_at: string;
}

export type BillingPlan = PlatformPlan;

export interface FeatureFlag {
  id: string;
  key: string;
  description: string;
  enabled: boolean;
  percentage_rollout?: number;
}

export interface WorkflowItem {
  id: string;
  name: string;
  description: string;
  status: string;
  last_run?: string;
}

export interface WorkflowExecutionRun {
  id: string;
  workflow_id: string;
  status: "PENDING" | "RUNNING" | "COMPLETED" | "FAILED";
  trigger_source: string;
  logs?: any;
  error_message?: string;
  started_at: string;
  completed_at?: string;
}

export interface Branch {
  id: string;
  code: string;
  name: string;
  region?: string;
  created_at: string;
}

export interface Department {
  id: string;
  name: string;
  code: string;
  created_at: string;
}

export interface Team {
  id: string;
  department_id?: string;
  name: string;
  created_at: string;
}

export interface UserRoleInfo {
  id: string;
  name: string;
}

export interface User {
  id: string;
  tenant_id: string;
  email: string;
  first_name: string;
  last_name: string;
  status: string;
  branch_id?: string;
  department_id?: string;
  team_id?: string;
  roles?: UserRoleInfo[];
  created_at: string;
}

export interface Role {
  id: string;
  name: string;
  description?: string;
  is_system: boolean;
}

export interface Permission {
  id: string;
  code: string;
  module: string;
  description?: string;
}

export interface RolePermission {
  permission_id: string;
  code: string;
  module: string;
  description?: string;
  access_scope: string;
}

// Super Admin & Platform Control Plane Models

export interface PlatformPlan {
  id: string;
  code: string;
  name: string;
  price_cents: number;
  currency: string;
  billing_interval: string;
  features: string[];
  max_users: number;
  max_storage_gb: number;
  is_active: boolean;
  is_popular: boolean;
  display_order: number;
  created_at: string;
  updated_at: string;
}

export interface PlatformAppCatalogItem {
  id: string;
  app_id: string;
  name: string;
  slug: string;
  category: string;
  description: string;
  icon: string;
  gradient: string;
  url: string;
  status: "active" | "coming-soon";
  badge?: string | null;
  requires_subscription: boolean;
  display_order: number;
  is_visible: boolean;
  created_at: string;
  updated_at: string;
}

export interface ContentBannerItem {
  id: string;
  slug: string;
  title: string;
  subtitle?: string | null;
  badge_text?: string | null;
  cta_text?: string | null;
  cta_url?: string | null;
  variant: string;
  is_active: boolean;
  config?: any;
  created_at: string;
  updated_at: string;
}

export interface PlatformNotificationItem {
  id: string;
  target_type: "ALL" | "PLAN" | "TENANT";
  target_id?: string | null;
  title: string;
  message: string;
  level: "INFO" | "WARNING" | "CRITICAL" | "MAINTENANCE" | "UPDATE";
  action_label?: string | null;
  action_url?: string | null;
  expires_at?: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface DataViewRecord {
  id: string;
  tenant_id: string;
  teamspace_id?: string | null;
  user_id?: string | null;
  storage_key: string;
  name: string;
  view_type: "table" | "kanban" | "chart" | "timeline" | "grid" | "tile" | string;
  config: Record<string, any>;
  is_default: boolean;
  is_shared: boolean;
  created_at: string;
  updated_at: string;
}

export interface CreateDataViewRequest {
  storage_key: string;
  name: string;
  view_type: string;
  teamspace_id?: string | null;
  config?: Record<string, any>;
  is_default?: boolean;
  is_shared?: boolean;
}

export interface UpdateDataViewRequest {
  name?: string;
  view_type?: string;
  config?: Record<string, any>;
  is_default?: boolean;
  is_shared?: boolean;
}

export interface BuilderSite {
  id: string;
  tenant_id: string;
  name: string;
  slug: string;
  subdomain?: string | null;
  custom_domain?: string | null;
  status: "draft" | "published" | "archived";
  theme_settings: Record<string, any>;
  seo_settings: Record<string, any>;
  created_by?: string | null;
  created_at: string;
  updated_at: string;
}

export interface BuilderPage {
  id: string;
  tenant_id: string;
  site_id: string;
  title: string;
  slug: string;
  is_homepage: boolean;
  content: any[];
  seo: Record<string, any>;
  status: "draft" | "published";
  created_at: string;
  updated_at: string;
}

export interface BuilderSubmission {
  id: string;
  tenant_id: string;
  site_id: string;
  page_id?: string | null;
  form_id: string;
  form_name: string;
  data: Record<string, any>;
  crm_lead_id?: string | null;
  ip_address?: string | null;
  user_agent?: string | null;
  created_at: string;
}

export interface PublicFormSubmitPayload {
  form_name?: string;
  page_id?: string;
  first_name: string;
  last_name: string;
  email?: string;
  phone?: string;
  company_name?: string;
  title?: string;
  notes?: string;
  lead_status?: string;
  lead_score?: number;
  custom_fields?: Record<string, any>;
  raw_data?: Record<string, any>;
}

async function purchasingRequest<T>(suffix: string, tenantId?: string, method = "GET", data?: unknown): Promise<T> {
  const response = await fetchWithAuth(`/api/v1/inventory/purchase-orders${suffix}`,
    { method, ...(data !== undefined && { body: JSON.stringify(data) }) }, tenantId);
  if (!response.ok) {
    const failure = await response.json().catch(() => null);
    const message = typeof failure?.details === "string" ? failure.details : failure?.error;
    throw new Error(typeof message === "string" ? message : `Purchasing request failed (${response.status})`);
  }
  return response.json();
}

export const api = {
  ...createStockApi(fetchWithAuth),
  ...crmApi,
  // Website Builder
  builder: {
    listSites: async (tenantId?: string | null): Promise<{ items: BuilderSite[]; total: number }> => {
      try {
        const res = await fetchWithAuth("/api/v1/builder/sites", {}, tenantId);
        if (res.ok) return res.json();
      } catch (err) {
        console.warn("Falling back to local sites cache", err);
      }
      if (typeof window !== "undefined") {
        const raw = localStorage.getItem(`builder_sites_${tenantId || "default"}`);
        if (raw) return JSON.parse(raw);
      }
      return { items: [], total: 0 };
    },
    getSite: async (id: string, tenantId?: string | null): Promise<BuilderSite> => {
      const res = await fetchWithAuth(`/api/v1/builder/sites/${id}`, {}, tenantId);
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.details || err.error || "Failed to fetch site");
      }
      return res.json();
    },
    createSite: async (data: Partial<BuilderSite>, tenantId?: string | null): Promise<BuilderSite> => {
      const res = await fetchWithAuth("/api/v1/builder/sites", {
        method: "POST",
        body: JSON.stringify(data),
      }, tenantId);
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.details || err.error || "Failed to create site");
      }
      return res.json();
    },
    updateSite: async (id: string, data: Partial<BuilderSite>, tenantId?: string | null): Promise<BuilderSite> => {
      const res = await fetchWithAuth(`/api/v1/builder/sites/${id}`, {
        method: "PUT",
        body: JSON.stringify(data),
      }, tenantId);
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.details || err.error || "Failed to update site");
      }
      return res.json();
    },
    deleteSite: async (id: string, tenantId?: string | null): Promise<boolean> => {
      const res = await fetchWithAuth(`/api/v1/builder/sites/${id}`, {
        method: "DELETE",
      }, tenantId);
      return res.ok;
    },
    publishSite: async (id: string, tenantId?: string | null): Promise<BuilderSite> => {
      const res = await fetchWithAuth(`/api/v1/builder/sites/${id}/publish`, {
        method: "POST",
      }, tenantId);
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.details || err.error || "Failed to publish site");
      }
      return res.json();
    },
    listPages: async (siteId: string, tenantId?: string | null): Promise<BuilderPage[]> => {
      try {
        const res = await fetchWithAuth(`/api/v1/builder/sites/${siteId}/pages`, {}, tenantId);
        if (res.ok) return res.json();
      } catch (err) {
        console.warn("Falling back to local pages cache", err);
      }
      return [];
    },
    getPage: async (siteId: string, pageId: string, tenantId?: string | null): Promise<BuilderPage> => {
      const res = await fetchWithAuth(`/api/v1/builder/sites/${siteId}/pages/${pageId}`, {}, tenantId);
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.details || err.error || "Failed to fetch page");
      }
      return res.json();
    },
    createPage: async (siteId: string, data: Partial<BuilderPage>, tenantId?: string | null): Promise<BuilderPage> => {
      const res = await fetchWithAuth(`/api/v1/builder/sites/${siteId}/pages`, {
        method: "POST",
        body: JSON.stringify(data),
      }, tenantId);
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.details || err.error || "Failed to create page");
      }
      return res.json();
    },
    updatePage: async (siteId: string, pageId: string, data: Partial<BuilderPage>, tenantId?: string | null): Promise<BuilderPage> => {
      const res = await fetchWithAuth(`/api/v1/builder/sites/${siteId}/pages/${pageId}`, {
        method: "PUT",
        body: JSON.stringify(data),
      }, tenantId);
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.details || err.error || "Failed to update page");
      }
      return res.json();
    },
    deletePage: async (siteId: string, pageId: string, tenantId?: string | null): Promise<boolean> => {
      const res = await fetchWithAuth(`/api/v1/builder/sites/${siteId}/pages/${pageId}`, {
        method: "DELETE",
      }, tenantId);
      return res.ok;
    },
    listSubmissions: async (siteId: string, tenantId?: string | null): Promise<{ items: BuilderSubmission[]; total: number }> => {
      const res = await fetchWithAuth(`/api/v1/builder/sites/${siteId}/submissions`, {}, tenantId);
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.details || err.error || "Failed to fetch submissions");
      }
      return res.json();
    },
    submitPublicForm: async (siteId: string, formId: string, data: PublicFormSubmitPayload): Promise<{ success: boolean; submission_id: string; crm_lead_id?: string; message: string }> => {
      const res = await fetch(`${API_BASE_URL}/api/v1/public/builder/sites/${siteId}/forms/${formId}/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.details || err.error || "Failed to submit form");
      }
      return res.json();
    }
  },
  // Data Views
  listDataViews: async (
    storageKey: string,
    teamspaceId?: string | null,
    tenantId?: string | null
  ): Promise<{ items: DataViewRecord[]; total: number }> => {
    if (storageKey === "inventory_purchase_orders") {
      const res = await fetchWithAuth("/api/v1/inventory/purchase-orders/views?storage_key=inventory_purchase_orders", {}, tenantId);
      if (!res.ok) throw new Error("Failed to load Purchasing views");
      return res.json();
    }
    const params = new URLSearchParams();
    params.set("storage_key", storageKey);
    if (teamspaceId) params.set("teamspace_id", teamspaceId);

    try {
      const res = await fetchWithAuth(`/api/v1/platform/views?${params.toString()}`, {}, tenantId);
      if (res.ok) return res.json();
    } catch {
      // Fallback
    }

    if (typeof window !== "undefined") {
      try {
        const raw = localStorage.getItem(`custom_views_${tenantId || "default"}_${storageKey}`);
        if (raw) {
          const parsed = JSON.parse(raw);
          return { items: parsed, total: parsed.length };
        }
      } catch {}
    }
    return { items: [], total: 0 };
  },

  getDataView: async (id: string, tenantId?: string | null): Promise<DataViewRecord> => {
    const res = await fetchWithAuth(`/api/v1/platform/views/${id}`, {}, tenantId);
    if (!res.ok) throw new Error("Failed to fetch data view");
    return res.json();
  },

  createDataView: async (
    data: CreateDataViewRequest,
    tenantId?: string | null
  ): Promise<DataViewRecord> => {
    if (data.storage_key === "inventory_purchase_orders") {
      const res = await fetchWithAuth("/api/v1/inventory/purchase-orders/views",
        { method: "POST", body: JSON.stringify(data) }, tenantId);
      if (!res.ok) throw new Error("Failed to save Purchasing view");
      return res.json();
    }
    try {
      const res = await fetchWithAuth(
        "/api/v1/platform/views",
        {
          method: "POST",
          body: JSON.stringify(data),
        },
        tenantId
      );
      if (res.ok) return res.json();
    } catch {
      // Fallback
    }

    // Fallback: LocalStorage mock if backend fails
    if (typeof window !== "undefined") {
      try {
        const key = `custom_views_${tenantId || "default"}_${data.storage_key}`;
        const raw = localStorage.getItem(key);
        const list: DataViewRecord[] = raw ? JSON.parse(raw) : [];

        if (data.is_default) {
          list.forEach((v) => (v.is_default = false));
        }

        const newView: DataViewRecord = {
          id: `local-${Date.now()}`,
          tenant_id: tenantId || "default",
          teamspace_id: data.teamspace_id || null,
          user_id: "current-user",
          storage_key: data.storage_key,
          name: data.name,
          view_type: data.view_type || "table",
          config: data.config || {},
          is_default: !!data.is_default,
          is_shared: !!data.is_shared,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        };

        list.push(newView);
        localStorage.setItem(key, JSON.stringify(list));
        return newView;
      } catch {}
    }

    throw new Error("Failed to create data view");
  },

  updateDataView: async (
    id: string,
    data: UpdateDataViewRequest,
    tenantId?: string | null,
    storageKey?: string
  ): Promise<DataViewRecord> => {
    if (storageKey === "inventory_purchase_orders") {
      const res = await fetchWithAuth(`/api/v1/inventory/purchase-orders/views/${id}`,
        { method: "PUT", body: JSON.stringify(data) }, tenantId);
      if (!res.ok) throw new Error("Failed to update Purchasing view");
      return res.json();
    }
    try {
      const res = await fetchWithAuth(
        `/api/v1/platform/views/${id}`,
        {
          method: "PUT",
          body: JSON.stringify(data),
        },
        tenantId
      );
      if (res.ok) return res.json();
    } catch {
      // Fallback
    }

    if (typeof window !== "undefined") {
      try {
        for (let i = 0; i < localStorage.length; i++) {
          const k = localStorage.key(i);
          if (k && k.startsWith("custom_views_")) {
            const raw = localStorage.getItem(k);
            if (raw) {
              const list: DataViewRecord[] = JSON.parse(raw);
              const idx = list.findIndex((v) => v.id === id);
              if (idx !== -1) {
                if (data.name) list[idx].name = data.name;
                if (data.view_type) list[idx].view_type = data.view_type;
                if (data.config) list[idx].config = data.config;
                if (data.is_default !== undefined) {
                  if (data.is_default) list.forEach((v) => (v.is_default = false));
                  list[idx].is_default = data.is_default;
                }
                list[idx].updated_at = new Date().toISOString();
                localStorage.setItem(k, JSON.stringify(list));
                return list[idx];
              }
            }
          }
        }
      } catch {}
    }

    throw new Error("Failed to update data view");
  },

  deleteDataView: async (id: string, storageKey?: string, tenantId?: string | null): Promise<void> => {
    if (storageKey === "inventory_purchase_orders") {
      const res = await fetchWithAuth(`/api/v1/inventory/purchase-orders/views/${id}`, { method: "DELETE" }, tenantId);
      if (!res.ok) throw new Error("Failed to delete Purchasing view");
      return;
    }
    try {
      await fetchWithAuth(
        `/api/v1/platform/views/${id}`,
        {
          method: "DELETE",
        },
        tenantId
      );
    } catch {
      // Fallback
    }

    if (typeof window !== "undefined") {
      try {
        for (let i = 0; i < localStorage.length; i++) {
          const k = localStorage.key(i);
          if (k && k.startsWith("custom_views_")) {
            const raw = localStorage.getItem(k);
            if (raw) {
              const list: DataViewRecord[] = JSON.parse(raw);
              const filtered = list.filter((v) => v.id !== id);
              if (filtered.length !== list.length) {
                localStorage.setItem(k, JSON.stringify(filtered));
              }
            }
          }
        }
      } catch {}
    }
  },

  // User Preferences (stored in data_views with storage_key="user_preferences", is_shared=false)
  // Falls back to localStorage on network failure so the UI is never blocked.
  getUserPreference: async (
    prefKey: string,
    tenantId?: string | null
  ): Promise<unknown | null> => {
    const LS_KEY = `netgarage_user_pref_${tenantId || "default"}_${prefKey}`;
    try {
      const res = await fetchWithAuth(
        `/api/v1/platform/views?storage_key=user_preferences`,
        {},
        tenantId
      );
      if (res.ok) {
        const data: { items: DataViewRecord[] } = await res.json();
        const record = data.items.find((v) => !v.is_shared);
        if (record && record.config && prefKey in record.config) {
          return record.config[prefKey];
        }
        return null;
      }
    } catch {
      // fall through to localStorage
    }
    // localStorage fallback
    if (typeof window !== "undefined") {
      try {
        const raw = localStorage.getItem(LS_KEY);
        if (raw !== null) return JSON.parse(raw);
      } catch {}
    }
    return null;
  },

  setUserPreference: async (
    prefKey: string,
    value: unknown,
    tenantId?: string | null
  ): Promise<void> => {
    const LS_KEY = `netgarage_user_pref_${tenantId || "default"}_${prefKey}`;
    // Optimistically write to localStorage so UI updates immediately
    if (typeof window !== "undefined") {
      try {
        localStorage.setItem(LS_KEY, JSON.stringify(value));
      } catch {}
    }
    try {
      // Try to find an existing user_preferences record for this user
      const listRes = await fetchWithAuth(
        `/api/v1/platform/views?storage_key=user_preferences`,
        {},
        tenantId
      );
      if (listRes.ok) {
        const data: { items: DataViewRecord[] } = await listRes.json();
        const existing = data.items.find((v) => !v.is_shared);
        if (existing) {
          // Merge the single key into the existing config
          const updateRes = await fetchWithAuth(
            `/api/v1/platform/views/${existing.id}`,
            {
              method: "PUT",
              body: JSON.stringify({
                config: { ...existing.config, [prefKey]: value },
              }),
            },
            tenantId
          );
          if (!updateRes.ok) throw new Error(`Preference update failed (${updateRes.status})`);
        } else {
          // Create a new private preferences record for this user
          const createRes = await fetchWithAuth(
            "/api/v1/platform/views",
            {
              method: "POST",
              body: JSON.stringify({
                storage_key: "user_preferences",
                name: "User Preferences",
                view_type: "preferences",
                is_shared: false,
                config: { [prefKey]: value },
              }),
            },
            tenantId
          );
          if (!createRes.ok) throw new Error(`Preference creation failed (${createRes.status})`);
        }
      } else {
        throw new Error(`Preference lookup failed (${listRes.status})`);
      }
    } catch (error) {
      console.warn("Preference is available on this device but could not be synced", error);
    }
  },


  getHealth: async (): Promise<PlatformHealth> => {
    const res = await fetchWithAuth("/health");
    if (!res.ok) throw new Error("Health check failed");
    return res.json();
  },

  // App Registry
  getApps: async (): Promise<ApplicationResponse[]> => {
    const res = await fetchWithAuth("/api/v1/platform/apps");
    if (!res.ok) throw new Error("Failed to fetch apps");
    return res.json();
  },

  // Audit Logs
  getAuditLogs: async (tenantId?: string | null): Promise<AuditLogItem[]> => {
    const res = await fetchWithAuth("/api/v1/platform/audit", {}, tenantId);
    if (!res.ok) throw new Error("Failed to fetch audit logs");
    return res.json();
  },

  // Billing
  getBillingPlans: async (): Promise<BillingPlan[]> => {
    const res = await fetchWithAuth("/api/v1/platform/billing/plans");
    if (!res.ok) throw new Error("Failed to fetch billing plans");
    return res.json();
  },

  getSubscription: async (tenantId?: string | null) => {
    const res = await fetchWithAuth("/api/v1/platform/billing/subscription", {}, tenantId);
    if (!res.ok) throw new Error("Failed to fetch subscription");
    return res.json();
  },

  updateSubscription: async (tier: string, tenantId?: string | null) => {
    const res = await fetchWithAuth("/api/v1/platform/billing/subscription", {
      method: "POST",
      body: JSON.stringify({ tier }),
    }, tenantId);
    if (!res.ok) throw new Error("Failed to update subscription");
    return res.json();
  },

  // Feature Flags
  getFeatureFlags: async (): Promise<FeatureFlag[]> => {
    const res = await fetchWithAuth("/api/v1/platform/flags");
    if (!res.ok) throw new Error("Failed to fetch feature flags");
    return res.json();
  },

  // Workflows
  getWorkflows: async (tenantId?: string): Promise<WorkflowItem[]> => {
    const res = await fetchWithAuth("/api/v1/platform/workflows", {}, tenantId);
    if (!res.ok) throw new Error("Failed to fetch workflows");
    return res.json();
  },

  createWorkflow: async (
    data: {
      name: string;
      description?: string;
      trigger_type: string;
      trigger_config?: any;
      steps?: Array<{
        step_order: number;
        step_type: string;
        config: any;
      }>;
    },
    tenantId?: string
  ) => {
    const res = await fetchWithAuth(
      "/api/v1/platform/workflows",
      {
        method: "POST",
        body: JSON.stringify(data),
      },
      tenantId
    );
    if (!res.ok) throw new Error("Failed to create workflow");
    return res.json();
  },

  executeWorkflow: async (workflow_id: string, payload: any = {}, tenantId?: string) => {
    const res = await fetchWithAuth(
      "/api/v1/platform/workflows/execute",
      {
        method: "POST",
        body: JSON.stringify({ workflow_id, payload }),
      },
      tenantId
    );
    if (!res.ok) throw new Error("Failed to execute workflow");
    return res.json();
  },

  getWorkflowRuns: async (workflow_id: string, tenantId?: string): Promise<WorkflowExecutionRun[]> => {
    const res = await fetchWithAuth(`/api/v1/platform/workflows/${workflow_id}/runs`, {}, tenantId);
    if (!res.ok) throw new Error("Failed to fetch workflow execution runs");
    return res.json();
  },

  // Organization
  getBranches: async (tenantId?: string): Promise<Branch[]> => {
    const res = await fetchWithAuth("/api/v1/org/branches", {}, tenantId);
    if (!res.ok) throw new Error("Failed to fetch branches");
    return res.json();
  },

  createBranch: async (data: { code: string; name: string; region?: string; parent_branch_id?: string }, tenantId?: string) => {
    const res = await fetchWithAuth(
      "/api/v1/org/branches",
      {
        method: "POST",
        body: JSON.stringify(data),
      },
      tenantId
    );
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.details || err.error || "Failed to create branch");
    }
    return res.json();
  },

  getDepartments: async (tenantId?: string): Promise<Department[]> => {
    const res = await fetchWithAuth("/api/v1/org/departments", {}, tenantId);
    if (!res.ok) throw new Error("Failed to fetch departments");
    return res.json();
  },

  createDepartment: async (data: { name: string; branch_id?: string }, tenantId?: string) => {
    const payload = {
      ...data,
      branch_id: data.branch_id || undefined,
    };
    const res = await fetchWithAuth(
      "/api/v1/org/departments",
      {
        method: "POST",
        body: JSON.stringify(payload),
      },
      tenantId
    );
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.details || err.error || "Failed to create department");
    }
    return res.json();
  },

  getTeams: async (tenantId?: string): Promise<Team[]> => {
    const res = await fetchWithAuth("/api/v1/org/teams", {}, tenantId);
    if (!res.ok) throw new Error("Failed to fetch teams");
    return res.json();
  },

  createTeam: async (data: { name: string; department_id?: string; lead_user_id?: string }, tenantId?: string) => {
    const payload = {
      ...data,
      department_id: data.department_id || undefined,
      lead_user_id: data.lead_user_id || undefined,
    };
    const res = await fetchWithAuth(
      "/api/v1/org/teams",
      {
        method: "POST",
        body: JSON.stringify(payload),
      },
      tenantId
    );
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.details || err.error || "Failed to create team");
    }
    return res.json();
  },

  getInvitations: (tenantId?: string) => teamRequest<TeamInvitation[]>("/api/v1/org/invitations", {}, tenantId),
  inviteMember: (data: {email: string; first_name: string; last_name: string; role_ids: string[]}, tenantId?: string) =>
    teamRequest<{id: string}>("/api/v1/org/invitations", {method: "POST", body: JSON.stringify(data)}, tenantId),
  resendInvitation: (id: string, tenantId?: string) => teamRequest(`/api/v1/org/invitations/${id}/resend`, {method: "POST"}, tenantId),
  revokeInvitation: (id: string, tenantId?: string) => teamRequest(`/api/v1/org/invitations/${id}`, {method: "DELETE"}, tenantId),
  previewInvitation: async (token: string): Promise<InvitationPreview> => {
    const response = await fetch(`${API_BASE_URL}/api/v1/auth/invitation?token=${encodeURIComponent(token)}`, {cache: "no-store", referrerPolicy: "no-referrer", signal: AbortSignal.timeout(10000)});
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Invitation unavailable");
    return data;
  },
  acceptInvitation: (token: string) => teamRequest<{tenant_id: string; user_id: string}>("/api/v1/auth/accept-invitation", {method: "POST", body: JSON.stringify({token})}),
  removeMember: (id: string, tenantId?: string) => teamRequest(`/api/v1/org/users/${id}`, {method: "DELETE"}, tenantId),

  getUsers: async (tenantId?: string): Promise<User[]> => {
    const res = await fetchWithAuth("/api/v1/org/users", {}, tenantId);
    if (!res.ok) throw new Error("Failed to fetch users");
    return res.json();
  },

  createUser: async (data: any, tenantId?: string) => {
    const payload = {
      ...data,
      branch_id: data.branch_id || undefined,
      department_id: data.department_id || undefined,
      team_id: data.team_id || undefined,
    };
    const res = await fetchWithAuth(
      "/api/v1/org/users",
      {
        method: "POST",
        body: JSON.stringify(payload),
      },
      tenantId
    );
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.details || err.error || "Failed to create user");
    }
    return res.json();
  },

  getRoles: async (tenantId?: string): Promise<Role[]> => {
    const res = await fetchWithAuth("/api/v1/org/roles", {}, tenantId);
    if (!res.ok) throw new Error("Failed to fetch roles");
    return res.json();
  },

  getPermissions: async (tenantId?: string): Promise<Permission[]> => {
    const res = await fetchWithAuth("/api/v1/org/permissions", {}, tenantId);
    if (!res.ok) throw new Error("Failed to fetch permissions");
    return res.json();
  },

  createRole: async (
    payload: { name: string; description?: string },
    tenantId?: string
  ): Promise<Role> => {
    const res = await fetchWithAuth("/api/v1/org/roles", { method: "POST", body: JSON.stringify(payload) }, tenantId);
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.details || err.error || "Failed to create role");
    }
    return res.json();
  },

  updateRole: async (
    roleId: string,
    payload: { name: string; description?: string },
    tenantId?: string
  ): Promise<Role> => {
    const res = await fetchWithAuth(`/api/v1/org/roles/${roleId}`, { method: "PUT", body: JSON.stringify(payload) }, tenantId);
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.details || err.error || "Failed to update role");
    }
    return res.json();
  },

  deleteRole: async (roleId: string, tenantId?: string): Promise<void> => {
    const res = await fetchWithAuth(`/api/v1/org/roles/${roleId}`, { method: "DELETE" }, tenantId);
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.details || err.error || "Failed to delete role");
    }
  },

  getRolePermissions: async (roleId: string, tenantId?: string): Promise<RolePermission[]> => {
    const res = await fetchWithAuth(`/api/v1/org/roles/${roleId}/permissions`, {}, tenantId);
    if (!res.ok) throw new Error("Failed to fetch role permissions");
    return res.json();
  },

  assignRolePermissions: async (
    roleId: string,
    permissions: { permission_id: string; access_scope: string }[],
    tenantId?: string
  ): Promise<void> => {
    const res = await fetchWithAuth(
      `/api/v1/org/roles/${roleId}/permissions`,
      { method: "POST", body: JSON.stringify({ permissions }) },
      tenantId
    );
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.details || err.error || "Failed to assign permissions");
    }
    if (typeof window !== "undefined") window.dispatchEvent(new Event("netgarage-workspace-change"));
  },

  assignUserRole: async (userId: string, roleId: string, tenantId?: string): Promise<void> => {
    const res = await fetchWithAuth(
      `/api/v1/org/users/${userId}/roles`,
      { method: "POST", body: JSON.stringify({ role_id: roleId }) },
      tenantId
    );
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.details || err.error || "Failed to assign role to user");
    }
    if (typeof window !== "undefined") window.dispatchEvent(new Event("netgarage-workspace-change"));
  },

  removeUserRole: async (userId: string, roleId: string, tenantId?: string): Promise<void> => {
    const res = await fetchWithAuth(
      `/api/v1/org/users/${userId}/roles/${roleId}`,
      { method: "DELETE" },
      tenantId
    );
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.details || err.error || "Failed to remove role from user");
    }
    if (typeof window !== "undefined") window.dispatchEvent(new Event("netgarage-workspace-change"));
  },

  // Tenant Onboarding & User Registration
  registerTenant: async (payload: {
    name: string;
    slug: string;
    domain?: string;
    admin_email: string;
    admin_password?: string;
    admin_first_name: string;
    admin_last_name: string;
    branch_name: string;
    city?: string;
    country?: string;
  }) => {
    const res = await fetchWithAuth("/api/v1/platform/tenants", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.details || data.error || "Tenant registration failed");
    }
    return data;
  },

  // Lookup Active Tenant Context for User / Platform
  lookupTenant: async (email?: string) => {
    try {
      const path = `/api/v1/platform/tenants/lookup${email ? `?email=${encodeURIComponent(email)}` : ""}`;
      const res = await fetchWithAuth(path);
      if (!res.ok) return null;
      return await res.json();
    } catch {
      return null;
    }
  },

  // Real-time Global Email Availability Check
  checkEmail: async (email: string): Promise<{ available: boolean; exists: boolean }> => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/v1/auth/check-email?email=${encodeURIComponent(email)}`);
      if (!res.ok) return { available: false, exists: false };
      return await res.json();
    } catch {
      return { available: true, exists: false };
    }
  },

  // ==========================================
  // Public Platform Endpoints
  // ==========================================

  getPlatformPlans: async (): Promise<PlatformPlan[]> => {
    const res = await fetch(`${API_BASE_URL}/api/v1/platform/plans`);
    if (!res.ok) throw new Error("Failed to fetch platform plans");
    return res.json();
  },

  getPlatformApps: async (): Promise<PlatformAppCatalogItem[]> => {
    const res = await fetch(`${API_BASE_URL}/api/v1/platform/apps`);
    if (!res.ok) throw new Error("Failed to fetch platform apps");
    return res.json();
  },

  getPlatformBanners: async (): Promise<ContentBannerItem[]> => {
    const res = await fetch(`${API_BASE_URL}/api/v1/platform/banners`);
    if (!res.ok) throw new Error("Failed to fetch platform banners");
    return res.json();
  },

  getPlatformBannerBySlug: async (slug: string): Promise<ContentBannerItem | null> => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/v1/platform/banners/${slug}`);
      if (!res.ok) return null;
      return res.json();
    } catch {
      return null;
    }
  },

  getUserNotifications: async (tenantId?: string): Promise<PlatformNotificationItem[]> => {
    const res = await fetchWithAuth("/api/v1/platform/notifications", {}, tenantId);
    if (!res.ok) return [];
    return res.json();
  },

  // ==========================================
  // Super Admin Control Plane Endpoints
  // ==========================================

  // Plans Management
  getAdminPlans: async (): Promise<PlatformPlan[]> => {
    const res = await fetchWithAuth("/api/v1/platform/admin/plans");
    if (!res.ok) throw new Error("Failed to fetch admin plans");
    return res.json();
  },

  createAdminPlan: async (payload: Partial<PlatformPlan>): Promise<PlatformPlan> => {
    const res = await fetchWithAuth("/api/v1/platform/admin/plans", {
      method: "POST",
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || "Failed to create plan");
    }
    return res.json();
  },

  updateAdminPlan: async (id: string, payload: Partial<PlatformPlan>): Promise<PlatformPlan> => {
    const res = await fetchWithAuth(`/api/v1/platform/admin/plans/${id}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || "Failed to update plan");
    }
    return res.json();
  },

  deleteAdminPlan: async (id: string) => {
    const res = await fetchWithAuth(`/api/v1/platform/admin/plans/${id}`, {
      method: "DELETE",
    });
    if (!res.ok) throw new Error("Failed to delete plan");
    return res.json();
  },

  // Apps Catalogue Management
  getAdminApps: async (): Promise<PlatformAppCatalogItem[]> => {
    const res = await fetchWithAuth("/api/v1/platform/admin/apps");
    if (!res.ok) throw new Error("Failed to fetch admin apps catalog");
    return res.json();
  },

  createAdminApp: async (payload: Partial<PlatformAppCatalogItem>): Promise<PlatformAppCatalogItem> => {
    const res = await fetchWithAuth("/api/v1/platform/admin/apps", {
      method: "POST",
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || "Failed to create app");
    }
    return res.json();
  },

  updateAdminApp: async (id: string, payload: Partial<PlatformAppCatalogItem>): Promise<PlatformAppCatalogItem> => {
    const res = await fetchWithAuth(`/api/v1/platform/admin/apps/${id}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || "Failed to update app");
    }
    return res.json();
  },

  deleteAdminApp: async (id: string) => {
    const res = await fetchWithAuth(`/api/v1/platform/admin/apps/${id}`, {
      method: "DELETE",
    });
    if (!res.ok) throw new Error("Failed to delete app");
    return res.json();
  },

  // Banners & Content Management
  getAdminBanners: async (): Promise<ContentBannerItem[]> => {
    const res = await fetchWithAuth("/api/v1/platform/admin/banners");
    if (!res.ok) throw new Error("Failed to fetch admin banners");
    return res.json();
  },

  updateAdminBanner: async (id: string, payload: Partial<ContentBannerItem>): Promise<ContentBannerItem> => {
    const res = await fetchWithAuth(`/api/v1/platform/admin/banners/${id}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || "Failed to update banner");
    }
    return res.json();
  },

  // Broadcast Notifications Management
  getAdminNotifications: async (): Promise<PlatformNotificationItem[]> => {
    const res = await fetchWithAuth("/api/v1/platform/admin/notifications");
    if (!res.ok) throw new Error("Failed to fetch admin notifications");
    return res.json();
  },

  createBroadcastNotification: async (payload: {
    target_type?: "ALL" | "PLAN" | "TENANT";
    target_id?: string;
    title: string;
    message: string;
    level?: "INFO" | "WARNING" | "CRITICAL" | "MAINTENANCE" | "UPDATE";
    action_label?: string;
    action_url?: string;
    expires_at?: string;
  }): Promise<PlatformNotificationItem> => {
    const res = await fetchWithAuth("/api/v1/platform/admin/notifications", {
      method: "POST",
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || "Failed to create broadcast notification");
    }
    return res.json();
  },

  deleteAdminNotification: async (id: string) => {
    const res = await fetchWithAuth(`/api/v1/platform/admin/notifications/${id}`, {
      method: "DELETE",
    });
    if (!res.ok) throw new Error("Failed to deactivate notification");
    return res.json();
  },

  // Tenants Management
  getAdminTenants: async (): Promise<PlatformTenantItem[]> => {
    const res = await fetchWithAuth("/api/v1/platform/admin/tenants");
    if (!res.ok) {
      // Fallback to unauthed platform tenants endpoint
      const fallbackRes = await fetch(`${API_BASE_URL}/api/v1/platform/tenants`);
      if (fallbackRes.ok) return fallbackRes.json();
      throw new Error("Failed to fetch platform tenants");
    }
    return res.json();
  },

  // ==========================================
  // Platform AI & Generative UI Service
  // ==========================================

  generatePlatformAiInsights: async (
    data: GenerateAiInsightsInput,
    tenantId?: string
  ): Promise<GenerativeUiResponse> => {
    const res = await fetchWithAuth(
      `/api/v1/platform/ai/insights`,
      {
        method: "POST",
        body: JSON.stringify(data),
      },
      tenantId
    );
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.details || err.error || "Failed to generate AI insights");
    }
    return res.json();
  },

  executePlatformAiAction: async (
    data: ExecuteAiActionInput,
    tenantId?: string
  ): Promise<ExecuteAiActionResponse> => {
    const res = await fetchWithAuth(
      `/api/v1/platform/ai/execute-action`,
      {
        method: "POST",
        body: JSON.stringify(data),
      },
      tenantId
    );
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.details || err.error || "Failed to execute AI action");
    }
    return res.json();
  },

  // ==========================================
  // Platform Notes & Attachments
  // ==========================================

  listPlatformNotes: async (
    entityType: string,
    entityId: string,
    tenantId?: string
  ): Promise<PlatformNoteListResponse> => {
    const query = new URLSearchParams();
    query.set("entity_type", entityType);
    query.set("entity_id", entityId);
    const res = await fetchWithAuth(`/api/v1/platform/notes?${query.toString()}`, {}, tenantId);
    if (!res.ok) throw new Error("Failed to fetch notes");
    return res.json();
  },

  getPlatformNote: async (id: string, tenantId?: string): Promise<PlatformNote> => {
    const res = await fetchWithAuth(`/api/v1/platform/notes/${id}`, {}, tenantId);
    if (!res.ok) throw new Error("Failed to fetch note");
    return res.json();
  },

  createPlatformNote: async (
    data: CreatePlatformNoteInput,
    tenantId?: string
  ): Promise<PlatformNote> => {
    const res = await fetchWithAuth(
      "/api/v1/platform/notes",
      {
        method: "POST",
        body: JSON.stringify(data),
      },
      tenantId
    );
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.details || err.error || "Failed to create note");
    }
    return res.json();
  },

  updatePlatformNote: async (
    id: string,
    data: UpdatePlatformNoteInput,
    tenantId?: string
  ): Promise<PlatformNote> => {
    const res = await fetchWithAuth(
      `/api/v1/platform/notes/${id}`,
      {
        method: "PUT",
        body: JSON.stringify(data),
      },
      tenantId
    );
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.details || err.error || "Failed to update note");
    }
    return res.json();
  },

  deletePlatformNote: async (id: string, tenantId?: string): Promise<void> => {
    const res = await fetchWithAuth(
      `/api/v1/platform/notes/${id}`,
      {
        method: "DELETE",
      },
      tenantId
    );
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.details || err.error || "Failed to delete note");
    }
  },

  listPlatformAttachments: async (
    entityType: string,
    entityId: string,
    tenantId?: string
  ): Promise<PlatformAttachmentListResponse> => {
    const query = new URLSearchParams();
    query.set("entity_type", entityType);
    query.set("entity_id", entityId);
    const res = await fetchWithAuth(`/api/v1/platform/attachments?${query.toString()}`, {}, tenantId);
    if (!res.ok) throw new Error("Failed to fetch attachments");
    return res.json();
  },

  createPlatformAttachment: async (
    data: CreatePlatformAttachmentInput,
    tenantId?: string
  ): Promise<PlatformAttachment> => {
    const res = await fetchWithAuth(
      "/api/v1/platform/attachments",
      {
        method: "POST",
        body: JSON.stringify(data),
      },
      tenantId
    );
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.details || err.error || "Failed to attach file");
    }
    return res.json();
  },

  deletePlatformAttachment: async (id: string, tenantId?: string): Promise<void> => {
    const res = await fetchWithAuth(
      `/api/v1/platform/attachments/${id}`,
      {
        method: "DELETE",
      },
      tenantId
    );
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.details || err.error || "Failed to remove attachment");
    }
  },

  presignPlatformFileUpload: async (
    data: PlatformPresignedUploadRequest,
    tenantId?: string
  ): Promise<PlatformPresignedUploadResponse> => {
    const res = await fetchWithAuth(
      "/api/v1/platform/files/presign",
      {
        method: "POST",
        body: JSON.stringify(data),
      },
      tenantId
    );
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.details || err.error || "Failed to generate upload URL");
    }
    return res.json();
  },

  getPlatformFile: async (
    id: string,
    tenantId?: string
  ): Promise<PlatformFileResponse> => {
    const res = await fetchWithAuth(
      `/api/v1/platform/files/${id}`,
      {},
      tenantId
    );
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.details || err.error || "Failed to fetch file metadata");
    }
    return res.json();
  },

  confirmPlatformFileUpload: async (
    id: string,
    data?: { size_bytes?: number },
    tenantId?: string
  ): Promise<PlatformFileResponse> => {
    const res = await fetchWithAuth(
      `/api/v1/platform/files/${id}/confirm`,
      {
        method: "POST",
        body: JSON.stringify(data || {}),
      },
      tenantId
    );
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.details || err.error || "Failed to confirm file upload");
    }
    return res.json();
  },

  deletePlatformFile: async (
    id: string,
    tenantId?: string
  ): Promise<void> => {
    const res = await fetchWithAuth(
      `/api/v1/platform/files/${id}`,
      {
        method: "DELETE",
      },
      tenantId
    );
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.details || err.error || "Failed to delete file");
    }
  },

  uploadFileToR2: async (
    file: File,
    options: {
      visibility?: "public" | "private";
      entityType?: string;
      onProgress?: (progressPercent: number) => void;
    } = {},
    tenantId?: string
  ): Promise<{ file: PlatformFileResponse; publicUrl?: string | null; downloadUrl: string }> => {
    // 1. Request presigned URL from backend
    const presign = await api.presignPlatformFileUpload(
      {
        filename: file.name,
        mime_type: file.type || "application/octet-stream",
        size_bytes: file.size,
        visibility: options.visibility || "private",
        entity_type: options.entityType || "general",
      },
      tenantId
    );

    // 2. Direct PUT upload to Cloudflare R2 / Worker
    await new Promise<void>((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open("PUT", presign.upload_url);
      xhr.setRequestHeader("Content-Type", file.type || "application/octet-stream");

      if (options.onProgress && xhr.upload) {
        xhr.upload.onprogress = (event) => {
          if (event.lengthComputable) {
            const percent = Math.round((event.loaded / event.total) * 100);
            options.onProgress?.(percent);
          }
        };
      }

      xhr.onload = () => {
        if (xhr.status >= 200 && xhr.status < 300) {
          options.onProgress?.(100);
          resolve();
        } else {
          reject(new Error(`Storage upload failed with status ${xhr.status}: ${xhr.statusText}`));
        }
      };

      xhr.onerror = () => reject(new Error("Network error during file upload to storage."));
      xhr.onabort = () => reject(new Error("Upload aborted."));

      xhr.send(file);
    });

    // 3. Confirm file upload with backend
    const confirmed = await api.confirmPlatformFileUpload(
      presign.file_id,
      { size_bytes: file.size },
      tenantId
    );

    return {
      file: confirmed,
      publicUrl: confirmed.public_url || presign.public_url,
      downloadUrl: confirmed.download_url || presign.download_url,
    };
  },



  // ==========================================
  // Platform Tasks
  // ==========================================

  listPlatformTasks: async (
    params: PlatformTaskQueryParams = {},
    tenantId?: string
  ): Promise<PlatformTaskListResponse> => {
    const query = new URLSearchParams();
    if (params.entity_type) query.set("entity_type", params.entity_type);
    if (params.entity_id) query.set("entity_id", params.entity_id);
    if (params.assigned_to_user_id) query.set("assigned_to_user_id", params.assigned_to_user_id);
    if (params.status) query.set("status", params.status);
    if (params.priority) query.set("priority", params.priority);
    if (params.search) query.set("search", params.search);
    if (params.is_overdue !== undefined) query.set("is_overdue", String(params.is_overdue));
    if (params.limit !== undefined) query.set("limit", String(params.limit));
    if (params.offset !== undefined) query.set("offset", String(params.offset));

    const res = await fetchWithAuth(`/api/v1/platform/tasks?${query.toString()}`, {}, tenantId);
    if (!res.ok) throw new Error("Failed to fetch tasks");
    return res.json();
  },

  getPlatformTask: async (id: string, tenantId?: string): Promise<PlatformTask> => {
    const res = await fetchWithAuth(`/api/v1/platform/tasks/${id}`, {}, tenantId);
    if (!res.ok) throw new Error("Failed to fetch task");
    return res.json();
  },

  createPlatformTask: async (
    data: CreatePlatformTaskInput,
    tenantId?: string
  ): Promise<PlatformTask> => {
    const res = await fetchWithAuth(
      "/api/v1/platform/tasks",
      {
        method: "POST",
        body: JSON.stringify(data),
      },
      tenantId
    );
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.details || err.error || "Failed to create task");
    }
    return res.json();
  },

  updatePlatformTask: async (
    id: string,
    data: UpdatePlatformTaskInput,
    tenantId?: string
  ): Promise<PlatformTask> => {
    const res = await fetchWithAuth(
      `/api/v1/platform/tasks/${id}`,
      {
        method: "PUT",
        body: JSON.stringify(data),
      },
      tenantId
    );
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.details || err.error || "Failed to update task");
    }
    return res.json();
  },

  deletePlatformTask: async (id: string, tenantId?: string): Promise<void> => {
    const res = await fetchWithAuth(
      `/api/v1/platform/tasks/${id}`,
      {
        method: "DELETE",
      },
      tenantId
    );
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.details || err.error || "Failed to delete task");
    }
  },

  // ==========================================
  // Platform Activities & Timeline
  // ==========================================

  listPlatformActivities: async (
    params: PlatformActivityQueryParams = {},
    tenantId?: string
  ): Promise<PlatformActivityListResponse> => {
    const query = new URLSearchParams();
    if (params.entity_type) query.set("entity_type", params.entity_type);
    if (params.entity_id) query.set("entity_id", params.entity_id);
    if (params.activity_type) query.set("activity_type", params.activity_type);
    if (params.user_id) query.set("user_id", params.user_id);
    if (params.outcome) query.set("outcome", params.outcome);
    if (params.search) query.set("search", params.search);
    if (params.limit !== undefined) query.set("limit", String(params.limit));
    if (params.offset !== undefined) query.set("offset", String(params.offset));

    const res = await fetchWithAuth(`/api/v1/platform/activities?${query.toString()}`, {}, tenantId);
    if (!res.ok) throw new Error("Failed to fetch activities");
    return res.json();
  },

  getPlatformActivity: async (id: string, tenantId?: string): Promise<PlatformActivity> => {
    const res = await fetchWithAuth(`/api/v1/platform/activities/${id}`, {}, tenantId);
    if (!res.ok) throw new Error("Failed to fetch activity");
    return res.json();
  },

  createPlatformActivity: async (
    data: CreatePlatformActivityInput,
    tenantId?: string
  ): Promise<PlatformActivity> => {
    const res = await fetchWithAuth(
      "/api/v1/platform/activities",
      {
        method: "POST",
        body: JSON.stringify(data),
      },
      tenantId
    );
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.details || err.error || "Failed to log activity");
    }
    return res.json();
  },

  updatePlatformActivity: async (
    id: string,
    data: UpdatePlatformActivityInput,
    tenantId?: string
  ): Promise<PlatformActivity> => {
    const res = await fetchWithAuth(
      `/api/v1/platform/activities/${id}`,
      {
        method: "PUT",
        body: JSON.stringify(data),
      },
      tenantId
    );
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.details || err.error || "Failed to update activity");
    }
    return res.json();
  },

  deletePlatformActivity: async (id: string, tenantId?: string): Promise<void> => {
    const res = await fetchWithAuth(
      `/api/v1/platform/activities/${id}`,
      {
        method: "DELETE",
      },
      tenantId
    );
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.details || err.error || "Failed to delete activity");
    }
  },

  getPlatformTimeline: async (
    params: PlatformTimelineQueryParams,
    tenantId?: string
  ): Promise<PlatformTimelineResponse> => {
    const query = new URLSearchParams();
    query.set("entity_type", params.entity_type);
    query.set("entity_id", params.entity_id);
    if (params.types) query.set("types", params.types);
    if (params.limit !== undefined) query.set("limit", String(params.limit));
    if (params.offset !== undefined) query.set("offset", String(params.offset));

    const res = await fetchWithAuth(`/api/v1/platform/timeline?${query.toString()}`, {}, tenantId);
    if (!res.ok) throw new Error("Failed to fetch timeline");
    return res.json();
  },

  // ==========================================
  // Inventory Management System
  // ==========================================

  getInventoryDashboardSummary: async (tenantId?: string): Promise<InventoryDashboardSummary> => {
    const res = await fetchWithAuth("/api/v1/inventory/dashboard/summary", {}, tenantId);
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.details || err.error || "Failed to fetch inventory dashboard summary");
    }
    return res.json();
  },

  getInventoryEntityTypes: async (tenantId?: string): Promise<string[]> => {
    const res = await fetchWithAuth("/api/v1/inventory/entity-types", {}, tenantId);
    if (!res.ok) throw new Error("Failed to fetch inventory entity types");
    return res.json();
  },

  getInventoryFieldDefinitions: async (entityType: string, tenantId?: string): Promise<InventoryFieldDefinition[]> => {
    const res = await fetchWithAuth(`/api/v1/inventory/entity-types/${entityType}/fields`, {}, tenantId);
    if (!res.ok) throw new Error("Failed to fetch inventory field definitions");
    return res.json();
  },

  getInventoryFieldDefinition: async (id: string, tenantId?: string): Promise<InventoryFieldDefinition> => {
    const res = await fetchWithAuth(`/api/v1/inventory/field-definitions/${id}`, {}, tenantId);
    if (!res.ok) throw new Error("Failed to fetch inventory field definition");
    return res.json();
  },

  createInventoryFieldDefinition: async (data: CreateInventoryFieldDefinitionInput, tenantId?: string): Promise<InventoryFieldDefinition> => {
    const res = await fetchWithAuth(
      `/api/v1/inventory/entity-types/${data.entity_type}/fields`,
      {
        method: "POST",
        body: JSON.stringify(data),
      },
      tenantId
    );
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.details || err.error || "Failed to create field definition");
    }
    return res.json();
  },

  updateInventoryFieldDefinition: async (id: string, data: UpdateInventoryFieldDefinitionInput, tenantId?: string): Promise<InventoryFieldDefinition> => {
    const res = await fetchWithAuth(
      `/api/v1/inventory/field-definitions/${id}`,
      {
        method: "PUT",
        body: JSON.stringify(data),
      },
      tenantId
    );
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.details || err.error || "Failed to update field definition");
    }
    return res.json();
  },

  deleteInventoryFieldDefinition: async (id: string, tenantId?: string): Promise<void> => {
    const res = await fetchWithAuth(`/api/v1/inventory/field-definitions/${id}`, { method: "DELETE" }, tenantId);
    if (!res.ok) throw new Error("Failed to delete field definition");
  },

  getInventoryCategories: async (tenantId?: string): Promise<InventoryCategory[]> => {
    const res = await fetchWithAuth("/api/v1/inventory/categories", {}, tenantId);
    if (!res.ok) throw new Error("Failed to fetch categories");
    return res.json();
  },

  createInventoryCategory: async (data: CreateInventoryCategoryInput, tenantId?: string): Promise<InventoryCategory> => {
    const res = await fetchWithAuth(
      "/api/v1/inventory/categories",
      {
        method: "POST",
        body: JSON.stringify(data),
      },
      tenantId
    );
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.details || err.error || "Failed to create category");
    }
    return res.json();
  },

  getInventoryUoms: async (tenantId?: string): Promise<UnitOfMeasure[]> => {
    const res = await fetchWithAuth("/api/v1/inventory/uom", {}, tenantId);
    if (!res.ok) throw new Error("Failed to fetch units of measure");
    return res.json();
  },

  createInventoryUom: async (data: CreateUnitOfMeasureInput, tenantId?: string): Promise<UnitOfMeasure> => {
    const res = await fetchWithAuth(
      "/api/v1/inventory/uom",
      {
        method: "POST",
        body: JSON.stringify(data),
      },
      tenantId
    );
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.details || err.error || "Failed to create unit of measure");
    }
    return res.json();
  },

  getWarehouses: async (tenantId?: string): Promise<Warehouse[]> => {
    const res = await fetchWithAuth("/api/v1/inventory/warehouses", {}, tenantId);
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.details || err.error || "Failed to fetch warehouses");
    }
    return res.json();
  },

  getWarehouse: async (id: string, tenantId?: string): Promise<Warehouse> => {
    const res = await fetchWithAuth(`/api/v1/inventory/warehouses/${id}`, {}, tenantId);
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.details || err.error || "Failed to fetch warehouse");
    }
    return res.json();
  },

  createWarehouse: async (data: CreateWarehouseInput, tenantId?: string): Promise<Warehouse> => {
    const res = await fetchWithAuth(
      "/api/v1/inventory/warehouses",
      {
        method: "POST",
        body: JSON.stringify(data),
      },
      tenantId
    );
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.details || err.error || "Failed to create warehouse");
    }
    return res.json();
  },

  updateWarehouse: async (id: string, data: UpdateWarehouseInput, tenantId?: string): Promise<Warehouse> => {
    const res = await fetchWithAuth(
      `/api/v1/inventory/warehouses/${id}`,
      {
        method: "PUT",
        body: JSON.stringify(data),
      },
      tenantId
    );
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.details || err.error || "Failed to update warehouse");
    }
    return res.json();
  },

  getInventoryItems: async (query?: InventoryItemQuery, tenantId?: string): Promise<InventoryItemListResponse> => {
    const params = new URLSearchParams();
    if (query?.search) params.set("search", query.search);
    if (query?.category_id) params.set("category_id", query.category_id);
    if (query?.warehouse_id) params.set("warehouse_id", query.warehouse_id);
    if (query?.status) params.set("status", query.status);
    if (query?.low_stock !== undefined) params.set("low_stock", String(query.low_stock));
    if (query?.limit !== undefined) params.set("limit", String(query.limit));
    if (query?.offset !== undefined) params.set("offset", String(query.offset));

    const qStr = params.toString() ? `?${params.toString()}` : "";
    const res = await fetchWithAuth(`/api/v1/inventory/items${qStr}`, {}, tenantId);
    if (!res.ok) throw new Error("Failed to fetch inventory items");
    return res.json();
  },

  getInventoryItem: async (id: string, tenantId?: string): Promise<InventoryItem> => {
    const res = await fetchWithAuth(`/api/v1/inventory/items/${id}`, {}, tenantId);
    if (!res.ok) throw new Error("Failed to fetch inventory item");
    return res.json();
  },

  createInventoryItem: async (data: CreateInventoryItemInput, tenantId?: string): Promise<InventoryItem> => {
    const res = await fetchWithAuth(
      "/api/v1/inventory/items",
      {
        method: "POST",
        body: JSON.stringify(data),
      },
      tenantId
    );
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.details || err.error || "Failed to create item");
    }
    return res.json();
  },

  updateInventoryItem: async (id: string, data: UpdateInventoryItemInput, tenantId?: string): Promise<InventoryItem> => {
    const res = await fetchWithAuth(
      `/api/v1/inventory/items/${id}`,
      {
        method: "PUT",
        body: JSON.stringify(data),
      },
      tenantId
    );
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.details || err.error || "Failed to update item");
    }
    return res.json();
  },

  deleteInventoryItem: async (id: string, tenantId?: string): Promise<void> => {
    const res = await fetchWithAuth(`/api/v1/inventory/items/${id}`, { method: "DELETE" }, tenantId);
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || "Failed to delete item");
    }
  },

  getStockLevels: async (params?: { item_id?: string; warehouse_id?: string }, tenantId?: string): Promise<StockLevel[]> => {
    const q = new URLSearchParams();
    if (params?.item_id) q.set("item_id", params.item_id);
    if (params?.warehouse_id) q.set("warehouse_id", params.warehouse_id);
    const qStr = q.toString() ? `?${q.toString()}` : "";
    const res = await fetchWithAuth(`/api/v1/inventory/stock/levels${qStr}`, {}, tenantId);
    if (!res.ok) throw new Error("Failed to fetch stock levels");
    return res.json();
  },

  getStockMovements: async (query?: StockMovementQuery, tenantId?: string): Promise<StockMovement[]> => {
    const q = new URLSearchParams();
    if (query?.item_id) q.set("item_id", query.item_id);
    if (query?.warehouse_id) q.set("warehouse_id", query.warehouse_id);
    if (query?.movement_type) q.set("movement_type", query.movement_type);
    if (query?.limit !== undefined) q.set("limit", String(query.limit));
    if (query?.offset !== undefined) q.set("offset", String(query.offset));
    const qStr = q.toString() ? `?${q.toString()}` : "";
    const res = await fetchWithAuth(`/api/v1/inventory/stock/movements${qStr}`, {}, tenantId);
    if (!res.ok) throw new Error("Failed to fetch stock movements");
    return res.json();
  },

  createStockAdjustment: async (data: CreateStockAdjustmentInput, tenantId?: string): Promise<StockAdjustment> => {
    const res = await fetchWithAuth(
      "/api/v1/inventory/stock/adjustments",
      {
        method: "POST",
        body: JSON.stringify(data),
      },
      tenantId
    );
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.details || err.error || "Failed to record stock adjustment");
    }
    return res.json();
  },

  getStockTransfers: async (tenantId?: string): Promise<StockTransfer[]> => {
    const res = await fetchWithAuth("/api/v1/inventory/transfers", {}, tenantId);
    if (!res.ok) throw new Error("Failed to fetch stock transfers");
    return res.json();
  },

  createStockTransfer: async (data: CreateStockTransferInput, tenantId?: string): Promise<StockTransfer> => {
    const res = await fetchWithAuth(
      "/api/v1/inventory/transfers",
      {
        method: "POST",
        body: JSON.stringify(data),
      },
      tenantId
    );
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.details || err.error || "Failed to create transfer");
    }
    return res.json();
  },

  updateStockTransferStatus: async (id: string, data: UpdateStockTransferStatusInput, tenantId?: string): Promise<StockTransfer> => {
    const res = await fetchWithAuth(
      `/api/v1/inventory/transfers/${id}/status`,
      {
        method: "PUT",
        body: JSON.stringify(data),
      },
      tenantId
    );
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.details || err.error || "Failed to update transfer status");
    }
    return res.json();
  },

  getSuppliers: async (tenantId?: string): Promise<Supplier[]> => {
    const res = await fetchWithAuth("/api/v1/inventory/suppliers", {}, tenantId);
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.details || err.error || "Failed to fetch suppliers");
    }
    return res.json();
  },

  getSupplier: async (id: string, tenantId?: string): Promise<Supplier> => {
    const res = await fetchWithAuth(`/api/v1/inventory/suppliers/${id}`, {}, tenantId);
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.details || err.error || "Failed to fetch supplier");
    }
    return res.json();
  },

  createSupplier: async (data: CreateSupplierInput, tenantId?: string): Promise<Supplier> => {
    const res = await fetchWithAuth(
      "/api/v1/inventory/suppliers",
      {
        method: "POST",
        body: JSON.stringify(data),
      },
      tenantId
    );
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.details || err.error || "Failed to create supplier");
    }
    return res.json();
  },

  updateSupplier: async (id: string, data: UpdateSupplierInput, tenantId?: string): Promise<Supplier> => {
    const res = await fetchWithAuth(
      `/api/v1/inventory/suppliers/${id}`,
      {
        method: "PUT",
        body: JSON.stringify(data),
      },
      tenantId
    );
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.details || err.error || "Failed to update supplier");
    }
    return res.json();
  },

  getApprovalNotifications:(tenantId?:string)=>purchasingRequest<{id:string;purchase_order_id:string;message:string;created_at:string}[]>("/approval-notifications",tenantId),
  getApprovalOptions:(tenantId?:string)=>purchasingRequest<ApprovalOptions>("/config/approvals/options",tenantId),
  getApprovalManagement:(tenantId?:string)=>purchasingRequest<ApprovalManagement>("/config/approvals/manage",tenantId),
  previewApprovalPolicy:(data:{policy:ApprovalPolicy;currency:string;subtotal:string;total:string;warehouse_id:string;team_id:string|null;cost_center_id:string|null},tenantId?:string)=>purchasingRequest<{evaluation:{matched_rules:string[];explanations:Record<string,unknown>[];rates:Record<string,unknown>[];hold_reason:string|null};approvers:string[];affected_pending:number;pending_policy:string}>("/config/approvals/preview",tenantId,"POST",data),
  refreshApprovalRates:(tenantId?:string)=>purchasingRequest<ApprovalProviderState>("/config/approvals/refresh-rates",tenantId,"POST"),
  enterApprovalRate:(data:{from_currency:string;to_currency:string;rate:string;valid_from:string;valid_until:string;purchase_order_id?:string|null},tenantId?:string)=>purchasingRequest<{id:string}>("/config/approvals/manual-rates",tenantId,"POST",data),
  setApproverAbsence:(data:{user_id:string;starts_at:string;ends_at:string;remove?:boolean},tenantId?:string)=>purchasingRequest<{saved:boolean}>("/config/approvals/absences",tenantId,"POST",data),
  reassignApproval:(data:{assignment_id:string;approver_id:string;reason:string},tenantId?:string)=>purchasingRequest<{assignment_id:string}>("/config/approvals/reassign",tenantId,"POST",data),
  retryApprovalJobs:(tenantId?:string)=>purchasingRequest<{processed:boolean}>("/config/approvals/pump",tenantId,"POST"),
  getPurchasingDimensions:(tenantId?:string)=>purchasingRequest<PurchasingDimension[]>("/config/dimensions",tenantId),
  savePurchasingDimension:(data:{id?:string;version?:number;kind:"team"|"cost_center";name:string;active:boolean},tenantId?:string)=>purchasingRequest<PurchasingDimension>("/config/dimensions",tenantId,"POST",data),
  getPurchaseOrders: (tenantId?: string, queue?: PurchasingQueue) =>
    purchasingRequest<PurchaseOrder[]>(queue ? `?queue=${queue}` : "", tenantId),
  getPurchaseOrderOptions: ({ search, orderId }: { search?: string; orderId?: string }, tenantId?: string) => {
    const query = new URLSearchParams();
    if (search?.trim()) query.set("search", search.trim());
    if (orderId) query.set("order_id", orderId);
    const suffix = query.size ? `?${query}` : "";
    return purchasingRequest<PurchaseOrderOptions>(`/options${suffix}`, tenantId);
  },
  getPurchaseOrder: (id: string, tenantId?: string) =>
    purchasingRequest<PurchaseOrder>(`/${encodeURIComponent(id)}`, tenantId),
  createPurchaseOrder: (data: CreatePurchaseOrderInput, tenantId?: string) =>
    purchasingRequest<PurchaseOrder>("", tenantId, "POST", data),
  updatePurchaseOrder: (id: string, data: CreatePurchaseOrderInput, tenantId?: string) =>
    purchasingRequest<PurchaseOrder>(`/${encodeURIComponent(id)}`, tenantId, "PATCH", data),
  transitionPurchaseOrder: (id: string, data: { action: PurchaseOrderAction; note?: string; assignment_id?:string }, tenantId?: string) =>
    purchasingRequest<PurchaseOrder>(`/${encodeURIComponent(id)}/actions`, tenantId, "POST", data),
  receivePurchaseOrder: (id: string, data: ReceivePurchaseOrderInput, tenantId?: string) =>
    purchasingRequest<PurchaseOrder>(`/${encodeURIComponent(id)}/receive`, tenantId, "POST", data),
  getPurchasingConfig: (tenantId?: string) => purchasingRequest<PurchasingSnapshot>("/config", tenantId),
  getPurchasingDraft: (tenantId?: string) => purchasingRequest<PurchasingDraft>("/config/draft", tenantId),
  savePurchasingDraft: (data: { edit_version: number; config: PurchasingConfig }, tenantId?: string) =>
    purchasingRequest<PurchasingDraft>("/config/draft", tenantId, "PUT", data),
  previewPurchasingConfig: (data: { config: PurchasingConfig; sample: PurchasingSample }, tenantId?: string) =>
    purchasingRequest<{ requires_approval: boolean }>("/config/preview", tenantId, "POST", data),
  publishPurchasingConfig: (editVersion: number, tenantId?: string, thresholdsReviewed=false) =>
    purchasingRequest<PurchasingDraft>("/config/publish", tenantId, "POST", { edit_version: editVersion, thresholds_reviewed:thresholdsReviewed }),
  getPurchasingWarehouseUsers: (tenantId?: string) =>
    purchasingRequest<PurchasingWarehouseUsers>("/config/warehouse-users", tenantId),
  savePurchasingWarehouseUsers: (data: { warehouse_id: string; user_ids: string[] }, tenantId?: string) =>
    purchasingRequest<PurchasingWarehouseUsers>("/config/warehouse-users", tenantId, "PUT", data),

  // ==========================================
  // Mail Engine API
  // ==========================================
  ...mailApi,
  mail: mailApi,
};

export const apiClient = api;

// ==========================================
// Inventory Types
// ==========================================

export type InventoryEntityType = "item" | "warehouse" | "supplier" | "purchase_order" | "stock_transfer";

export interface InventoryFieldDefinition {
  id: string;
  tenant_id: string;
  entity_type: InventoryEntityType;
  slug: string;
  label: string;
  field_type: string;
  is_required: boolean;
  is_system: boolean;
  sort_order: number;
  validation_rules: Record<string, any>;
  default_value?: any;
  section: string;
  help_text?: string;
  created_at: string;
  updated_at: string;
}

export interface CreateInventoryFieldDefinitionInput {
  entity_type: InventoryEntityType;
  slug: string;
  label: string;
  field_type: string;
  is_required?: boolean;
  validation_rules?: Record<string, any>;
  default_value?: any;
  section?: string;
  help_text?: string;
  sort_order?: number;
}

export interface UpdateInventoryFieldDefinitionInput {
  label?: string;
  field_type?: string;
  is_required?: boolean;
  validation_rules?: Record<string, any>;
  default_value?: any;
  section?: string;
  help_text?: string;
  sort_order?: number;
}

export interface InventoryCategory {
  id: string;
  tenant_id: string;
  parent_id?: string;
  name: string;
  code?: string;
  description?: string;
  icon?: string;
  created_at: string;
  updated_at: string;
}

export interface CreateInventoryCategoryInput {
  parent_id?: string;
  name: string;
  code?: string;
  description?: string;
  icon?: string;
}

export interface UnitOfMeasure {
  id: string;
  tenant_id: string;
  name: string;
  symbol: string;
  description?: string;
  is_base_unit: boolean;
  conversion_factor: number;
  created_at: string;
  updated_at: string;
}

export interface CreateUnitOfMeasureInput {
  name: string;
  symbol: string;
  description?: string;
  is_base_unit?: boolean;
  conversion_factor?: number;
}

export interface Warehouse {
  id: string;
  tenant_id: string;
  name: string;
  code: string;
  is_default: boolean;
  status: "active" | "inactive" | "maintenance";
  address: Record<string, any>;
  capacity?: number;
  manager_name?: string;
  manager_email?: string;
  manager_phone?: string;
  custom_fields: Record<string, any>;
  created_at: string;
  updated_at: string;
}

export interface CreateWarehouseInput {
  name: string;
  code: string;
  is_default?: boolean;
  status?: string;
  address?: Record<string, any>;
  capacity?: number;
  manager_name?: string;
  manager_email?: string;
  manager_phone?: string;
  custom_fields?: Record<string, any>;
}

export interface UpdateWarehouseInput {
  name?: string;
  code?: string;
  is_default?: boolean;
  status?: string;
  address?: Record<string, any>;
  capacity?: number;
  manager_name?: string;
  manager_email?: string;
  manager_phone?: string;
  custom_fields?: Record<string, any>;
}

export interface InventoryItem {
  id: string;
  tenant_id: string;
  sku: string;
  name: string;
  description?: string;
  barcode?: string;
  category_id?: string;
  category_name?: string;
  uom_id?: string;
  unit_of_measure: string;
  cost_price: number;
  selling_price: number;
  currency: string;
  reorder_point: number;
  reorder_quantity: number;
  safety_stock: number;
  status: "active" | "low_stock" | "out_of_stock" | "discontinued" | "draft";
  track_serial: boolean;
  track_batches: boolean;
  image_url?: string;
  total_on_hand: number;
  total_available: number;
  custom_fields: Record<string, any>;
  created_at: string;
  updated_at: string;
}

export interface InventoryItemQuery {
  search?: string;
  category_id?: string;
  warehouse_id?: string;
  status?: string;
  low_stock?: boolean;
  limit?: number;
  offset?: number;
}

export interface InventoryItemListResponse {
  items: InventoryItem[];
  total: number;
  limit: number;
  offset: number;
}

export interface CreateInventoryItemInput {
  sku: string;
  name: string;
  description?: string;
  barcode?: string;
  category_id?: string;
  uom_id?: string;
  unit_of_measure?: string;
  cost_price?: number;
  selling_price?: number;
  currency?: string;
  reorder_point?: number;
  reorder_quantity?: number;
  safety_stock?: number;
  status?: string;
  track_serial?: boolean;
  track_batches?: boolean;
  image_url?: string;
  custom_fields?: Record<string, any>;
  initial_warehouse_id?: string;
  initial_stock_qty?: number;
}

export interface UpdateInventoryItemInput {
  sku?: string;
  name?: string;
  description?: string;
  barcode?: string;
  category_id?: string | null;
  uom_id?: string | null;
  unit_of_measure?: string;
  cost_price?: number;
  selling_price?: number;
  currency?: string;
  reorder_point?: number;
  reorder_quantity?: number;
  safety_stock?: number;
  status?: string;
  track_serial?: boolean;
  track_batches?: boolean;
  image_url?: string;
  custom_fields?: Record<string, any>;
}

export interface StockLevel {
  id: string;
  tenant_id: string;
  item_id: string;
  item_name?: string;
  item_sku?: string;
  warehouse_id: string;
  warehouse_name?: string;
  on_hand: number;
  reserved: number;
  available: number;
  allocated: number;
  in_transit: number;
  bin_location?: string;
  updated_at: string;
}

export interface StockMovement {
  id: string;
  tenant_id: string;
  movement_type: "inbound_receipt" | "outbound_dispatch" | "adjustment" | "transfer" | "transfer_in" | "transfer_out" | "damage" | "cycle_count";
  item_id: string;
  item_name?: string;
  item_sku?: string;
  warehouse_id: string;
  warehouse_name?: string;
  quantity: number;
  previous_on_hand: number;
  new_on_hand: number;
  unit_cost: number;
  total_cost: number;
  reference_id?: string;
  reference_type?: string;
  reference_number?: string;
  reason?: string;
  created_at: string;
}

export interface StockMovementQuery {
  item_id?: string;
  warehouse_id?: string;
  movement_type?: string;
  limit?: number;
  offset?: number;
}

export interface CreateStockAdjustmentInput {
  idempotency_key?:string;
  warehouse_id: string;
  item_id: string;
  adjustment_type: "increase" | "decrease" | "reconciliation";
  reason: "count_correction" | "damaged" | "loss" | "expired" | "found";
  quantity_delta: number;
  notes?: string;
}

export interface StockAdjustment {
  id: string;
  tenant_id: string;
  adjustment_number: string;
  warehouse_id: string;
  item_id: string;
  adjustment_type: string;
  reason: string;
  quantity_delta: number;
  notes?: string;
  created_at: string;
}

export interface TransferItemInput {
  item_id: string;
  quantity: number;
}

export interface StockTransferItem {
  id: string;
  transfer_id: string;
  item_id: string;
  item_name?: string;
  item_sku?: string;
  quantity: number;
  received_quantity: number;
}

export interface StockTransfer {
  id: string;
  tenant_id: string;
  transfer_number: string;
  source_warehouse_id: string;
  source_warehouse_name?: string;
  destination_warehouse_id: string;
  destination_warehouse_name?: string;
  status: "draft" | "in_transit" | "completed" | "cancelled";
  carrier?: string;
  tracking_number?: string;
  notes?: string;
  dispatched_at?: string;
  received_at?: string;
  items: StockTransferItem[];
  custom_fields: Record<string, any>;
  created_at: string;
  updated_at: string;
}

export interface CreateStockTransferInput {
  source_warehouse_id: string;
  destination_warehouse_id: string;
  carrier?: string;
  tracking_number?: string;
  notes?: string;
  items: TransferItemInput[];
  custom_fields?: Record<string, any>;
}

export interface UpdateStockTransferStatusInput {
  status: "in_transit" | "completed" | "cancelled";
  notes?: string;
}

export interface Supplier {
  id: string;
  tenant_id: string;
  name: string;
  code?: string;
  contact_person?: string;
  email?: string;
  phone?: string;
  website?: string;
  address: Record<string, any>;
  payment_terms?: string;
  lead_time_days: number;
  rating: string;
  currency: string;
  tax_id?: string;
  notes?: string;
  status: "active" | "inactive" | "preferred";
  custom_fields: Record<string, any>;
  created_at: string;
  updated_at: string;
}

export interface CreateSupplierInput {
  name: string;
  code?: string;
  contact_person?: string;
  email?: string;
  phone?: string;
  website?: string;
  address?: Record<string, any>;
  payment_terms?: string;
  lead_time_days?: number;
  rating?: string;
  currency?: string;
  tax_id?: string;
  notes?: string;
  status?: string;
  custom_fields?: Record<string, any>;
}

export interface UpdateSupplierInput {
  name?: string;
  code?: string;
  contact_person?: string;
  email?: string;
  phone?: string;
  website?: string;
  address?: Record<string, any>;
  payment_terms?: string;
  lead_time_days?: number;
  rating?: string;
  currency?: string;
  tax_id?: string;
  notes?: string;
  status?: string;
  custom_fields?: Record<string, any>;
}

export interface PurchaseOrderOptions {
  currencies:string[];
  dimensions:PurchasingDimension[];
  suppliers: (Pick<Supplier, "id" | "name" | "currency"> & { payment_terms?: string | null })[];
  warehouses: Pick<Warehouse, "id" | "name" | "code" | "is_default">[];
  items: Pick<InventoryItem, "id" | "sku" | "name" | "cost_price">[];
}

export type PurchasingQueue = "mine" | "approval" | "receiving";
export type PurchaseOrderAction = "submit" | "approve" | "request_changes" | "mark_ordered" | "cancel" | "retry_approval";
export type PurchasingApproval =
  | { kind: "none" }
  | { kind: "always" }
  | { kind: "amount"; currency: string; threshold: number }
  | { kind: "field_equals"; field: string; value: unknown };

export interface PurchasingDimension {id:string;kind:"team"|"cost_center";name:string;active:boolean;version:number}
export interface PurchasingEntryPolicy {require_team:boolean;require_cost_center:boolean;default_team_id:string|null;default_cost_center_id:string|null;apply_dimension_defaults:boolean;auto_select_warehouse:boolean;default_currency:string;default_delivery_days:number|null;default_payment_terms:string|null}
export interface PurchasingDeliveryPolicy {allow_partial:boolean;require_note:boolean;receipt_prefix:string;po_prefix:string;number_digits:number}
export interface PurchasingConfig {
  routing:ApprovalPolicy|null;
  entry: PurchasingEntryPolicy;
  delivery: PurchasingDeliveryPolicy;
  allow_self_approval:boolean;
  require_change_note:boolean;

  approval: PurchasingApproval;
  approver_user_id: string | null;
  field_order: string[];
  required_on_submit: string[];
}

export interface PurchasingSnapshot {
  can_enter_manual_rate:boolean;
  can_create: boolean;
  can_configure: boolean;
  revision: number;
  config: PurchasingConfig;
  fields: InventoryFieldDefinition[];
}

export interface PurchasingUser {
  id: string;
  name: string;
}

export interface PurchasingDraft extends Omit<PurchasingSnapshot, "can_create" | "can_configure" | "can_enter_manual_rate"> {
  publication:ApprovalPublication|null;
  configuration_rights:string[];
  edit_version: number;
  approvers: PurchasingUser[];
}

export interface PurchasingSample {
  currency: string;
  total_amount: number;
  custom_fields: Record<string, unknown>;
}

export interface PurchasingWarehouseUsers {
  users: PurchasingUser[];
  assignments: { warehouse_id: string; user_ids: string[] }[];
}

export interface PurchaseOrderItemInput {
  item_id: string;
  quantity_ordered: number;
  unit_cost: number;
}

export interface PurchaseOrderItem {
  id: string;
  purchase_order_id: string;
  item_id: string;
  item_name?: string;
  item_sku?: string;
  quantity_ordered: number;
  quantity_received: number;
  unit_cost: number;
  total_cost: number;
}

export interface PurchaseReceiptLine {id:string;purchase_order_line_id:string;item_id:string;stock_movement_id:string;quantity:number;unit_cost:number;posting:Record<string,unknown>}
export interface PurchaseReceipt {id:string;receipt_number:string;purchase_order_id:string;warehouse_id:string;received_by:string;received_by_name:string;created_at:string;notes:string|null;policy_revision:number|null;policy_snapshot:PurchasingConfig|null;lines:PurchaseReceiptLine[]}
export interface PurchaseOrder {
  stock_limits:StockLineLimit[];
  stock_corrections:{id:string;kind:string;old_quantity:number;new_quantity:number;created_at:string}[];
  approval_target_revision:number|null;approval:ApprovalTrace;approval_hold_reason:string|null;
  change_note_required:boolean;requesting_team_id?:string|null;requesting_team_name?:string|null;cost_center_id?:string|null;cost_center_name?:string|null;receipts:PurchaseReceipt[];

  id: string;
  tenant_id: string;
  order_number: string;
  supplier_id: string;
  supplier_name?: string;
  destination_warehouse_id: string;
  destination_warehouse_name?: string;
  status: "draft" | "pending_approval" | "changes_requested" | "approved" | "ordered" | "partially_received" | "received" | "cancelled" | "billed";
  allowed_actions: (PurchaseOrderAction | "edit" | "receive")[];
  assigned_approver_id?: string | null;
  approval_revision?: number | null;
  events?: { action: string; actor_id: string; note?: string | null; created_at: string }[];
  order_date: string;
  expected_delivery_date?: string;
  actual_delivery_date?: string;
  currency: string;
  subtotal: number;
  tax_rate: number;
  tax_amount: number;
  shipping_cost: number;
  total_amount: number;
  payment_terms?: string;
  notes?: string;
  items: PurchaseOrderItem[];
  custom_fields: Record<string, any>;
  created_at: string;
  updated_at: string;
}

export interface CreatePurchaseOrderInput {
  requesting_team_id?:string|null;cost_center_id?:string|null;
  supplier_id: string;
  destination_warehouse_id: string;
  order_date?: string;
  expected_delivery_date?: string | null;
  currency?: string;
  tax_rate?: number;
  shipping_cost?: number;
  payment_terms?: string;
  notes?: string;
  items: PurchaseOrderItemInput[];
  custom_fields?: Record<string, any>;
}

export interface ReceivePoItemInput {
  unit?:string;
  item_id?: string;
  line_id?: string;
  quantity_to_receive: number;
}

export interface ReceivePurchaseOrderInput {
  delivery_reference?:string;
  idempotency_key: string;
  items: ReceivePoItemInput[];
  receiving_warehouse_id?: string;
  notes?: string;
}

export interface LowStockAlertItem {
  item_id: string;
  sku: string;
  name: string;
  on_hand: number;
  reorder_point: number;
  reorder_quantity: number;
  unit_of_measure: string;
}

export interface InventoryDashboardSummary {
  total_items: number;
  /** Legacy single-currency value; zero for mixed currencies. Use valuation_by_currency. */
  total_valuation: number;
  valuation_by_currency: { currency: string; amount: string }[];
  low_stock_count: number;
  out_of_stock_count: number;
  total_warehouses: number;
  active_purchase_orders: number;
  pending_transfers: number;
  low_stock_alerts: LowStockAlertItem[];
  recent_movements: StockMovement[];
}

export interface PlatformTenantItem {
  id: string;
  name: string;
  slug: string;
  domain?: string;
  status: string;
  zitadel_org_id?: string;
  plan_code?: string;
  created_at: string;
  updated_at: string;
}

// ==========================================
// CRM Types
// ==========================================































// ------------------------------------------
// Pipelines & Stages
// ------------------------------------------







// ------------------------------------------
// Opportunities
// ------------------------------------------






// ------------------------------------------
// Pipeline Automation Hooks
// ------------------------------------------





// ------------------------------------------
// Platform Notes & Attachments
// ------------------------------------------

export interface PlatformNote {
  id: string;
  tenant_id: string;
  entity_type: string;
  entity_id: string;
  content: string;
  created_by?: string | null;
  updated_by?: string | null;
  created_at: string;
  updated_at: string;
}

export interface CreatePlatformNoteInput {
  entity_type: string;
  entity_id: string;
  content: string;
}

export interface UpdatePlatformNoteInput {
  content: string;
}

export interface PlatformNoteListResponse {
  items: PlatformNote[];
  total: number;
  limit: number;
  offset: number;
}

export interface PlatformAttachment {
  id: string;
  tenant_id: string;
  entity_type: string;
  entity_id: string;
  file_id: string;
  filename: string;
  mime_type: string;
  size_bytes: number;
  storage_provider: string;
  storage_path: string;
  uploader_user_id?: string | null;
  attached_by?: string | null;
  created_at: string;
}

export interface CreatePlatformAttachmentInput {
  entity_type: string;
  entity_id: string;
  file_id: string;
}

export interface PlatformAttachmentListResponse {
  items: PlatformAttachment[];
  total: number;
  limit: number;
  offset: number;
}

export interface PlatformPresignedUploadRequest {
  filename: string;
  mime_type: string;
  size_bytes: number;
  visibility?: "public" | "private";
  entity_type?: string;
}

export interface PlatformPresignedUploadResponse {
  file_id: string;
  upload_url: string;
  download_url: string;
  public_url?: string | null;
  storage_path: string;
  storage_provider: string;
}

export interface PlatformFileResponse {
  id: string;
  tenant_id: string;
  filename: string;
  mime_type: string;
  size_bytes: number;
  storage_provider: string;
  storage_path: string;
  public_url?: string | null;
  download_url: string;
  uploader_user_id?: string | null;
  created_at: string;
}

// ------------------------------------------
// Platform Tasks
// ------------------------------------------

export type PlatformTaskStatus = "pending" | "in_progress" | "completed" | "cancelled";
export type PlatformTaskPriority = "low" | "medium" | "high" | "urgent";

export interface PlatformTask {
  id: string;
  tenant_id: string;
  title: string;
  description?: string | null;
  entity_type?: string | null;
  entity_id?: string | null;
  assigned_to_user_id?: string | null;
  due_date?: string | null;
  priority: PlatformTaskPriority | string;
  status: PlatformTaskStatus | string;
  completed_at?: string | null;
  completed_by?: string | null;
  created_by?: string | null;
  updated_by?: string | null;
  created_at: string;
  updated_at: string;
}

export interface CreatePlatformTaskInput {
  title: string;
  description?: string;
  entity_type?: string;
  entity_id?: string;
  assigned_to_user_id?: string;
  due_date?: string;
  priority?: PlatformTaskPriority | string;
  status?: PlatformTaskStatus | string;
}

export interface UpdatePlatformTaskInput {
  title?: string;
  description?: string | null;
  entity_type?: string | null;
  entity_id?: string | null;
  assigned_to_user_id?: string | null;
  due_date?: string | null;
  priority?: PlatformTaskPriority | string;
  status?: PlatformTaskStatus | string;
  completed_at?: string | null;
  completed_by?: string | null;
}

export interface PlatformTaskQueryParams {
  entity_type?: string;
  entity_id?: string;
  assigned_to_user_id?: string;
  status?: string;
  priority?: string;
  search?: string;
  is_overdue?: boolean;
  limit?: number;
  offset?: number;
}

export interface PlatformTaskListResponse {
  items: PlatformTask[];
  total: number;
  limit: number;
  offset: number;
}

// ------------------------------------------
// Platform Activities & Timeline
// ------------------------------------------

export type PlatformActivityType = "call" | "meeting" | "email" | "note" | "event" | "other" | string;

export interface PlatformActivity {
  id: string;
  tenant_id: string;
  activity_type: PlatformActivityType;
  title: string;
  description?: string | null;
  entity_type?: string | null;
  entity_id?: string | null;
  user_id?: string | null;
  participant_names: string[];
  occurred_at: string;
  duration_minutes?: number | null;
  outcome?: string | null;
  metadata: Record<string, any>;
  created_by?: string | null;
  updated_by?: string | null;
  created_at: string;
  updated_at: string;
}

export interface CreatePlatformActivityInput {
  activity_type: PlatformActivityType;
  title: string;
  description?: string;
  entity_type?: string;
  entity_id?: string;
  user_id?: string;
  participant_names?: string[];
  occurred_at?: string;
  duration_minutes?: number;
  outcome?: string;
  metadata?: Record<string, any>;
}

export interface UpdatePlatformActivityInput {
  activity_type?: PlatformActivityType;
  title?: string;
  description?: string | null;
  entity_type?: string | null;
  entity_id?: string | null;
  user_id?: string | null;
  participant_names?: string[];
  occurred_at?: string;
  duration_minutes?: number | null;
  outcome?: string | null;
  metadata?: Record<string, any>;
}

export interface PlatformActivityQueryParams {
  entity_type?: string;
  entity_id?: string;
  activity_type?: string;
  user_id?: string;
  outcome?: string;
  search?: string;
  teamspace_id?: string;
  limit?: number;
  offset?: number;
}

export interface PlatformActivityListResponse {
  items: PlatformActivity[];
  total: number;
  limit: number;
  offset: number;
}

export type PlatformTimelineItemType = "activity" | "note" | "task" | "audit" | string;

export interface PlatformTimelineItem {
  id: string;
  item_type: PlatformTimelineItemType;
  subtype?: string | null;
  title: string;
  description?: string | null;
  actor_id?: string | null;
  timestamp: string;
  status?: string | null;
  metadata: Record<string, any>;
}

export interface PlatformTimelineQueryParams {
  entity_type: string;
  entity_id: string;
  types?: string;
  limit?: number;
  offset?: number;
}

export interface PlatformTimelineResponse {
  items: PlatformTimelineItem[];
  total: number;
  limit: number;
  offset: number;
}

// ------------------------------------------
// CRM Quotes & Line Items
// ------------------------------------------
















export interface GenerateAiInsightsInput {
  entity_type: string;
  entity_id: string;
  title?: string;
  status?: string;
  properties?: Record<string, any>;
  relationship_score?: any;
  recent_activities?: any[];
  open_tasks?: any[];
  notes_count?: number;
  quotes?: any[];
  prompt_type?: string;
}

export interface ExecutiveSummaryBlock {
  title: string;
  summary_text: string;
  key_takeaways: string[];
  sentiment: "positive" | "neutral" | "caution" | "negative";
  confidence_score: number;
}

export interface MetricSignal {
  label: string;
  value: string;
  status: "good" | "warning" | "neutral" | "alert";
  description: string;
}

export interface ActionSuggestion {
  id: string;
  title: string;
  description: string;
  priority: "high" | "medium" | "low";
  action_type: string;
  action_payload: Record<string, any>;
  execution_label: string;
}

export interface RiskSignal {
  id: string;
  severity: "high" | "medium" | "low";
  title: string;
  description: string;
  suggested_mitigation: string;
}

export interface DraftOutreach {
  channel: string;
  recipient_name: string;
  subject: string;
  body: string;
  talking_points: string[];
}

export interface GenerativeUiResponse {
  entity_type: string;
  entity_id: string;
  executive_summary: ExecutiveSummaryBlock;
  metric_signals: MetricSignal[];
  action_suggestions: ActionSuggestion[];
  risk_signals: RiskSignal[];
  draft_outreach?: DraftOutreach | null;
  generated_at: string;
}

export interface ExecuteAiActionInput {
  entity_type: string;
  entity_id: string;
  action_type: string;
  action_payload: Record<string, any>;
}

export interface ExecuteAiActionResponse {
  success: boolean;
  message: string;
  created_record_id?: string | null;
}











// ------------------------------------------
// CRM Sales Playbooks
// ------------------------------------------










// ==========================================
// Teamspaces Data Types (Zoho CRM Model)
// ==========================================

















export * from "./domains/quote-conversion";
export * from "./domains/sales-orders";
export * from "./domains/fulfillment";
export * from "./domains/receivables";
