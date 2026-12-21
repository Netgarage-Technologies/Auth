export interface ApprovalDeadline {
  seconds: number | null;
  mode: "elapsed" | "working";
  calendar: string;
}
export interface ApprovalCalendar {
  name: string;
  timezone: string;
  windows: { weekday: number; start_minute: number; end_minute: number }[];
  holidays: string[];
}
export interface ApprovalThreshold {
  operator: "gt" | "gte" | "lt" | "lte" | "between";
  value: string;
  upper: string | null;
}
export interface ApprovalAmount {
  basis: "subtotal" | "total";
  currency_mode: "base" | "per_currency";
  thresholds: Record<string, ApprovalThreshold>;
  missing_currency: "hold" | "miss";
}
export interface ApprovalRuleDefinition {
  key: string;
  name: string;
  priority: number;
  enabled: boolean;
  warehouse_ids: string[];
  team_ids: string[];
  cost_center_ids: string[];
  currencies: string[];
  amount: ApprovalAmount | null;
  approver_ids: string[];
  deadline: ApprovalDeadline | null;
}
export interface ApprovalPolicy {
  require_rule: boolean;
  recheck_held_on_publish: boolean;
  rules: ApprovalRuleDefinition[];
  match_mode: "first" | "all";
  execution: "parallel" | "sequential";
  no_match: "hold" | "approve" | "reject";
  rejection_status: "changes_requested" | "cancelled" | "hold";
  repeated_approver: "combine_last" | "combine_first" | "per_rule";
  pending_changes: "reroute" | "preserve";
  carry_forward: "same_rules" | "same_person" | "none";
  deadline_changes: "recalculate" | "preserve";
  deadline_anchor: "original_actionable" | "publication";
  reassignment_clock: "preserve" | "reset";
  clock_start: "actionable" | "submission";
  deadline: ApprovalDeadline;
  calendars: Record<string, ApprovalCalendar>;
  exceptions: {
    unavailable: "manual" | "backup";
    backups: Record<string, string[]>;
    on_absence: boolean;
    on_access_loss: boolean;
    on_deadline: boolean;
    repeated_overdue: "alert" | "chain";
    allow_manual_reassign: boolean;
  };
  fx: {
    base_currency: string;
    enabled_currencies: string[];
    source_priority: string[];
    fresh_seconds: number;
    cache_seconds: number;
    update_seconds: number;
    timeout_seconds: number;
    resubmission_rate: "fresh" | "original";
    reroute_rate: "reuse" | "fresh";
    base_change: "migrate" | "preserve";
    rounding_digits: number;
    rounding: "half_away" | "half_even" | "truncate" | "floor" | "ceil";
    manual_enabled: boolean;
    manual_role_ids: string[];
    manual_max_seconds: number;
    manual_scope: "pair" | "order";
    missing_rate: "retry" | "manual_review";
  };
  retry_seconds: number;
  notification_recipients: string[];
  notify_admins: boolean;
  notify_approvers: boolean;
}
export interface ApprovalAssignment {
  id: string;
  route_id: string;
  purchase_order_id: string;
  approver_id: string;
  original_approver_id: string;
  rule_keys: string[];
  position: number;
  state: string;
  actionable_at: string | null;
  original_actionable_at: string | null;
  deadline: string | null;
  calendar_key: string | null;
  decision_at: string | null;
  decision_by: string | null;
  carried_from: string | null;
  escalation_count: number;
}
export interface ApprovalTrace {
  current_route_id: string | null;
  actor_id: string;
  people: Record<string, string>;
  assignments: ApprovalAssignment[];
  routes: {
    id: string;
    policy_revision: number;
    evaluation: {
      matched_rules: string[];
      explanations: Record<string, unknown>[];
      rates: Record<string, unknown>[];
      hold_reason: string | null;
    };
    status: string;
    submitted_at: string;
    created_at: string;
  }[];
  history: {
    id: number;
    route_id: string | null;
    assignment_id: string | null;
    action: string;
    details: Record<string, unknown>;
    created_at: string;
  }[];
  calendars: Record<string, ApprovalCalendar> | null;
}
export interface ApprovalProviderState {
  currencies: Record<string, string>;
  quote_timestamp?: string | null;
  last_success?: string | null;
  last_attempt?: string | null;
  last_error?: string | null;
}
export interface ApprovalPublication {
  id: string;
  draft_version: number;
  state: string;
  error: string | null;
  created_at: string;
}
export interface ApprovalOptions {
  users: { id: string; name: string; active: boolean }[];
  warehouses: { id: string; name: string }[];
  roles: { id: string; name: string }[];
  dimensions: {
    id: string;
    kind: string;
    name: string;
    active: boolean;
    version: number;
  }[];
  provider: ApprovalProviderState;
  publication: ApprovalPublication | null;
}
export interface ApprovalManagement {
  jobs: {
    purchase_order_id: string;
    target_revision: number;
    state: string;
    attempts: number;
    error: string | null;
  }[];
  assignments: {
    id: string;
    purchase_order_id: string;
    order_number: string;
    approver_id: string;
    original_approver_id: string;
    rules: string[];
    state: string;
    actionable_at: string | null;
    original_actionable_at: string | null;
    deadline: string | null;
    calendar_key: string | null;
  }[];
  alerts: { id: string; kind: string; message: string; created_at: string }[];
  absences: { user_id: string; starts_at: string; ends_at: string }[];
  provider: ApprovalProviderState;
  publication: ApprovalPublication | null;
}
