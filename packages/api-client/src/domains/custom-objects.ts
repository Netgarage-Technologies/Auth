export type CustomObjectValue =
  | string
  | number
  | boolean
  | null
  | CustomObjectValue[]
  | { [key: string]: CustomObjectValue };
export type CustomObjectFieldType =
  | "text"
  | "number"
  | "date"
  | "boolean"
  | "select"
  | "rich_text"
  | "currency"
  | "multi_select"
  | "people"
  | "files"
  | "url"
  | "email"
  | "relationship"
  | "rollup"
  | "formula"
  | "created_at"
  | "updated_at"
  | "created_by"
  | "updated_by";

export interface CustomObjectField {
  key: string;
  label: string;
  type: CustomObjectFieldType;
  required: boolean;
  options?: string[];
  settings?: {
    archived?: boolean;
    expression?: string | null;
    target?: string | null;
    multiple?: boolean;
    reverse_of?: string | null;
    read_roles?: string[];
    edit_roles?: string[];
    read_only?: boolean;
    rollup?: {
      relationship: string;
      field: string | null;
      operation: string;
    } | null;
  };
}

export interface CustomObjectView {
  presentation?: ViewPresentation;
  key: string;
  label: string;
  columns: string[];
  status?: string | null;
}

export interface CustomObjectPermission {
  role_id: string;
  read: boolean;
  create: boolean;
  update: boolean;
  transition: boolean;
}

export interface CustomObjectState {
  key: string;
  label: string;
}

export interface CustomObjectTransition {
  key: string;
  label: string;
  from: string;
  to: string;
  role_ids: string[];
  required_fields: string[];
}

export interface CustomObjectDefinition {
  numbering?: Numbering | null;
  supplier_link: "none" | "optional" | "required";
  fields: CustomObjectField[];
  views: CustomObjectView[];
  permissions: CustomObjectPermission[];
  workflow: {
    initial: string;
    states: CustomObjectState[];
    transitions: CustomObjectTransition[];
    automations?: AutomationRule[];
    removed_rule_policy?: "cancel" | "pinned";
  };
}

export interface CustomObjectSnapshot {
  area?: string;
  id: string;
  slug: string;
  name: string;
  published_revision: number | null;
  definition: CustomObjectDefinition;
}

export interface CustomObjectSummary extends CustomObjectSnapshot {
  can_create: boolean;
  can_edit: boolean;
  can_transition: boolean;
  can_link_supplier: boolean;
  can_configure: boolean;
}

export interface CustomObjectDraft extends CustomObjectSnapshot {
  area: string;
  configuration_rights: string[];
  draft_version: number;
  published_field_keys: string[];
}

export interface CustomObjectRole {
  id: string;
  name: string;
}

export interface CustomObjectStudio {
  objects: CustomObjectDraft[];
  roles: CustomObjectRole[];
}

export interface CustomObjectRecordEvent {
  id: string | number;
  action: string;
  from_state?: string | null;
  to_state?: string | null;
  created_at: string;
}

export interface CustomObjectRecord {
  document_number?: string | null;
  id: string;
  supplier_id?: string | null;
  supplier_name?: string | null;
  values: Record<string, CustomObjectValue>;
  calculation_errors?: Record<string, string>;
  state: string;
  version: number;
  can_edit: boolean;
  allowed_transitions: string[];
  can_change_supplier: boolean;
  events?: CustomObjectRecordEvent[];
  created_at?: string;
  updated_at?: string;
}

export interface CustomObjectRecordInput {
  supplier_id?: string | null;
  values: Record<string, CustomObjectValue>;
}

export interface CustomObjectRecordsQuery {
  saved_view?: string;
  supplier_id?: string;
  search?: string;
  view?: string;
  limit?: number;
  offset?: number;
}

type AuthFetch = (
  endpoint: string,
  options?: RequestInit,
  tenantId?: string | null,
) => Promise<Response>;

const root = "/api/v1/inventory/custom-objects";
const segment = encodeURIComponent;

export function createCustomObjectsApi(authFetch: AuthFetch) {
  async function request<T>(
    path: string,
    tenantId: string,
    method = "GET",
    payload?: unknown,
  ): Promise<T> {
    const response = await authFetch(
      root + path,
      {
        method,
        ...(payload === undefined ? {} : { body: JSON.stringify(payload) }),
      },
      tenantId,
    );
    if (!response.ok) {
      const error = (await response.json().catch(() => null)) as {
        error?: string;
        details?: string;
      } | null;
      if (response.status === 409) {
        throw new Error(
          error?.error || "This was changed elsewhere. Reload and try again.",
        );
      }
      throw new Error(
        error?.details ||
          error?.error ||
          "Could not complete the custom object request.",
      );
    }
    return response.json() as Promise<T>;
  }

  return {
    uploadAttachment: async (
      slug: string,
      field: string,
      file: File,
      tenantId: string,
    ) => {
      const r = await authFetch(
        root +
          `/${segment(slug)}/attachments/${segment(field)}?name=${segment(file.name)}`,
        {
          method: "POST",
          body: file,
          headers: { "Content-Type": file.type || "application/octet-stream" },
        },
        tenantId,
      );
      if (!r.ok) {
        const e = await r.json().catch(() => null);
        throw Error(e?.error ?? "File upload failed.");
      }
      return r.json() as Promise<{ attachment_id: string; name: string }>;
    },
    downloadAttachment: async (slug: string, id: string, tenantId: string) => {
      const r = await authFetch(
        root + `/${segment(slug)}/attachments/${segment(id)}`,
        {},
        tenantId,
      );
      if (!r.ok) throw Error("Attachment is unavailable.");
      return r.blob();
    },
    preferences: (area: string, tenantId: string) =>
      request<{ version: number; definition: WorkspacePreferences }>(
        `/workspace/preferences/${segment(area)}`,
        tenantId,
      ),
    savePreferences: (
      area: string,
      data: { version: number; definition: WorkspacePreferences },
      tenantId: string,
    ) =>
      request<{ version: number; definition: WorkspacePreferences }>(
        `/workspace/preferences/${segment(area)}`,
        tenantId,
        "PUT",
        data,
      ),
    savedViews: (slug: string, tenantId: string) =>
      request<SavedWorkspaceView[]>(`/${segment(slug)}/saved-views`, tenantId),
    saveView: (
      slug: string,
      data: { id?: string; version?: number; definition: SavedViewDefinition },
      tenantId: string,
    ) =>
      request<SavedWorkspaceView>(
        `/${segment(slug)}/saved-views`,
        tenantId,
        "PUT",
        data,
      ),
    deleteView: (slug: string, id: string, tenantId: string) =>
      request(
        `/${segment(slug)}/saved-views/${segment(id)}`,
        tenantId,
        "DELETE",
      ),
    templates: (tenantId: string) =>
      request<WorkspaceTemplate[]>("/workspace/templates", tenantId),
    captureTemplate: (
      data: {
        area: string;
        name: string;
        object_ids: string[];
        page_ids: string[];
        include_preferences: boolean;
      },
      tenantId: string,
    ) =>
      request<WorkspaceTemplate>(
        "/workspace/templates",
        tenantId,
        "POST",
        data,
      ),
    instantiateTemplate: (
      id: string,
      data: {
        prefix: string;
        area: string;
        preview: boolean;
        role_map: Record<string, string>;
        user_map: Record<string, string>;
      },
      tenantId: string,
    ) =>
      request<{
        conflicts?: string[];
        can_apply?: boolean;
        objects: { id: string; version: number }[];
        pages: { slug: string; version: number }[];
        preferences?: {
          area: string;
          version: number;
          definition: WorkspacePreferences;
        }[];
      }>(
        `/workspace/templates/${segment(id)}/instantiate`,
        tenantId,
        "POST",
        data,
      ),
    publishBundle: (
      data: {
        objects: { id: string; version: number }[];
        pages: { slug: string; version: number }[];
        preferences?: {
          area: string;
          version: number;
          definition: WorkspacePreferences;
        }[];
      },
      tenantId: string,
    ) =>
      request<{ snapshot: number }>(
        "/workspace/publish",
        tenantId,
        "POST",
        data,
      ),
    schedules: (tenantId: string) =>
      request<
        {
          object_slug: string;
          rule_key: string;
          last_error: string | null;
          next_at: string;
        }[]
      >("/workspace/schedules", tenantId),
    runs: (tenantId: string) =>
      request<WorkspaceRun[]>("/workspace/runs", tenantId),
    controlRun: (id: string, action: string, tenantId: string) =>
      request(`/workspace/runs/${segment(id)}`, tenantId, "POST", { action }),
    approvals: (tenantId: string) =>
      request<WorkspaceApproval[]>("/workspace/approvals", tenantId),
    decideApproval: (
      id: string,
      decision: "approve" | "reject",
      tenantId: string,
    ) =>
      request(`/workspace/approvals/${segment(id)}`, tenantId, "POST", {
        decision,
      }),
    notifications: (tenantId: string) =>
      request<{ id: string; message: string }[]>(
        "/workspace/notifications",
        tenantId,
      ),
    linkChoices: (target: string, tenantId: string) =>
      request<{ id: string; label: string }[]>(
        `/workspace/links/${segment(target)}`,
        tenantId,
      ),
    workspaceSettings: (tenantId: string) =>
      request<WorkspaceSettings>("/workspace/settings", tenantId),
    setWorkspaceGrant: (
      grant: WorkspaceGrant,
      enabled: boolean,
      tenantId: string,
    ) => request("/workspace/grants", tenantId, "PUT", { grant, enabled }),
    pages: (studio: boolean, tenantId: string) =>
      request<WorkspacePage[]>(`/workspace/pages?studio=${studio}`, tenantId),
    savePage: (
      page: {
        area: string;
        slug: string;
        version: number | null;
        definition: WorkspacePageDefinition;
      },
      tenantId: string,
    ) => request<WorkspacePage>("/workspace/pages", tenantId, "PUT", page),
    publishPage: (slug: string, version: number, tenantId: string) =>
      request<WorkspacePage>(
        `/workspace/pages/${segment(slug)}/publish`,
        tenantId,
        "POST",
        { draft_version: version },
      ),
    list: (tenantId: string) => request<CustomObjectSummary[]>("", tenantId),
    get: (slug: string, tenantId: string) =>
      request<CustomObjectSummary>(`/${segment(slug)}`, tenantId),
    studio: (tenantId: string) =>
      request<CustomObjectStudio>("/studio", tenantId),
    createDraft: (
      data: Pick<CustomObjectSnapshot, "name" | "slug" | "definition"> & {
        area?: string;
      },
      tenantId: string,
    ) => request<CustomObjectDraft>("/studio", tenantId, "POST", data),
    getDraft: (id: string, tenantId: string) =>
      request<CustomObjectDraft>(`/studio/${segment(id)}`, tenantId),
    saveDraft: (
      id: string,
      data: Pick<CustomObjectDraft, "name" | "definition" | "draft_version">,
      tenantId: string,
    ) =>
      request<CustomObjectDraft>(
        `/studio/${segment(id)}`,
        tenantId,
        "PUT",
        data,
      ),
    deleteField: (
      id: string,
      field: string,
      version: number,
      confirmation: string,
      tenantId: string,
    ) =>
      request(
        `/studio/${segment(id)}/fields/${segment(field)}`,
        tenantId,
        "DELETE",
        { draft_version: version, confirmation },
      ),
    preview: (
      id: string,
      data: Pick<CustomObjectDraft, "name" | "definition" | "draft_version">,
      tenantId: string,
    ) =>
      request<{
        records: number;
        conflicts: number;
        samples: { record_id: string; error: string }[];
      }>(`/studio/${segment(id)}/preview`, tenantId, "POST", data),
    publish: (id: string, draftVersion: number, tenantId: string) =>
      request<CustomObjectDraft>(
        `/studio/${segment(id)}/publish`,
        tenantId,
        "POST",
        { draft_version: draftVersion },
      ),
    listRecords: (
      slug: string,
      filters: CustomObjectRecordsQuery,
      tenantId: string,
    ) => {
      const query = new URLSearchParams();
      for (const [key, value] of Object.entries(filters)) {
        if (value !== undefined && value !== "") query.set(key, String(value));
      }
      return request<{ items: CustomObjectRecord[]; total: number }>(
        `/${segment(slug)}/records?${query}`,
        tenantId,
      );
    },
    getRecord: (slug: string, id: string, tenantId: string) =>
      request<CustomObjectRecord>(
        `/${segment(slug)}/records/${segment(id)}`,
        tenantId,
      ),
    createRecord: (
      slug: string,
      data: CustomObjectRecordInput,
      tenantId: string,
    ) =>
      request<CustomObjectRecord>(
        `/${segment(slug)}/records`,
        tenantId,
        "POST",
        data,
      ),
    saveRecord: (
      slug: string,
      id: string,
      data: CustomObjectRecordInput & { version: number },
      tenantId: string,
    ) =>
      request<CustomObjectRecord>(
        `/${segment(slug)}/records/${segment(id)}`,
        tenantId,
        "PUT",
        data,
      ),
    transition: (
      slug: string,
      id: string,
      key: string,
      version: number,
      publishedRevision: number | null,
      tenantId: string,
    ) =>
      request<CustomObjectRecord>(
        `/${segment(slug)}/records/${segment(id)}/transition`,
        tenantId,
        "POST",
        {
          key,
          version,
          ...(publishedRevision == null
            ? {}
            : { published_revision: publishedRevision }),
        },
      ),
    suppliers: (slug: string, tenantId: string, search = "") =>
      request<{ id: string; name: string }[]>(
        `/${segment(slug)}/suppliers?search=${segment(search)}`,
        tenantId,
      ),
  };
}

export interface WorkspaceGrant {
  area: string;
  role_id: string;
  change_type: string;
}
export interface WorkspaceSettings {
  is_admin: boolean;
  grants: WorkspaceGrant[];
  change_types: string[];
}
export type WorkspaceBlock =
  | { type: "text" | "heading"; text: string }
  | { type: "list"; items: string[] }
  | { type: "checklist"; items: { text: string; checked: boolean }[] }
  | { type: "link" | "image" | "file"; label: string; url: string }
  | {
      type: "records";
      slug: string;
      view?: string | null;
      layout?: "table" | "board" | "calendar" | "chart" | "summary";
      group_by?: string | null;
      date_field?: string | null;
      metric?: string | null;
    }
  | { type: "form"; slug: string };
export interface WorkspacePageDefinition {
  title: string;
  read_roles: string[];
  blocks: WorkspaceBlock[];
}
export interface WorkspacePage {
  id: string;
  area: string;
  slug: string;
  version: number;
  published_revision: number | null;
  definition: WorkspacePageDefinition;
}

export interface CalculationPolicy {
  functions: string[];
  rounding_digits: number | null;
  rounding_method: "half_even" | "half_away" | "floor" | "ceil" | "truncate";
  date_mode: "calendar" | "working";
  working_days: number[];
  holidays: string[];
  empty_mode: "preserve" | "zero";
  empty_rollup: "null" | "zero";
  refresh_seconds: number;
  error_presentation: "explanatory" | "compact";
}
export interface WorkspacePreferences {
  calculations: CalculationPolicy;
  week_starts_on: number;
  locale: string;
  timezone: string;
  date_order: "ymd" | "dmy" | "mdy";
  number_grouping: boolean;
  units: Record<string, string>;
  labels: Record<string, string>;
  navigation: string[];
  personal_views: boolean;
  workflow_retry_count: number;
  workflow_retry_seconds: number;
  workflow_max_depth: number;
}
export interface Numbering {
  prefix: string;
  series: string;
  start: number;
  digits: number;
  reset: "never" | "year" | "month";
}
export interface ViewFilter {
  field: string;
  operator:
    | "equal"
    | "not_equal"
    | "greater"
    | "less"
    | "contains"
    | "empty"
    | "not_empty";
  value: CustomObjectValue;
}
export interface ViewPresentation {
  layout: "table" | "board" | "calendar" | "chart" | "summary";
  filters: ViewFilter[];
  match_mode: "all" | "any";
  sort_field?: string | null;
  descending: boolean;
  group_by?: string | null;
  date_field?: string | null;
  total_fields: string[];
  chart_metric?: string | null;
  chart_style: "bar" | "line" | "donut" | "metric_summary";
}
export interface SavedViewDefinition {
  name: string;
  columns: string[];
  presentation: ViewPresentation;
}
export interface SavedWorkspaceView {
  id: string;
  version: number;
  definition: SavedViewDefinition;
}
export type WorkflowValue =
  | { kind: "record_id" }
  | { kind: "literal"; value: CustomObjectValue }
  | { kind: "expression"; expression: string };
export type WorkflowAction =
  | { kind: "update"; values: Record<string, WorkflowValue> }
  | {
      kind: "create";
      object_slug: string;
      values: Record<string, WorkflowValue>;
    }
  | { kind: "link"; field: string; ids: string[] }
  | { kind: "assign"; field: string; user_ids: string[] }
  | { kind: "transition"; key: string }
  | {
      kind: "approval";
      transition_key: string;
      approver_ids: string[];
      mode: "all" | "any";
      ordering: "parallel" | "sequential";
      rejection_transition: string | null;
    }
  | { kind: "notify"; recipient_ids: string[]; message: string };
export interface AutomationRule {
  key: string;
  name: string;
  enabled: boolean;
  trigger:
    | {
        kind: "event";
        event: "create" | "edit" | "transition" | "relationship_changed";
      }
    | { kind: "schedule"; every_seconds: number };
  condition: string | null;
  service_user: string | null;
  actions: WorkflowAction[];
  pending_policy: "pinned" | "cancel" | "restart";
  record_change: "hold" | "continue";
  retry_count: number | null;
  retry_seconds: number | null;
  schedule_policy?: "restart" | "preserve";
  approval_change?: "reset" | "keep";
  retry_on?: "transient" | "all";
  failure_policy?: "pause" | "fail";
  missed_schedule?: "coalesce" | "catch_up";
}
export interface WorkspaceRun {
  rule_name?: string;
  id: string;
  object_id: string;
  record_id: string;
  rule_key: string;
  state: string;
  next_action: number;
  attempts: number;
  last_error: string | null;
  actor_id: string;
  revision: number;
}
export interface WorkspaceApproval {
  id: string;
  run_id: string;
  object_slug: string;
  record_id: string;
  rule_name: string;
}
export interface WorkspaceTemplate {
  id: string;
  area: string;
  name: string;
  version: number;
  definition: {
    objects: {
      slug: string;
      name: string;
      definition: CustomObjectDefinition;
    }[];
    pages: { slug: string; definition: WorkspacePageDefinition }[];
    preferences: WorkspacePreferences | null;
  };
}
