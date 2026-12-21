// CRM domain: entities, identity resolution, pipelines, quotes, playbooks,
// dashboard/forecast/scoring, teamspaces, and audit history.
// Split out of the former monolithic index.ts; re-exported for compatibility.

export { API_BASE_URL, fetchWithAuth } from "../transport";
import { API_BASE_URL, fetchWithAuth } from "../transport";

// ==========================================
// Types
// ==========================================

export interface CrmAuditFieldChange {
  field: string;
  from: unknown;
  to: unknown;
}

export interface CrmAuditHistoryEntry {
  id: string;
  action: string;
  actor_id: string | null;
  created_at: string;
  changes: CrmAuditFieldChange[];
  payload: Record<string, unknown> | null;
}

export interface CrmAuditHistoryResponse {
  items: CrmAuditHistoryEntry[];
  total: number;
}

export type CrmEntityType = "lead" | "contact" | "organization" | "opportunity" | "quote";

export type CrmFieldType =
  | "text"
  | "textarea"
  | "number"
  | "date"
  | "datetime"
  | "boolean"
  | "select"
  | "multiselect"
  | "email"
  | "phone"
  | "url";

export interface CrmEntityTypeResponse {
  entity_type: CrmEntityType;
  label: string;
  default_sections: string[];
}

export interface CrmFieldDefinition {
  id: string;
  tenant_id: string;
  entity_type: CrmEntityType;
  slug: string;
  label: string;
  field_type: CrmFieldType;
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

export interface CreateCrmFieldDefinitionRequest {
  entity_type: CrmEntityType;
  slug: string;
  label: string;
  field_type: CrmFieldType;
  is_required?: boolean;
  validation_rules?: Record<string, any>;
  default_value?: any;
  section?: string;
  help_text?: string;
  sort_order?: number;
}

export interface UpdateCrmFieldDefinitionRequest {
  label?: string;
  field_type?: CrmFieldType;
  is_required?: boolean;
  validation_rules?: Record<string, any>;
  default_value?: any | null;
  section?: string;
  help_text?: string | null;
  sort_order?: number;
}

export interface CrmOrganization {
  id: string;
  tenant_id: string;
  name: string;
  slug?: string | null;
  domain?: string | null;
  industry?: string | null;
  tier: string;
  status: string;
  rating?: string | null;
  phone?: string | null;
  fax?: string | null;
  email?: string | null;
  website?: string | null;
  skype_id?: string | null;
  twitter?: string | null;
  linkedin?: string | null;
  billing_address: Record<string, any>;
  shipping_address: Record<string, any>;
  annual_revenue?: number | null;
  currency?: string;
  employee_count?: number | null;
  description?: string | null;
  logo_url?: string | null;
  parent_org_id?: string | null;
  owner_user_id?: string | null;
  custom_fields: Record<string, any>;
  created_at: string;
  created_by?: string | null;
  updated_at: string;
  updated_by?: string | null;
}

export interface CreateCrmOrganizationInput {
  name: string;
  slug?: string;
  domain?: string;
  industry?: string;
  tier?: string;
  status?: string;
  rating?: string;
  phone?: string;
  fax?: string;
  email?: string;
  website?: string;
  skype_id?: string;
  twitter?: string;
  linkedin?: string;
  billing_address?: Record<string, any>;
  shipping_address?: Record<string, any>;
  annual_revenue?: number;
  currency?: string;
  employee_count?: number;
  description?: string;
  logo_url?: string;
  parent_org_id?: string;
  owner_user_id?: string;
  custom_fields?: Record<string, any>;
  [key: string]: any;
}

export interface UpdateCrmOrganizationInput {
  name?: string;
  slug?: string | null;
  domain?: string | null;
  industry?: string | null;
  tier?: string;
  status?: string;
  rating?: string | null;
  phone?: string | null;
  fax?: string | null;
  email?: string | null;
  website?: string | null;
  skype_id?: string | null;
  twitter?: string | null;
  linkedin?: string | null;
  billing_address?: Record<string, any>;
  shipping_address?: Record<string, any>;
  annual_revenue?: number | null;
  currency?: string;
  employee_count?: number | null;
  description?: string | null;
  logo_url?: string | null;
  parent_org_id?: string | null;
  owner_user_id?: string | null;
  custom_fields?: Record<string, any>;
  [key: string]: any;
}

export interface CrmOrganizationQueryParams {
  search?: string;
  status?: string;
  industry?: string;
  tier?: string;
  parent_org_id?: string;
  owner_user_id?: string;
  teamspace_id?: string;
  limit?: number;
  offset?: number;
}

export interface CrmOrganizationListResponse {
  items: CrmOrganization[];
  total: number;
  limit: number;
  offset: number;
}

export interface CrmContact {
  id: string;
  tenant_id: string;
  salutation?: string | null;
  first_name: string;
  last_name: string;
  email?: string | null;
  secondary_email?: string | null;
  email_opt_out?: boolean;
  phone?: string | null;
  mobile_phone?: string | null;
  fax?: string | null;
  website?: string | null;
  skype_id?: string | null;
  twitter?: string | null;
  linkedin?: string | null;
  title?: string | null;
  department?: string | null;
  organization_id?: string | null;
  organization_name?: string | null;
  lead_source?: string | null;
  avatar_url?: string | null;
  is_primary: boolean;
  status: string;
  address?: Record<string, any>;
  other_address?: Record<string, any>;
  description?: string | null;
  owner_user_id?: string | null;
  custom_fields: Record<string, any>;
  created_at: string;
  created_by?: string | null;
  updated_at: string;
  updated_by?: string | null;
}

export interface CreateCrmContactInput {
  salutation?: string;
  first_name: string;
  last_name: string;
  email?: string;
  secondary_email?: string;
  email_opt_out?: boolean;
  phone?: string;
  mobile_phone?: string;
  fax?: string;
  website?: string;
  skype_id?: string;
  twitter?: string;
  linkedin?: string;
  title?: string;
  department?: string;
  organization_id?: string;
  lead_source?: string;
  avatar_url?: string;
  is_primary?: boolean;
  status?: string;
  address?: Record<string, any>;
  other_address?: Record<string, any>;
  description?: string;
  owner_user_id?: string;
  custom_fields?: Record<string, any>;
  [key: string]: any;
}

export interface UpdateCrmContactInput {
  salutation?: string | null;
  first_name?: string;
  last_name?: string;
  email?: string | null;
  secondary_email?: string | null;
  email_opt_out?: boolean;
  phone?: string | null;
  mobile_phone?: string | null;
  fax?: string | null;
  website?: string | null;
  skype_id?: string | null;
  twitter?: string | null;
  linkedin?: string | null;
  title?: string | null;
  department?: string | null;
  organization_id?: string | null;
  lead_source?: string | null;
  avatar_url?: string | null;
  is_primary?: boolean;
  status?: string;
  address?: Record<string, any>;
  other_address?: Record<string, any>;
  description?: string | null;
  owner_user_id?: string | null;
  custom_fields?: Record<string, any>;
  [key: string]: any;
}

export interface CrmContactQueryParams {
  search?: string;
  organization_id?: string;
  status?: string;
  owner_user_id?: string;
  teamspace_id?: string;
  limit?: number;
  offset?: number;
}

export interface CrmContactListResponse {
  items: CrmContact[];
  total: number;
  limit: number;
  offset: number;
}

export interface IdentityMatch {
  id: string;
  name: string;
  match_type: string;
  confidence: number;
  details?: Record<string, any> | null;
}

export interface IdentityLookupRequest {
  company_name?: string;
  email?: string;
  phone?: string;
  first_name?: string;
  last_name?: string;
  domain?: string;
}

export interface IdentityLookupResponse {
  organization?: IdentityMatch | null;
  contact?: IdentityMatch | null;
}

export interface IdentitySuggestion {
  id: string;
  entity_type: "lead" | "organization" | "contact" | string;
  title: string;
  subtitle: string;
  score?: number | null;
  organization_id?: string | null;
  contact_id?: string | null;
  email?: string | null;
  details?: Record<string, any> | null;
}

export interface IdentitySuggestResponse {
  items: IdentitySuggestion[];
}

export interface CrmGlobalSearchResult {
  entity_type: "lead" | "contact" | "organization" | "opportunity" | "quote" | string;
  id: string;
  title: string;
  subtitle: string;
  href: string;
  status?: string | null;
  score?: number | null;
  amount?: number | null;
}

export interface CrmSearchResponse {
  items: CrmGlobalSearchResult[];
}

export interface CrmLead {
  id: string;
  tenant_id: string;
  salutation?: string | null;
  first_name: string;
  last_name: string;
  email?: string | null;
  secondary_email?: string | null;
  email_opt_out?: boolean;
  phone?: string | null;
  mobile_phone?: string | null;
  fax?: string | null;
  website?: string | null;
  skype_id?: string | null;
  twitter?: string | null;
  linkedin?: string | null;
  company_name?: string | null;
  title?: string | null;
  organization_id?: string | null;
  organization_name?: string | null;
  contact_id?: string | null;
  contact_name?: string | null;
  source: string;
  industry?: string | null;
  status: string;
  rating?: string | null;
  score: number;
  annual_revenue?: number | null;
  currency?: string;
  employee_count?: number | null;
  address?: Record<string, any>;
  description?: string | null;
  avatar_url?: string | null;
  owner_user_id?: string | null;
  teamspace_id?: string | null;
  converted_at?: string | null;
  converted_by?: string | null;
  converted_organization_id?: string | null;
  converted_contact_id?: string | null;
  custom_fields: Record<string, any>;
  created_at: string;
  created_by?: string | null;
  updated_at: string;
  updated_by?: string | null;
}

export interface CreateCrmLeadInput {
  salutation?: string;
  first_name: string;
  last_name: string;
  email?: string;
  secondary_email?: string;
  email_opt_out?: boolean;
  phone?: string;
  mobile_phone?: string;
  fax?: string;
  website?: string;
  skype_id?: string;
  twitter?: string;
  linkedin?: string;
  company_name?: string;
  title?: string;
  organization_id?: string;
  contact_id?: string;
  auto_resolve?: boolean;
  source?: string;
  industry?: string;
  status?: string;
  rating?: string;
  score?: number;
  annual_revenue?: number;
  currency?: string;
  employee_count?: number;
  address?: Record<string, any>;
  description?: string;
  avatar_url?: string;
  owner_user_id?: string;
  teamspace_id?: string;
  custom_fields?: Record<string, any>;
  [key: string]: any;
}

export interface UpdateCrmLeadInput {
  salutation?: string | null;
  first_name?: string;
  last_name?: string;
  email?: string | null;
  secondary_email?: string | null;
  email_opt_out?: boolean;
  phone?: string | null;
  mobile_phone?: string | null;
  fax?: string | null;
  website?: string | null;
  skype_id?: string | null;
  twitter?: string | null;
  linkedin?: string | null;
  company_name?: string | null;
  title?: string | null;
  organization_id?: string | null;
  contact_id?: string | null;
  source?: string;
  industry?: string | null;
  status?: string;
  rating?: string | null;
  score?: number;
  annual_revenue?: number | null;
  currency?: string;
  employee_count?: number | null;
  address?: Record<string, any>;
  description?: string | null;
  avatar_url?: string | null;
  owner_user_id?: string | null;
  teamspace_id?: string | null;
  custom_fields?: Record<string, any>;
  [key: string]: any;
}

export interface CrmLeadQueryParams {
  search?: string;
  status?: string;
  source?: string;
  organization_id?: string;
  contact_id?: string;
  owner_user_id?: string;
  teamspace_id?: string;
  limit?: number;
  offset?: number;
}

export interface CrmLeadListResponse {
  items: CrmLead[];
  total: number;
  limit: number;
  offset: number;
}

export interface CrmPipelineStage {
  id: string;
  tenant_id: string;
  pipeline_id: string;
  name: string;
  slug: string;
  category: "open" | "won" | "lost" | string;
  probability: number;
  color: string;
  sort_order: number;
  created_at: string;
  created_by?: string | null;
  updated_at: string;
  updated_by?: string | null;
}

export interface CrmPipeline {
  id: string;
  tenant_id: string;
  name: string;
  slug: string;
  description?: string | null;
  teamspace_id?: string | null;
  is_default: boolean;
  is_active: boolean;
  stages: CrmPipelineStage[];
  created_at: string;
  created_by?: string | null;
  updated_at: string;
  updated_by?: string | null;
}

export interface CreateCrmPipelineInput {
  name: string;
  description?: string;
  teamspace_id?: string | null;
  is_default?: boolean;
  is_active?: boolean;
  stages?: CreateCrmStageInput[];
}

export interface UpdateCrmPipelineInput {
  name?: string;
  description?: string;
  teamspace_id?: string | null;
  is_default?: boolean;
  is_active?: boolean;
}

export interface CreateCrmStageInput {
  name: string;
  category?: "open" | "won" | "lost" | string;
  probability?: number;
  color?: string;
  sort_order?: number;
}

export interface UpdateCrmStageInput {
  name?: string;
  category?: "open" | "won" | "lost" | string;
  probability?: number;
  color?: string;
  sort_order?: number;
}

export interface CrmOpportunity {
  id: string;
  tenant_id: string;
  name: string;
  pipeline_id: string;
  stage_id: string;
  organization_id?: string | null;
  primary_contact_id?: string | null;
  amount: number;
  currency: string;
  probability: number;
  expected_close_date?: string | null;
  forecast_category?: string | null;
  lead_source?: string | null;
  next_step?: string | null;
  type?: string | null;
  description?: string | null;
  closed_at?: string | null;
  status: "open" | "won" | "lost" | "abandoned" | string;
  lost_reason?: string | null;
  won_reason?: string | null;
  owner_user_id?: string | null;
  organization_name?: string | null;
  contact_name?: string | null;
  pipeline_name?: string | null;
  stage_name?: string | null;
  stage_category?: string | null;
  stage_color?: string | null;
  custom_fields: Record<string, any>;
  created_at: string;
  created_by?: string | null;
  updated_at: string;
  updated_by?: string | null;
}

export interface CreateCrmOpportunityInput {
  name: string;
  pipeline_id: string;
  stage_id: string;
  organization_id?: string;
  primary_contact_id?: string;
  amount?: number;
  currency?: string;
  probability?: number;
  expected_close_date?: string;
  forecast_category?: string;
  lead_source?: string;
  next_step?: string;
  type?: string;
  description?: string;
  owner_user_id?: string;
  custom_fields?: Record<string, any>;
  [key: string]: any;
}

export interface UpdateCrmOpportunityInput {
  name?: string;
  pipeline_id?: string;
  stage_id?: string;
  organization_id?: string | null;
  primary_contact_id?: string | null;
  amount?: number;
  currency?: string;
  probability?: number;
  expected_close_date?: string | null;
  forecast_category?: string | null;
  lead_source?: string | null;
  next_step?: string | null;
  type?: string | null;
  description?: string | null;
  status?: string;
  lost_reason?: string | null;
  won_reason?: string | null;
  owner_user_id?: string | null;
  custom_fields?: Record<string, any>;
  [key: string]: any;
}

export interface CrmOpportunityQueryParams {
  search?: string;
  pipeline_id?: string;
  stage_id?: string;
  status?: string;
  organization_id?: string;
  owner_user_id?: string;
  teamspace_id?: string;
  limit?: number;
  offset?: number;
}

export interface CrmOpportunityListResponse {
  items: CrmOpportunity[];
  total: number;
  total_pipeline_value: number;
  weighted_pipeline_value: number;
  limit: number;
  offset: number;
}

export type CrmAutomationTriggerType = "stage_enter" | "stage_exit";

export type CrmAutomationActionType =
  | "create_task"
  | "send_notification"
  | "emit_webhook"
  | "update_field";

export interface CrmAutomationHook {
  id: string;
  tenant_id: string;
  pipeline_id: string;
  stage_id: string;
  trigger_type: CrmAutomationTriggerType;
  action_type: CrmAutomationActionType;
  action_config: Record<string, any>;
  is_active: boolean;
  sort_order: number;
  created_at: string;
  created_by?: string | null;
  updated_at: string;
  updated_by?: string | null;
}

export interface CreateCrmAutomationHookInput {
  trigger_type: CrmAutomationTriggerType;
  action_type: CrmAutomationActionType;
  action_config?: Record<string, any>;
  is_active?: boolean;
  sort_order?: number;
}

export interface UpdateCrmAutomationHookInput {
  trigger_type?: CrmAutomationTriggerType;
  action_type?: CrmAutomationActionType;
  action_config?: Record<string, any>;
  is_active?: boolean;
  sort_order?: number;
}

export type CrmQuoteStatus = "draft" | "sent" | "accepted" | "declined" | "expired" | string;

export interface CrmQuoteLineItem {
  id: string;
  tenant_id: string;
  quote_id: string;
  product_reference_id?: string | null;
  item_name: string;
  description?: string | null;
  quantity: number;
  unit_price: number;
  discount_percent: number;
  tax_percent: number;
  line_total: number;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface CrmQuote {
  id: string;
  tenant_id: string;
  quote_number: string;
  title: string;
  opportunity_id?: string | null;
  organization_id?: string | null;
  contact_id?: string | null;
  status: CrmQuoteStatus;
  issue_date: string;
  expiry_date?: string | null;
  currency: string;
  subtotal: number;
  discount_amount: number;
  tax_amount: number;
  total_amount: number;
  terms_and_conditions?: string | null;
  notes?: string | null;
  description?: string | null;
  billing_address?: Record<string, any>;
  shipping_address?: Record<string, any>;
  custom_fields: Record<string, any>;
  organization_name?: string | null;
  contact_name?: string | null;
  opportunity_name?: string | null;
  line_items: CrmQuoteLineItem[];
  created_by?: string | null;
  updated_by?: string | null;
  created_at: string;
  updated_at: string;
}

export interface CreateCrmQuoteInput {
  quote_number?: string;
  title: string;
  opportunity_id?: string;
  organization_id?: string;
  contact_id?: string;
  status?: CrmQuoteStatus;
  issue_date?: string;
  expiry_date?: string;
  currency?: string;
  terms_and_conditions?: string;
  notes?: string;
  description?: string;
  billing_address?: Record<string, any>;
  shipping_address?: Record<string, any>;
  custom_fields?: Record<string, any>;
  line_items?: CreateQuoteLineItemInput[];
  [key: string]: any;
}

export interface UpdateCrmQuoteInput {
  quote_number?: string;
  title?: string;
  opportunity_id?: string | null;
  organization_id?: string | null;
  contact_id?: string | null;
  status?: CrmQuoteStatus;
  issue_date?: string;
  expiry_date?: string | null;
  currency?: string;
  terms_and_conditions?: string | null;
  notes?: string | null;
  description?: string | null;
  billing_address?: Record<string, any>;
  shipping_address?: Record<string, any>;
  custom_fields?: Record<string, any>;
  line_items?: CreateQuoteLineItemInput[];
  [key: string]: any;
}

export interface CrmQuoteQueryParams {
  search?: string;
  status?: string;
  organization_id?: string;
  opportunity_id?: string;
  contact_id?: string;
  teamspace_id?: string;
  limit?: number;
  offset?: number;
}

export interface CrmQuoteListResponse {
  items: CrmQuote[];
  total: number;
  total_value: number;
  accepted_value: number;
  limit: number;
  offset: number;
}

export type CrmHealthStatus = "excellent" | "good" | "fair" | "at_risk" | "dormant";

export type CrmScoreTrend = "improving" | "stable" | "declining";

export interface CrmScoreDimension {
  name: string;
  score: number;
  weight: number;
  description: string;
}

export interface CrmScoreBreakdown {
  recency: CrmScoreDimension;
  engagement: CrmScoreDimension;
  tasks: CrmScoreDimension;
  momentum: CrmScoreDimension;
  profile: CrmScoreDimension;
  summary: string;
}

export interface CrmRelationshipScore {
  id: string;
  tenant_id: string;
  entity_type: string;
  entity_id: string;
  score: number;
  health_status: CrmHealthStatus;
  trend: CrmScoreTrend;
  breakdown: CrmScoreBreakdown;
  last_activity_at?: string | null;
  computed_at: string;
  created_at: string;
  updated_at: string;
}

export interface CrmEntityContext {
  entity_type: string;
  entity_id: string;
  title: string;
  status?: string | null;
  properties: Record<string, any>;
  relationship_score?: CrmRelationshipScore | null;
  recent_activities: Array<{
    id: string;
    type: string;
    title: string;
    description?: string | null;
    occurred_at: string;
    outcome?: string | null;
  }>;
  open_tasks: Array<{
    id: string;
    title: string;
    status: string;
    priority: string;
    due_date?: string | null;
  }>;
  notes_count: number;
  quotes: Array<{
    id: string;
    quote_number: string;
    title: string;
    status: string;
    total_amount: number;
    currency: string;
  }>;
  related_entities: Record<string, any>;
}

export interface CrmDashboardSummary {
  total_pipeline_value: number;
  weighted_pipeline_value: number;
  open_deals_count: number;
  won_deals_count: number;
  won_revenue: number;
  win_rate_percent: number;
  total_leads_count: number;
  new_leads_count: number;
  total_accounts_count: number;
  stages: PipelineStageStat[];
  activities: ActivityVolumeStat[];
  quotes: QuotePerformanceStat;
  top_deals: TopOpportunityStat[];
  generated_at: string;
}

export interface CrmForecastQueryParams {
  period?: "monthly" | "quarterly" | string;
  start_date?: string;
  end_date?: string;
  teamspace_id?: string;
}

export interface CrmForecastResponse {
  period_type: "monthly" | "quarterly" | string;
  total_weighted_forecast: number;
  total_committed_revenue: number;
  total_best_case: number;
  total_won_revenue: number;
  open_deals_count: number;
  won_deals_count: number;
  period_buckets: ForecastPeriodBucket[];
  stages_breakdown: ForecastStageStat[];
  opportunities: ForecastOpportunityItem[];
  generated_at: string;
}

export type CrmPlaybookActionType = "send_email" | "create_task" | "log_call" | "wait";

export type CrmPlaybookEntityType = "lead" | "opportunity";

export interface CrmPlaybookStep {
  id: string;
  tenant_id: string;
  playbook_id: string;
  name: string;
  action_type: CrmPlaybookActionType;
  action_config: Record<string, any>;
  delay_hours: number;
  sort_order: number;
  created_at: string;
  created_by?: string | null;
  updated_at: string;
  updated_by?: string | null;
}

export interface CrmPlaybook {
  id: string;
  tenant_id: string;
  name: string;
  slug: string;
  description?: string | null;
  entity_type: CrmPlaybookEntityType;
  is_active: boolean;
  steps: CrmPlaybookStep[];
  created_at: string;
  created_by?: string | null;
  updated_at: string;
  updated_by?: string | null;
}

export interface CreateCrmPlaybookInput {
  name: string;
  description?: string;
  entity_type: CrmPlaybookEntityType;
  is_active?: boolean;
  steps?: CreateCrmPlaybookStepInput[];
}

export interface UpdateCrmPlaybookInput {
  name?: string;
  description?: string | null;
  entity_type?: CrmPlaybookEntityType;
  is_active?: boolean;
}

export interface CreateCrmPlaybookStepInput {
  name: string;
  action_type: CrmPlaybookActionType;
  action_config?: Record<string, any>;
  delay_hours?: number;
  sort_order?: number;
}

export interface UpdateCrmPlaybookStepInput {
  name?: string;
  action_type?: CrmPlaybookActionType;
  action_config?: Record<string, any>;
  delay_hours?: number;
  sort_order?: number;
}

export interface CrmTeamspace {
  id: string;
  tenant_id: string;
  name: string;
  slug: string;
  description?: string | null;
  icon: string;
  color: string;
  is_default: boolean;
  status: "active" | "archived";
  member_count?: number;
  leads_count?: number;
  deals_count?: number;
  pipeline_value?: number;
  created_at: string;
  updated_at: string;
}

export interface CrmTeamspaceMember {
  id: string;
  tenant_id: string;
  teamspace_id: string;
  user_id: string;
  user_email?: string | null;
  user_name?: string | null;
  role: "owner" | "admin" | "member" | "viewer";
  created_at: string;
  updated_at: string;
}

export interface CreateCrmTeamspaceInput {
  name: string;
  slug?: string;
  description?: string | null;
  icon?: string;
  color?: string;
  is_default?: boolean;
}

export interface UpdateCrmTeamspaceInput {
  name?: string;
  slug?: string;
  description?: string | null;
  icon?: string;
  color?: string;
  is_default?: boolean;
  status?: "active" | "archived";
}

export interface AddCrmTeamspaceMemberInput {
  user_id?: string;
  user_email: string;
  user_name?: string;
  role?: "owner" | "admin" | "member" | "viewer";
}

export interface TransferRecordTeamspaceInput {
  entity_type: "lead" | "contact" | "organization" | "opportunity" | "quote" | "task" | "activity";
  entity_id: string;
  target_teamspace_id: string | null;
}

export interface ConvertCrmLeadInput {
  organization_id?: string;
  organization_name?: string;
  organization_industry?: string;
  create_contact?: boolean;
  contact_title?: string;
  is_primary_contact?: boolean;
  create_opportunity?: boolean;
  opportunity_name?: string;
  pipeline_id?: string;
  stage_id?: string;
  amount?: number;
  expected_close_date?: string;
}

export interface ConvertCrmLeadResponse {
  lead_id: string;
  organization_id?: string | null;
  organization_name?: string | null;
  contact_id?: string | null;
  contact_name?: string | null;
  opportunity_id?: string | null;
  opportunity_name?: string | null;
  status: string;
}

export interface CreateQuoteLineItemInput {
  id?: string;
  product_reference_id?: string;
  item_name: string;
  description?: string;
  quantity?: number;
  unit_price?: number;
  discount_percent?: number;
  tax_percent?: number;
  sort_order?: number;
}

export interface SendCrmQuoteInput {
  recipient_email: string;
  recipient_name?: string;
  subject?: string;
  message?: string;
  attach_pdf?: boolean;
}

export interface SendCrmQuoteResponse {
  success: boolean;
  quote_id: string;
  quote_number: string;
  status: string;
  activity_id?: string | null;
  message: string;
}

export interface PipelineStageStat {
  stage_id: string;
  stage_name: string;
  stage_color: string;
  stage_order: number;
  probability: number;
  deal_count: number;
  total_amount: number;
  weighted_amount: number;
}

export interface ActivityVolumeStat {
  activity_type: string;
  count: number;
  percentage: number;
}

export interface QuotePerformanceStat {
  total_quotes: number;
  draft_count: number;
  sent_count: number;
  accepted_count: number;
  declined_count: number;
  total_quoted_value: number;
  accepted_value: number;
  acceptance_rate: number;
}

export interface TopOpportunityStat {
  id: string;
  name: string;
  amount: number;
  stage_name: string;
  stage_color: string;
  probability: number;
  organization_name?: string | null;
  expected_close_date?: string | null;
}

export interface ForecastPeriodBucket {
  period_label: string;
  start_date: string;
  end_date: string;
  deal_count: number;
  unweighted_amount: number;
  weighted_amount: number;
  committed_amount: number;
  won_amount: number;
}

export interface ForecastStageStat {
  stage_id: string;
  stage_name: string;
  stage_color: string;
  probability: number;
  deal_count: number;
  total_amount: number;
  weighted_amount: number;
}

export interface ForecastOpportunityItem {
  id: string;
  name: string;
  amount: number;
  probability: number;
  weighted_amount: number;
  stage_name: string;
  stage_color: string;
  organization_name?: string | null;
  expected_close_date?: string | null;
  is_won: boolean;
}

export interface RunCrmPlaybookInput {
  entity_type: CrmPlaybookEntityType;
  entity_id: string;
}

export interface RunCrmPlaybookResponse {
  playbook_id: string;
  entity_type: string;
  entity_id: string;
  executed_steps: number;
  created_task_ids: string[];
  created_activity_ids: string[];
}

// ==========================================
// API methods
// ==========================================

export const crmApi = {
  // ==========================================
  // CRM Endpoints
  // ==========================================

  getCrmEntityTypes: async (tenantId?: string): Promise<CrmEntityTypeResponse[]> => {
    const res = await fetchWithAuth("/api/v1/crm/entity-types", {}, tenantId);
    if (!res.ok) throw new Error("Failed to fetch CRM entity types");
    return res.json();
  },

  getCrmFieldDefinitions: async (entityType: CrmEntityType, tenantId?: string): Promise<CrmFieldDefinition[]> => {
    const res = await fetchWithAuth(`/api/v1/crm/entity-types/${entityType}/fields`, {}, tenantId);
    if (!res.ok) throw new Error(`Failed to fetch field definitions for ${entityType}`);
    return res.json();
  },

  getCrmFieldDefinition: async (id: string, tenantId?: string): Promise<CrmFieldDefinition> => {
    const res = await fetchWithAuth(`/api/v1/crm/field-definitions/${id}`, {}, tenantId);
    if (!res.ok) throw new Error("Failed to fetch field definition");
    return res.json();
  },

  createCrmFieldDefinition: async (
    data: CreateCrmFieldDefinitionRequest,
    tenantId?: string
  ): Promise<CrmFieldDefinition> => {
    const res = await fetchWithAuth(
      `/api/v1/crm/entity-types/${data.entity_type}/fields`,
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

  updateCrmFieldDefinition: async (
    id: string,
    data: UpdateCrmFieldDefinitionRequest,
    tenantId?: string
  ): Promise<CrmFieldDefinition> => {
    const res = await fetchWithAuth(
      `/api/v1/crm/field-definitions/${id}`,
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

  deleteCrmFieldDefinition: async (id: string, tenantId?: string): Promise<void> => {
    const res = await fetchWithAuth(
      `/api/v1/crm/field-definitions/${id}`,
      {
        method: "DELETE",
      },
      tenantId
    );
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.details || err.error || "Failed to delete field definition");
    }
  },

  listCrmOrganizations: async (
    params?: CrmOrganizationQueryParams,
    tenantId?: string
  ): Promise<CrmOrganizationListResponse> => {
    const query = new URLSearchParams();
    if (params?.search) query.set("search", params.search);
    if (params?.status) query.set("status", params.status);
    if (params?.industry) query.set("industry", params.industry);
    if (params?.tier) query.set("tier", params.tier);
    if (params?.parent_org_id) query.set("parent_org_id", params.parent_org_id);
    if (params?.owner_user_id) query.set("owner_user_id", params.owner_user_id);
    if (params?.teamspace_id) query.set("teamspace_id", params.teamspace_id);
    if (params?.limit) query.set("limit", params.limit.toString());
    if (params?.offset) query.set("offset", params.offset.toString());

    const queryString = query.toString() ? `?${query.toString()}` : "";
    const res = await fetchWithAuth(`/api/v1/crm/organizations${queryString}`, {}, tenantId);
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.details || err.error || "Failed to fetch CRM organizations");
    }
    return res.json();
  },

  getCrmOrganization: async (id: string, tenantId?: string): Promise<CrmOrganization> => {
    const res = await fetchWithAuth(`/api/v1/crm/organizations/${id}`, {}, tenantId);
    if (!res.ok) throw new Error("Failed to fetch CRM organization");
    return res.json();
  },

  createCrmOrganization: async (
    data: CreateCrmOrganizationInput,
    tenantId?: string
  ): Promise<CrmOrganization> => {
    const res = await fetchWithAuth(
      "/api/v1/crm/organizations",
      {
        method: "POST",
        body: JSON.stringify(data),
      },
      tenantId
    );
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.details || err.error || "Failed to create CRM organization");
    }
    return res.json();
  },

  updateCrmOrganization: async (
    id: string,
    data: UpdateCrmOrganizationInput,
    tenantId?: string
  ): Promise<CrmOrganization> => {
    const res = await fetchWithAuth(
      `/api/v1/crm/organizations/${id}`,
      {
        method: "PUT",
        body: JSON.stringify(data),
      },
      tenantId
    );
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.details || err.error || "Failed to update CRM organization");
    }
    return res.json();
  },

  deleteCrmOrganization: async (id: string, tenantId?: string): Promise<void> => {
    const res = await fetchWithAuth(
      `/api/v1/crm/organizations/${id}`,
      {
        method: "DELETE",
      },
      tenantId
    );
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.details || err.error || "Failed to delete CRM organization");
    }
  },

  listCrmContacts: async (
    params?: CrmContactQueryParams,
    tenantId?: string
  ): Promise<CrmContactListResponse> => {
    const query = new URLSearchParams();
    if (params?.search) query.set("search", params.search);
    if (params?.organization_id) query.set("organization_id", params.organization_id);
    if (params?.status) query.set("status", params.status);
    if (params?.owner_user_id) query.set("owner_user_id", params.owner_user_id);
    if (params?.teamspace_id) query.set("teamspace_id", params.teamspace_id);
    if (params?.limit) query.set("limit", params.limit.toString());
    if (params?.offset) query.set("offset", params.offset.toString());

    const queryString = query.toString() ? `?${query.toString()}` : "";
    const res = await fetchWithAuth(`/api/v1/crm/contacts${queryString}`, {}, tenantId);
    if (!res.ok) throw new Error("Failed to fetch CRM contacts");
    return res.json();
  },

  getCrmContact: async (id: string, tenantId?: string): Promise<CrmContact> => {
    const res = await fetchWithAuth(`/api/v1/crm/contacts/${id}`, {}, tenantId);
    if (!res.ok) throw new Error("Failed to fetch CRM contact");
    return res.json();
  },

  getCrmOrganizationContacts: async (
    organizationId: string,
    tenantId?: string
  ): Promise<CrmContact[]> => {
    const res = await fetchWithAuth(
      `/api/v1/crm/organizations/${organizationId}/contacts`,
      {},
      tenantId
    );
    if (!res.ok) throw new Error("Failed to fetch organization contacts");
    return res.json();
  },

  createCrmContact: async (
    data: CreateCrmContactInput,
    tenantId?: string
  ): Promise<CrmContact> => {
    const res = await fetchWithAuth(
      "/api/v1/crm/contacts",
      {
        method: "POST",
        body: JSON.stringify(data),
      },
      tenantId
    );
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.details || err.error || "Failed to create CRM contact");
    }
    return res.json();
  },

  updateCrmContact: async (
    id: string,
    data: UpdateCrmContactInput,
    tenantId?: string
  ): Promise<CrmContact> => {
    const res = await fetchWithAuth(
      `/api/v1/crm/contacts/${id}`,
      {
        method: "PUT",
        body: JSON.stringify(data),
      },
      tenantId
    );
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.details || err.error || "Failed to update CRM contact");
    }
    return res.json();
  },

  deleteCrmContact: async (id: string, tenantId?: string): Promise<void> => {
    const res = await fetchWithAuth(
      `/api/v1/crm/contacts/${id}`,
      {
        method: "DELETE",
      },
      tenantId
    );
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.details || err.error || "Failed to delete CRM contact");
    }
  },

  resolveIdentity: async (
    data: IdentityLookupRequest,
    tenantId?: string
  ): Promise<IdentityLookupResponse> => {
    const res = await fetchWithAuth(
      "/api/v1/crm/identity/resolve",
      {
        method: "POST",
        body: JSON.stringify(data),
      },
      tenantId
    );
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.details || err.error || "Failed to resolve identity");
    }
    return res.json();
  },

  suggestIdentities: async (
    q: string,
    limit?: number,
    tenantId?: string
  ): Promise<IdentitySuggestResponse> => {
    const query = new URLSearchParams();
    query.set("q", q);
    if (limit) query.set("limit", limit.toString());
    const res = await fetchWithAuth(
      `/api/v1/crm/identity/suggest?${query.toString()}`,
      {},
      tenantId
    );
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.details || err.error || "Failed to suggest identities");
    }
    return res.json();
  },

  searchCrm: async (
    q: string,
    limit?: number,
    tenantId?: string
  ): Promise<CrmSearchResponse> => {
    const query = new URLSearchParams();
    query.set("q", q);
    if (limit) query.set("limit", limit.toString());
    const res = await fetchWithAuth(
      `/api/v1/crm/search?${query.toString()}`,
      {},
      tenantId
    );
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.details || err.error || "Failed to search CRM");
    }
    return res.json();
  },

  listCrmLeads: async (
    params?: CrmLeadQueryParams,
    tenantId?: string
  ): Promise<CrmLeadListResponse> => {
    const query = new URLSearchParams();
    if (params?.search) query.set("search", params.search);
    if (params?.status) query.set("status", params.status);
    if (params?.source) query.set("source", params.source);
    if (params?.owner_user_id) query.set("owner_user_id", params.owner_user_id);
    if (params?.teamspace_id) query.set("teamspace_id", params.teamspace_id);
    if (params?.limit) query.set("limit", params.limit.toString());
    if (params?.offset) query.set("offset", params.offset.toString());

    const queryString = query.toString() ? `?${query.toString()}` : "";
    const res = await fetchWithAuth(`/api/v1/crm/leads${queryString}`, {}, tenantId);
    if (!res.ok) throw new Error("Failed to fetch CRM leads");
    return res.json();
  },

  getCrmLead: async (id: string, tenantId?: string): Promise<CrmLead> => {
    const res = await fetchWithAuth(`/api/v1/crm/leads/${id}`, {}, tenantId);
    if (!res.ok) throw new Error("Failed to fetch CRM lead");
    return res.json();
  },

  getCrmEntityAuditHistory: async (
    entityType: "leads" | "contacts" | "organizations" | "opportunities" | "quotes",
    id: string,
    limit?: number,
    tenantId?: string
  ): Promise<CrmAuditHistoryResponse> => {
    const query = limit ? `?limit=${limit}` : "";
    const res = await fetchWithAuth(
      `/api/v1/crm/${entityType}/${id}/audit-history${query}`,
      {},
      tenantId
    );
    if (!res.ok) throw new Error("Failed to fetch audit history");
    return res.json();
  },

  createCrmLead: async (
    data: CreateCrmLeadInput,
    tenantId?: string
  ): Promise<CrmLead> => {
    const res = await fetchWithAuth(
      "/api/v1/crm/leads",
      {
        method: "POST",
        body: JSON.stringify(data),
      },
      tenantId
    );
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.details || err.error || "Failed to create CRM lead");
    }
    return res.json();
  },

  updateCrmLead: async (
    id: string,
    data: UpdateCrmLeadInput,
    tenantId?: string
  ): Promise<CrmLead> => {
    const res = await fetchWithAuth(
      `/api/v1/crm/leads/${id}`,
      {
        method: "PUT",
        body: JSON.stringify(data),
      },
      tenantId
    );
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.details || err.error || "Failed to update CRM lead");
    }
    return res.json();
  },

  deleteCrmLead: async (id: string, tenantId?: string): Promise<void> => {
    const res = await fetchWithAuth(
      `/api/v1/crm/leads/${id}`,
      {
        method: "DELETE",
      },
      tenantId
    );
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.details || err.error || "Failed to delete CRM lead");
    }
  },

  convertCrmLead: async (
    id: string,
    data: ConvertCrmLeadInput,
    tenantId?: string
  ): Promise<ConvertCrmLeadResponse> => {
    const res = await fetchWithAuth(
      `/api/v1/crm/leads/${id}/convert`,
      {
        method: "POST",
        body: JSON.stringify(data),
      },
      tenantId
    );
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.details || err.error || "Failed to convert CRM lead");
    }
    return res.json();
  },

  listCrmPipelines: async (
    paramsOrTenantId?: { teamspace_id?: string } | string,
    tenantId?: string
  ): Promise<CrmPipeline[]> => {
    let effectiveTenantId = tenantId;
    let queryParams: { teamspace_id?: string } | undefined = undefined;

    if (typeof paramsOrTenantId === "string") {
      effectiveTenantId = paramsOrTenantId;
    } else if (paramsOrTenantId && typeof paramsOrTenantId === "object") {
      queryParams = paramsOrTenantId;
    }

    const query = new URLSearchParams();
    if (queryParams?.teamspace_id) {
      query.set("teamspace_id", queryParams.teamspace_id);
    }
    const queryStr = query.toString() ? `?${query.toString()}` : "";
    const res = await fetchWithAuth(`/api/v1/crm/pipelines${queryStr}`, {}, effectiveTenantId);
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.details || err.error || "Failed to fetch CRM pipelines");
    }
    return res.json();
  },

  getCrmPipeline: async (id: string, tenantId?: string): Promise<CrmPipeline> => {
    const res = await fetchWithAuth(`/api/v1/crm/pipelines/${id}`, {}, tenantId);
    if (!res.ok) throw new Error("Failed to fetch CRM pipeline");
    return res.json();
  },

  createCrmPipeline: async (
    data: CreateCrmPipelineInput,
    tenantId?: string
  ): Promise<CrmPipeline> => {
    const res = await fetchWithAuth(
      "/api/v1/crm/pipelines",
      {
        method: "POST",
        body: JSON.stringify(data),
      },
      tenantId
    );
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.details || err.error || "Failed to create CRM pipeline");
    }
    return res.json();
  },

  updateCrmPipeline: async (
    id: string,
    data: UpdateCrmPipelineInput,
    tenantId?: string
  ): Promise<CrmPipeline> => {
    const res = await fetchWithAuth(
      `/api/v1/crm/pipelines/${id}`,
      {
        method: "PUT",
        body: JSON.stringify(data),
      },
      tenantId
    );
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.details || err.error || "Failed to update CRM pipeline");
    }
    return res.json();
  },

  deleteCrmPipeline: async (id: string, tenantId?: string): Promise<void> => {
    const res = await fetchWithAuth(
      `/api/v1/crm/pipelines/${id}`,
      {
        method: "DELETE",
      },
      tenantId
    );
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.details || err.error || "Failed to delete CRM pipeline");
    }
  },

  createCrmStage: async (
    pipelineId: string,
    data: CreateCrmStageInput,
    tenantId?: string
  ): Promise<CrmPipelineStage> => {
    const res = await fetchWithAuth(
      `/api/v1/crm/pipelines/${pipelineId}/stages`,
      {
        method: "POST",
        body: JSON.stringify(data),
      },
      tenantId
    );
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.details || err.error || "Failed to create CRM stage");
    }
    return res.json();
  },

  updateCrmStage: async (
    stageId: string,
    data: UpdateCrmStageInput,
    tenantId?: string
  ): Promise<CrmPipelineStage> => {
    const res = await fetchWithAuth(
      `/api/v1/crm/pipeline-stages/${stageId}`,
      {
        method: "PUT",
        body: JSON.stringify(data),
      },
      tenantId
    );
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.details || err.error || "Failed to update CRM stage");
    }
    return res.json();
  },

  deleteCrmStage: async (stageId: string, tenantId?: string): Promise<void> => {
    const res = await fetchWithAuth(
      `/api/v1/crm/pipeline-stages/${stageId}`,
      {
        method: "DELETE",
      },
      tenantId
    );
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.details || err.error || "Failed to delete CRM stage");
    }
  },

  reorderCrmStages: async (
    pipelineId: string,
    stageIds: string[],
    tenantId?: string
  ): Promise<void> => {
    const res = await fetchWithAuth(
      `/api/v1/crm/pipelines/${pipelineId}/stages/reorder`,
      {
        method: "PUT",
        body: JSON.stringify({ stage_ids: stageIds }),
      },
      tenantId
    );
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.details || err.error || "Failed to reorder CRM stages");
    }
  },

  listCrmOpportunities: async (
    params?: CrmOpportunityQueryParams,
    tenantId?: string
  ): Promise<CrmOpportunityListResponse> => {
    const query = new URLSearchParams();
    if (params?.search) query.set("search", params.search);
    if (params?.pipeline_id) query.set("pipeline_id", params.pipeline_id);
    if (params?.stage_id) query.set("stage_id", params.stage_id);
    if (params?.status) query.set("status", params.status);
    if (params?.organization_id) query.set("organization_id", params.organization_id);
    if (params?.owner_user_id) query.set("owner_user_id", params.owner_user_id);
    if (params?.teamspace_id) query.set("teamspace_id", params.teamspace_id);
    if (params?.limit) query.set("limit", params.limit.toString());
    if (params?.offset) query.set("offset", params.offset.toString());

    const queryString = query.toString() ? `?${query.toString()}` : "";
    const res = await fetchWithAuth(`/api/v1/crm/opportunities${queryString}`, {}, tenantId);
    if (!res.ok) throw new Error("Failed to fetch CRM opportunities");
    return res.json();
  },

  getCrmOpportunity: async (id: string, tenantId?: string): Promise<CrmOpportunity> => {
    const res = await fetchWithAuth(`/api/v1/crm/opportunities/${id}`, {}, tenantId);
    if (!res.ok) throw new Error("Failed to fetch CRM opportunity");
    return res.json();
  },

  createCrmOpportunity: async (
    data: CreateCrmOpportunityInput,
    tenantId?: string
  ): Promise<CrmOpportunity> => {
    const res = await fetchWithAuth(
      "/api/v1/crm/opportunities",
      {
        method: "POST",
        body: JSON.stringify(data),
      },
      tenantId
    );
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.details || err.error || "Failed to create CRM opportunity");
    }
    return res.json();
  },

  updateCrmOpportunity: async (
    id: string,
    data: UpdateCrmOpportunityInput,
    tenantId?: string
  ): Promise<CrmOpportunity> => {
    const res = await fetchWithAuth(
      `/api/v1/crm/opportunities/${id}`,
      {
        method: "PUT",
        body: JSON.stringify(data),
      },
      tenantId
    );
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.details || err.error || "Failed to update CRM opportunity");
    }
    return res.json();
  },

  moveCrmOpportunityStage: async (
    id: string,
    stageId: string,
    probability?: number,
    tenantId?: string
  ): Promise<CrmOpportunity> => {
    const res = await fetchWithAuth(
      `/api/v1/crm/opportunities/${id}/stage`,
      {
        method: "PUT",
        body: JSON.stringify({ stage_id: stageId, probability }),
      },
      tenantId
    );
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.details || err.error || "Failed to move CRM opportunity stage");
    }
    return res.json();
  },

  closeCrmOpportunityWon: async (
    id: string,
    reason?: string,
    tenantId?: string
  ): Promise<CrmOpportunity> => {
    const res = await fetchWithAuth(
      `/api/v1/crm/opportunities/${id}/close-won`,
      {
        method: "POST",
        body: JSON.stringify({ reason }),
      },
      tenantId
    );
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.details || err.error || "Failed to close CRM opportunity as won");
    }
    return res.json();
  },

  closeCrmOpportunityLost: async (
    id: string,
    reason?: string,
    tenantId?: string
  ): Promise<CrmOpportunity> => {
    const res = await fetchWithAuth(
      `/api/v1/crm/opportunities/${id}/close-lost`,
      {
        method: "POST",
        body: JSON.stringify({ reason }),
      },
      tenantId
    );
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.details || err.error || "Failed to close CRM opportunity as lost");
    }
    return res.json();
  },

  deleteCrmOpportunity: async (id: string, tenantId?: string): Promise<void> => {
    const res = await fetchWithAuth(
      `/api/v1/crm/opportunities/${id}`,
      {
        method: "DELETE",
      },
      tenantId
    );
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.details || err.error || "Failed to delete CRM opportunity");
    }
  },

  listCrmStageAutomationHooks: async (
    stageId: string,
    tenantId?: string
  ): Promise<CrmAutomationHook[]> => {
    const res = await fetchWithAuth(
      `/api/v1/crm/pipeline-stages/${stageId}/automation-hooks`,
      {},
      tenantId
    );
    if (!res.ok) throw new Error("Failed to fetch CRM automation hooks");
    return res.json();
  },

  getCrmAutomationHook: async (
    id: string,
    tenantId?: string
  ): Promise<CrmAutomationHook> => {
    const res = await fetchWithAuth(
      `/api/v1/crm/automation-hooks/${id}`,
      {},
      tenantId
    );
    if (!res.ok) throw new Error("Failed to fetch CRM automation hook");
    return res.json();
  },

  createCrmAutomationHook: async (
    stageId: string,
    data: CreateCrmAutomationHookInput,
    tenantId?: string
  ): Promise<CrmAutomationHook> => {
    const res = await fetchWithAuth(
      `/api/v1/crm/pipeline-stages/${stageId}/automation-hooks`,
      {
        method: "POST",
        body: JSON.stringify(data),
      },
      tenantId
    );
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.details || err.error || "Failed to create automation hook");
    }
    return res.json();
  },

  updateCrmAutomationHook: async (
    id: string,
    data: UpdateCrmAutomationHookInput,
    tenantId?: string
  ): Promise<CrmAutomationHook> => {
    const res = await fetchWithAuth(
      `/api/v1/crm/automation-hooks/${id}`,
      {
        method: "PUT",
        body: JSON.stringify(data),
      },
      tenantId
    );
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.details || err.error || "Failed to update automation hook");
    }
    return res.json();
  },

  deleteCrmAutomationHook: async (
    id: string,
    tenantId?: string
  ): Promise<void> => {
    const res = await fetchWithAuth(
      `/api/v1/crm/automation-hooks/${id}`,
      {
        method: "DELETE",
      },
      tenantId
    );
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.details || err.error || "Failed to delete automation hook");
    }
  },

  // ==========================================
  // CRM Quotes & Line Items
  // ==========================================

  listCrmQuotes: async (
    params: CrmQuoteQueryParams = {},
    tenantId?: string
  ): Promise<CrmQuoteListResponse> => {
    const query = new URLSearchParams();
    if (params.search) query.set("search", params.search);
    if (params.status) query.set("status", params.status);
    if (params.organization_id) query.set("organization_id", params.organization_id);
    if (params.opportunity_id) query.set("opportunity_id", params.opportunity_id);
    if (params.contact_id) query.set("contact_id", params.contact_id);
    if (params.teamspace_id) query.set("teamspace_id", params.teamspace_id);
    if (params.limit !== undefined) query.set("limit", String(params.limit));
    if (params.offset !== undefined) query.set("offset", String(params.offset));

    const res = await fetchWithAuth(`/api/v1/crm/quotes?${query.toString()}`, {}, tenantId);
    if (!res.ok) throw new Error("Failed to fetch quotes");
    return res.json();
  },

  getCrmQuote: async (id: string, tenantId?: string): Promise<CrmQuote> => {
    const res = await fetchWithAuth(`/api/v1/crm/quotes/${id}`, {}, tenantId);
    if (!res.ok) throw new Error("Failed to fetch quote");
    return res.json();
  },

  createCrmQuote: async (
    data: CreateCrmQuoteInput,
    tenantId?: string
  ): Promise<CrmQuote> => {
    const res = await fetchWithAuth(
      "/api/v1/crm/quotes",
      {
        method: "POST",
        body: JSON.stringify(data),
      },
      tenantId
    );
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.details || err.error || "Failed to create quote");
    }
    return res.json();
  },

  updateCrmQuote: async (
    id: string,
    data: UpdateCrmQuoteInput,
    tenantId?: string
  ): Promise<CrmQuote> => {
    const res = await fetchWithAuth(
      `/api/v1/crm/quotes/${id}`,
      {
        method: "PUT",
        body: JSON.stringify(data),
      },
      tenantId
    );
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.details || err.error || "Failed to update quote");
    }
    return res.json();
  },

  deleteCrmQuote: async (id: string, tenantId?: string): Promise<void> => {
    const res = await fetchWithAuth(
      `/api/v1/crm/quotes/${id}`,
      {
        method: "DELETE",
      },
      tenantId
    );
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.details || err.error || "Failed to delete quote");
    }
  },

  downloadCrmQuotePdf: async (id: string, tenantId?: string): Promise<Blob> => {
    const res = await fetchWithAuth(`/api/v1/crm/quotes/${id}/pdf`, {}, tenantId);
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.details || err.error || "Failed to download quote PDF");
    }
    return res.blob();
  },

  sendCrmQuote: async (
    id: string,
    data: SendCrmQuoteInput,
    tenantId?: string
  ): Promise<SendCrmQuoteResponse> => {
    const res = await fetchWithAuth(
      `/api/v1/crm/quotes/${id}/send`,
      {
        method: "POST",
        body: JSON.stringify(data),
      },
      tenantId
    );
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.details || err.error || "Failed to send quote");
    }
    return res.json();
  },

  // ==========================================
  // CRM Dashboard Analytics
  // ==========================================

  getCrmDashboardSummary: async (
    tenantId?: string,
    teamspaceId?: string | null
  ): Promise<CrmDashboardSummary> => {
    const query = new URLSearchParams();
    if (teamspaceId) query.append("teamspace_id", teamspaceId);
    const qs = query.toString() ? `?${query.toString()}` : "";
    const res = await fetchWithAuth(`/api/v1/crm/dashboard/summary${qs}`, {}, tenantId);
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.details || err.error || "Failed to fetch CRM dashboard metrics");
    }
    return res.json();
  },

  // ==========================================
  // CRM Revenue Forecasting
  // ==========================================

  getCrmForecast: async (
    params: CrmForecastQueryParams = {},
    tenantId?: string
  ): Promise<CrmForecastResponse> => {
    const query = new URLSearchParams();
    if (params.period) query.append("period", params.period);
    if (params.start_date) query.append("start_date", params.start_date);
    if (params.end_date) query.append("end_date", params.end_date);

    const qs = query.toString();
    const url = `/api/v1/crm/forecast${qs ? `?${qs}` : ""}`;
    const res = await fetchWithAuth(url, {}, tenantId);
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.details || err.error || "Failed to fetch revenue forecast");
    }
    return res.json();
  },

  // ==========================================
  // CRM Relationship Scoring
  // ==========================================

  getCrmRelationshipScore: async (
    entityType: string,
    entityId: string,
    tenantId?: string
  ): Promise<CrmRelationshipScore> => {
    const res = await fetchWithAuth(
      `/api/v1/crm/${entityType}/${entityId}/score`,
      {},
      tenantId
    );
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.details || err.error || "Failed to fetch relationship score");
    }
    return res.json();
  },

  recalculateCrmRelationshipScore: async (
    entityType: string,
    entityId: string,
    tenantId?: string
  ): Promise<CrmRelationshipScore> => {
    const res = await fetchWithAuth(
      `/api/v1/crm/${entityType}/${entityId}/score/recalculate`,
      {
        method: "POST",
      },
      tenantId
    );
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.details || err.error || "Failed to recalculate relationship score");
    }
    return res.json();
  },

  getCrmEntityContext: async (
    entityType: string,
    entityId: string,
    tenantId?: string
  ): Promise<CrmEntityContext> => {
    const res = await fetchWithAuth(
      `/api/v1/crm/${entityType}/${entityId}/context`,
      {},
      tenantId
    );
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.details || err.error || "Failed to fetch entity context");
    }
    return res.json();
  },

  // ==========================================
  // CRM Sales Playbooks
  // ==========================================

  listCrmPlaybooks: async (
    entityType?: CrmPlaybookEntityType,
    tenantId?: string
  ): Promise<CrmPlaybook[]> => {
    const query = new URLSearchParams();
    if (entityType) query.set("entity_type", entityType);
    const queryString = query.toString() ? `?${query.toString()}` : "";
    const res = await fetchWithAuth(`/api/v1/crm/playbooks${queryString}`, {}, tenantId);
    if (!res.ok) throw new Error("Failed to fetch CRM playbooks");
    return res.json();
  },

  getCrmPlaybook: async (id: string, tenantId?: string): Promise<CrmPlaybook> => {
    const res = await fetchWithAuth(`/api/v1/crm/playbooks/${id}`, {}, tenantId);
    if (!res.ok) throw new Error("Failed to fetch CRM playbook");
    return res.json();
  },

  createCrmPlaybook: async (
    data: CreateCrmPlaybookInput,
    tenantId?: string
  ): Promise<CrmPlaybook> => {
    const res = await fetchWithAuth(
      "/api/v1/crm/playbooks",
      {
        method: "POST",
        body: JSON.stringify(data),
      },
      tenantId
    );
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.details || err.error || "Failed to create playbook");
    }
    return res.json();
  },

  updateCrmPlaybook: async (
    id: string,
    data: UpdateCrmPlaybookInput,
    tenantId?: string
  ): Promise<CrmPlaybook> => {
    const res = await fetchWithAuth(
      `/api/v1/crm/playbooks/${id}`,
      {
        method: "PUT",
        body: JSON.stringify(data),
      },
      tenantId
    );
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.details || err.error || "Failed to update playbook");
    }
    return res.json();
  },

  deleteCrmPlaybook: async (id: string, tenantId?: string): Promise<void> => {
    const res = await fetchWithAuth(
      `/api/v1/crm/playbooks/${id}`,
      {
        method: "DELETE",
      },
      tenantId
    );
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.details || err.error || "Failed to delete playbook");
    }
  },

  createCrmPlaybookStep: async (
    playbookId: string,
    data: CreateCrmPlaybookStepInput,
    tenantId?: string
  ): Promise<CrmPlaybookStep> => {
    const res = await fetchWithAuth(
      `/api/v1/crm/playbooks/${playbookId}/steps`,
      {
        method: "POST",
        body: JSON.stringify(data),
      },
      tenantId
    );
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.details || err.error || "Failed to create playbook step");
    }
    return res.json();
  },

  updateCrmPlaybookStep: async (
    stepId: string,
    data: UpdateCrmPlaybookStepInput,
    tenantId?: string
  ): Promise<CrmPlaybookStep> => {
    const res = await fetchWithAuth(
      `/api/v1/crm/playbook-steps/${stepId}`,
      {
        method: "PUT",
        body: JSON.stringify(data),
      },
      tenantId
    );
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.details || err.error || "Failed to update playbook step");
    }
    return res.json();
  },

  deleteCrmPlaybookStep: async (stepId: string, tenantId?: string): Promise<void> => {
    const res = await fetchWithAuth(
      `/api/v1/crm/playbook-steps/${stepId}`,
      {
        method: "DELETE",
      },
      tenantId
    );
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.details || err.error || "Failed to delete playbook step");
    }
  },

  reorderCrmPlaybookSteps: async (
    playbookId: string,
    stepIds: string[],
    tenantId?: string
  ): Promise<void> => {
    const res = await fetchWithAuth(
      `/api/v1/crm/playbooks/${playbookId}/steps/reorder`,
      {
        method: "PUT",
        body: JSON.stringify({ step_ids: stepIds }),
      },
      tenantId
    );
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.details || err.error || "Failed to reorder playbook steps");
    }
  },

  runCrmPlaybook: async (
    id: string,
    data: RunCrmPlaybookInput,
    tenantId?: string
  ): Promise<RunCrmPlaybookResponse> => {
    const res = await fetchWithAuth(
      `/api/v1/crm/playbooks/${id}/run`,
      {
        method: "POST",
        body: JSON.stringify(data),
      },
      tenantId
    );
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.details || err.error || "Failed to run playbook");
    }
    return res.json();
  },

  // ==========================================

  listCrmTeamspaces: async (tenantId?: string): Promise<CrmTeamspace[]> => {
    const res = await fetchWithAuth("/api/v1/crm/teamspaces", {}, tenantId);
    if (!res.ok) throw new Error("Failed to fetch teamspaces");
    return res.json();
  },

  getCrmTeamspace: async (id: string, tenantId?: string): Promise<CrmTeamspace> => {
    const res = await fetchWithAuth(`/api/v1/crm/teamspaces/${id}`, {}, tenantId);
    if (!res.ok) throw new Error("Failed to fetch teamspace");
    return res.json();
  },

  createCrmTeamspace: async (
    data: CreateCrmTeamspaceInput,
    tenantId?: string
  ): Promise<CrmTeamspace> => {
    const res = await fetchWithAuth(
      "/api/v1/crm/teamspaces",
      {
        method: "POST",
        body: JSON.stringify(data),
      },
      tenantId
    );
    if (!res.ok) throw new Error("Failed to create teamspace");
    return res.json();
  },

  updateCrmTeamspace: async (
    id: string,
    data: UpdateCrmTeamspaceInput,
    tenantId?: string
  ): Promise<CrmTeamspace> => {
    const res = await fetchWithAuth(
      `/api/v1/crm/teamspaces/${id}`,
      {
        method: "PUT",
        body: JSON.stringify(data),
      },
      tenantId
    );
    if (!res.ok) throw new Error("Failed to update teamspace");
    return res.json();
  },

  deleteCrmTeamspace: async (id: string, tenantId?: string): Promise<void> => {
    const res = await fetchWithAuth(
      `/api/v1/crm/teamspaces/${id}`,
      {
        method: "DELETE",
      },
      tenantId
    );
    if (!res.ok) throw new Error("Failed to delete teamspace");
  },

  listCrmTeamspaceMembers: async (
    teamspaceId: string,
    tenantId?: string
  ): Promise<CrmTeamspaceMember[]> => {
    const res = await fetchWithAuth(`/api/v1/crm/teamspaces/${teamspaceId}/members`, {}, tenantId);
    if (!res.ok) throw new Error("Failed to fetch teamspace members");
    return res.json();
  },

  addCrmTeamspaceMember: async (
    teamspaceId: string,
    data: AddCrmTeamspaceMemberInput,
    tenantId?: string
  ): Promise<CrmTeamspaceMember> => {
    const res = await fetchWithAuth(
      `/api/v1/crm/teamspaces/${teamspaceId}/members`,
      {
        method: "POST",
        body: JSON.stringify(data),
      },
      tenantId
    );
    if (!res.ok) throw new Error("Failed to add teamspace member");
    return res.json();
  },

  updateCrmTeamspaceMemberRole: async (
    teamspaceId: string,
    memberId: string,
    role: "owner" | "admin" | "member" | "viewer",
    tenantId?: string
  ): Promise<CrmTeamspaceMember> => {
    const res = await fetchWithAuth(
      `/api/v1/crm/teamspaces/${teamspaceId}/members/${memberId}`,
      {
        method: "PUT",
        body: JSON.stringify({ role }),
      },
      tenantId
    );
    if (!res.ok) throw new Error("Failed to update member role");
    return res.json();
  },

  removeCrmTeamspaceMember: async (
    teamspaceId: string,
    memberId: string,
    tenantId?: string
  ): Promise<void> => {
    const res = await fetchWithAuth(
      `/api/v1/crm/teamspaces/${teamspaceId}/members/${memberId}`,
      {
        method: "DELETE",
      },
      tenantId
    );
    if (!res.ok) throw new Error("Failed to remove teamspace member");
  },

  transferRecordTeamspace: async (
    data: TransferRecordTeamspaceInput,
    tenantId?: string
  ): Promise<void> => {
    const res = await fetchWithAuth(
      "/api/v1/crm/teamspaces/transfer",
      {
        method: "POST",
        body: JSON.stringify(data),
      },
      tenantId
    );
    if (!res.ok) throw new Error("Failed to transfer record");
  },
};
