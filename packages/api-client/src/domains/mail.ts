import { fetchWithAuth } from "../index";

// ============================================================================
// MAIL DOMAIN TYPES
// ============================================================================

export interface MailDomain {
  id: string;
  tenant_id: string;
  domain_name: string;
  status: "pending" | "verified" | "failed";
  verification_token: string;
  mx_status: "pending" | "verified" | "failed";
  spf_status: "pending" | "verified" | "failed";
  dkim_status: "pending" | "verified" | "failed";
  dkim_selector: string;
  dkim_public_key?: string;
  dmarc_status: "pending" | "verified" | "failed";
  is_default: boolean;
  is_active: boolean;
  resend_domain_id?: string;
  dns_records_json?: DnsRecordRecommendation[];
  created_at: string;
  updated_at: string;
}

export interface CreateMailDomainInput {
  domain_name: string;
}

export interface DnsRecordRecommendation {
  record_type: "MX" | "TXT" | "CNAME";
  host: string;
  value: string;
  priority?: number;
  status: "verified" | "pending" | "failed";
}

export interface VerifyDomainResponse {
  domain_id: string;
  domain_name: string;
  status: "pending" | "verified" | "failed";
  mx_status: "pending" | "verified" | "failed";
  spf_status: "pending" | "verified" | "failed";
  dkim_status: "pending" | "verified" | "failed";
  dmarc_status: "pending" | "verified" | "failed";
  dns_records: DnsRecordRecommendation[];
}

export interface Mailbox {
  id: string;
  tenant_id: string;
  user_id?: string;
  domain_id?: string;
  email_address: string;
  display_name: string;
  type: "personal" | "user" | "shared" | "alias" | "service";
  signature_html?: string;
  signature_text?: string;
  is_default: boolean;
  is_active: boolean;
  storage_used_bytes: number;
  created_at: string;
  updated_at: string;
}

export interface CreateMailboxInput {
  email_address: string;
  display_name: string;
  user_id?: string;
  domain_id?: string;
  type?: "personal" | "user" | "shared" | "alias" | "service";
  signature_html?: string;
  signature_text?: string;
  is_default?: boolean;
}

export interface UpdateMailboxInput {
  display_name?: string;
  signature_html?: string;
  signature_text?: string;
  is_default?: boolean;
  is_active?: boolean;
}

export interface MailFolder {
  id: string;
  tenant_id: string;
  mailbox_id: string;
  parent_id?: string;
  name: string;
  slug: string;
  folder_type: "system" | "custom" | "smart";
  system_role?: "inbox" | "sent" | "drafts" | "archive" | "trash" | "spam" | "starred";
  color?: string;
  icon?: string;
  sort_order: number;
  unread_count: number;
  total_count: number;
  created_at: string;
  updated_at: string;
}

export interface CreateMailFolderInput {
  mailbox_id: string;
  name: string;
  color?: string;
  icon?: string;
  parent_id?: string;
}

export interface EmailRecipient {
  name?: string;
  email: string;
}

export interface MailThread {
  id: string;
  tenant_id: string;
  mailbox_id: string;
  external_thread_id?: string;
  subject: string;
  normalized_subject: string;
  snippet: string;
  last_message_at: string;
  message_count: number;
  unread_count: number;
  has_attachments: boolean;
  is_starred: boolean;
  participants: EmailRecipient[];
  current_folder_id?: string;
  snoozed_until?: string;
  created_at: string;
  updated_at: string;
}

export interface MailThreadDetail extends MailThread {
  messages: MailMessage[];
}

export interface MailAttachment {
  id: string;
  tenant_id: string;
  message_id: string;
  filename: string;
  content_type: string;
  size_bytes: number;
  storage_key: string;
  is_inline: boolean;
  content_id?: string;
  created_at: string;
}

export interface MailMessage {
  id: string;
  tenant_id: string;
  mailbox_id: string;
  thread_id: string;
  folder_id?: string;
  message_id: string;
  in_reply_to?: string;
  references_header?: string;
  from_address: string;
  from_name?: string;
  to_recipients: EmailRecipient[];
  cc_recipients: EmailRecipient[];
  bcc_recipients: EmailRecipient[];
  reply_to?: string;
  subject: string;
  snippet: string;
  body_text: string;
  body_html: string;
  raw_headers: Record<string, any>;
  is_read: boolean;
  is_starred: boolean;
  is_draft: boolean;
  is_outbound: boolean;
  delivery_status: "draft" | "sending" | "sent" | "delivered" | "bounced" | "failed" | "scheduled";
  external_id?: string;
  delivery_error?: string;
  sent_at?: string;
  received_at: string;
  scheduled_at?: string;
  opened_at?: string;
  open_count?: number;
  click_count?: number;
  tracking_token?: string;
  created_at: string;
  updated_at: string;
  attachments?: MailAttachment[];
}

export interface SendMailMessageInput {
  mailbox_id: string;
  to: EmailRecipient[];
  cc?: EmailRecipient[];
  bcc?: EmailRecipient[];
  subject: string;
  body_text?: string;
  body_html?: string;
  thread_id?: string;
  in_reply_to?: string;
  references?: string;
  draft_id?: string;
  scheduled_at?: string;
  track_opens?: boolean;
  track_clicks?: boolean;
  attachments?: {
    filename: string;
    content_type: string;
    size_bytes: number;
    storage_key: string;
    is_inline?: boolean;
    content_id?: string;
  }[];
}

export interface SaveMailDraftInput {
  mailbox_id: string;
  draft_id?: string;
  to?: EmailRecipient[];
  cc?: EmailRecipient[];
  bcc?: EmailRecipient[];
  subject?: string;
  body_text?: string;
  body_html?: string;
  thread_id?: string;
}

export interface MailTemplate {
  id: string;
  tenant_id: string;
  mailbox_id?: string;
  name: string;
  shortcut?: string;
  subject: string;
  body_html: string;
  body_text: string;
  category: string;
  is_shared: boolean;
  created_by?: string;
  created_at: string;
  updated_at: string;
}

export interface CreateMailTemplateInput {
  mailbox_id?: string;
  name: string;
  shortcut?: string;
  subject: string;
  body_html: string;
  body_text: string;
  category: string;
  is_shared?: boolean;
}

export interface UpdateMailTemplateInput {
  name?: string;
  shortcut?: string;
  subject?: string;
  body_html?: string;
  body_text?: string;
  category?: string;
  is_shared?: boolean;
}

export interface AutoResponderConfig {
  id: string;
  tenant_id: string;
  mailbox_id: string;
  is_enabled: boolean;
  subject: string;
  body_html: string;
  body_text: string;
  starts_at?: string;
  ends_at?: string;
  created_at: string;
  updated_at: string;
}

export interface UpdateAutoResponderInput {
  is_enabled: boolean;
  subject?: string;
  body_html?: string;
  body_text?: string;
  starts_at?: string | null;
  ends_at?: string | null;
}

export interface MailThreadListQuery {
  mailbox_id?: string;
  folder_id?: string;
  folder_slug?: string;
  is_starred?: boolean;
  is_unread?: boolean;
  search?: string;
  limit?: number;
  offset?: number;
}

export interface BatchMoveThreadsInput {
  thread_ids: string[];
  target_folder_id: string;
}

export interface BatchReadThreadsInput {
  thread_ids: string[];
  is_read: boolean;
}

export interface BatchDeleteThreadsInput {
  thread_ids: string[];
}

export interface BatchOperationResponse {
  success: boolean;
  affected: number;
}

// ============================================================================
// MAIL API CLIENT
// ============================================================================

export const mailApi = {
  listDomains: async (tenantId?: string): Promise<MailDomain[]> => {
    const res = await fetchWithAuth("/api/v1/mail/domains", {}, tenantId);
    if (!res.ok) throw new Error("Failed to fetch mail domains");
    return res.json();
  },

  listMailDomains: async (tenantId?: string): Promise<MailDomain[]> => {
    return mailApi.listDomains(tenantId);
  },

  createDomain: async (data: CreateMailDomainInput, tenantId?: string): Promise<MailDomain> => {
    const res = await fetchWithAuth(
      "/api/v1/mail/domains",
      {
        method: "POST",
        body: JSON.stringify(data),
      },
      tenantId
    );
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.details || err.error || "Failed to create domain");
    }
    return res.json();
  },

  createMailDomain: async (domain: string | CreateMailDomainInput, tenantId?: string): Promise<MailDomain> => {
    const data = typeof domain === "string" ? { domain_name: domain } : domain;
    return mailApi.createDomain(data, tenantId);
  },

  verifyDomain: async (domainId: string, tenantId?: string): Promise<VerifyDomainResponse> => {
    const res = await fetchWithAuth(
      `/api/v1/mail/domains/${domainId}/verify`,
      { method: "POST" },
      tenantId
    );
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.details || err.error || "Failed to verify domain");
    }
    return res.json();
  },

  verifyMailDomain: async (domainId: string, tenantId?: string): Promise<VerifyDomainResponse> => {
    return mailApi.verifyDomain(domainId, tenantId);
  },

  deleteDomain: async (domainId: string, tenantId?: string): Promise<void> => {
    const res = await fetchWithAuth(
      `/api/v1/mail/domains/${domainId}`,
      { method: "DELETE" },
      tenantId
    );
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.details || err.error || "Failed to delete domain");
    }
  },

  deleteMailDomain: async (domainId: string, tenantId?: string): Promise<void> => {
    return mailApi.deleteDomain(domainId, tenantId);
  },

  listMailboxes: async (tenantId?: string): Promise<Mailbox[]> => {
    const res = await fetchWithAuth("/api/v1/mail/mailboxes", {}, tenantId);
    if (!res.ok) throw new Error("Failed to fetch mailboxes");
    return res.json();
  },

  createMailbox: async (data: CreateMailboxInput, tenantId?: string): Promise<Mailbox> => {
    const res = await fetchWithAuth(
      "/api/v1/mail/mailboxes",
      {
        method: "POST",
        body: JSON.stringify(data),
      },
      tenantId
    );
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.details || err.error || "Failed to create mailbox");
    }
    return res.json();
  },

  updateMailbox: async (id: string, data: UpdateMailboxInput, tenantId?: string): Promise<Mailbox> => {
    const res = await fetchWithAuth(
      `/api/v1/mail/mailboxes/${id}`,
      {
        method: "PUT",
        body: JSON.stringify(data),
      },
      tenantId
    );
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.details || err.error || "Failed to update mailbox");
    }
    return res.json();
  },

  listMailFolders: async (mailboxId: string, tenantId?: string): Promise<MailFolder[]> => {
    const res = await fetchWithAuth(`/api/v1/mail/mailboxes/${mailboxId}/folders`, {}, tenantId);
    if (!res.ok) throw new Error("Failed to fetch mail folders");
    return res.json();
  },

  createMailFolder: async (data: CreateMailFolderInput, tenantId?: string): Promise<MailFolder> => {
    const res = await fetchWithAuth(
      "/api/v1/mail/folders",
      {
        method: "POST",
        body: JSON.stringify(data),
      },
      tenantId
    );
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.details || err.error || "Failed to create folder");
    }
    return res.json();
  },

  listMailThreads: async (query: MailThreadListQuery, tenantId?: string): Promise<{ items: MailThread[]; total: number }> => {
    const params = new URLSearchParams();
    if (query.mailbox_id) params.set("mailbox_id", query.mailbox_id);
    if (query.folder_id) params.set("folder_id", query.folder_id);
    if (query.folder_slug) params.set("folder_slug", query.folder_slug);
    if (query.is_starred !== undefined) params.set("is_starred", String(query.is_starred));
    if (query.is_unread !== undefined) params.set("is_unread", String(query.is_unread));
    if (query.search) params.set("search", query.search);
    if (query.limit) params.set("limit", String(query.limit));
    if (query.offset) params.set("offset", String(query.offset));

    const qs = params.toString();
    const res = await fetchWithAuth(`/api/v1/mail/threads${qs ? `?${qs}` : ""}`, {}, tenantId);
    if (!res.ok) throw new Error("Failed to fetch mail threads");
    return res.json();
  },

  getMailThread: async (threadId: string, tenantId?: string): Promise<MailThreadDetail> => {
    const res = await fetchWithAuth(`/api/v1/mail/threads/${threadId}`, {}, tenantId);
    if (!res.ok) throw new Error("Failed to fetch mail thread detail");
    return res.json();
  },

  batchMoveThreads: async (data: BatchMoveThreadsInput, tenantId?: string): Promise<BatchOperationResponse> => {
    const res = await fetchWithAuth(
      "/api/v1/mail/threads/batch-move",
      {
        method: "POST",
        body: JSON.stringify(data),
      },
      tenantId
    );
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.details || err.error || "Failed to batch move threads");
    }
    return res.json();
  },

  batchReadThreads: async (data: BatchReadThreadsInput, tenantId?: string): Promise<BatchOperationResponse> => {
    const res = await fetchWithAuth(
      "/api/v1/mail/threads/batch-read",
      {
        method: "POST",
        body: JSON.stringify(data),
      },
      tenantId
    );
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.details || err.error || "Failed to batch mark threads read/unread");
    }
    return res.json();
  },

  batchDeleteThreads: async (data: BatchDeleteThreadsInput, tenantId?: string): Promise<BatchOperationResponse> => {
    const res = await fetchWithAuth(
      "/api/v1/mail/threads/batch-delete",
      {
        method: "POST",
        body: JSON.stringify(data),
      },
      tenantId
    );
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.details || err.error || "Failed to batch delete threads");
    }
    return res.json();
  },

  sendMailMessage: async (data: SendMailMessageInput, tenantId?: string): Promise<MailMessage> => {
    const res = await fetchWithAuth(
      "/api/v1/mail/messages/send",
      {
        method: "POST",
        body: JSON.stringify(data),
      },
      tenantId
    );
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.details || err.error || "Failed to send mail message");
    }
    return res.json();
  },

  saveMailDraft: async (data: SaveMailDraftInput, tenantId?: string): Promise<MailMessage> => {
    const res = await fetchWithAuth(
      "/api/v1/mail/messages/draft",
      {
        method: "POST",
        body: JSON.stringify(data),
      },
      tenantId
    );
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.details || err.error || "Failed to save draft");
    }
    return res.json();
  },

  toggleMailRead: async (messageId: string, isRead: boolean, tenantId?: string): Promise<void> => {
    const res = await fetchWithAuth(
      `/api/v1/mail/messages/${messageId}/read`,
      {
        method: "PUT",
        body: JSON.stringify({ is_read: isRead }),
      },
      tenantId
    );
    if (!res.ok) throw new Error("Failed to update read status");
  },

  toggleMailStar: async (messageId: string, isStarred: boolean, tenantId?: string): Promise<void> => {
    const res = await fetchWithAuth(
      `/api/v1/mail/messages/${messageId}/star`,
      {
        method: "PUT",
        body: JSON.stringify({ is_starred: isStarred }),
      },
      tenantId
    );
    if (!res.ok) throw new Error("Failed to update star status");
  },

  moveMailMessage: async (messageId: string, folderId: string, tenantId?: string): Promise<void> => {
    const res = await fetchWithAuth(
      `/api/v1/mail/messages/${messageId}/folder`,
      {
        method: "PUT",
        body: JSON.stringify({ folder_id: folderId }),
      },
      tenantId
    );
    if (!res.ok) throw new Error("Failed to move message");
  },

  deleteMailMessage: async (messageId: string, tenantId?: string): Promise<void> => {
    const res = await fetchWithAuth(
      `/api/v1/mail/messages/${messageId}`,
      { method: "DELETE" },
      tenantId
    );
    if (!res.ok) throw new Error("Failed to delete message");
  },

  snoozeMailThread: async (threadId: string, snoozedUntil: string | null, tenantId?: string): Promise<MailThread> => {
    const res = await fetchWithAuth(
      `/api/v1/mail/threads/${threadId}/snooze`,
      {
        method: "PUT",
        body: JSON.stringify({ snoozed_until: snoozedUntil }),
      },
      tenantId
    );
    if (!res.ok) throw new Error("Failed to snooze thread");
    return res.json();
  },

  listMailTemplates: async (params?: { mailbox_id?: string; category?: string }, tenantId?: string): Promise<MailTemplate[]> => {
    const qs = new URLSearchParams();
    if (params?.mailbox_id) qs.set("mailbox_id", params.mailbox_id);
    if (params?.category) qs.set("category", params.category);
    const res = await fetchWithAuth(`/api/v1/mail/templates${qs.toString() ? `?${qs.toString()}` : ""}`, {}, tenantId);
    if (!res.ok) throw new Error("Failed to fetch mail templates");
    return res.json();
  },

  createMailTemplate: async (data: CreateMailTemplateInput, tenantId?: string): Promise<MailTemplate> => {
    const res = await fetchWithAuth(
      "/api/v1/mail/templates",
      {
        method: "POST",
        body: JSON.stringify(data),
      },
      tenantId
    );
    if (!res.ok) throw new Error("Failed to create mail template");
    return res.json();
  },

  updateMailTemplate: async (templateId: string, data: UpdateMailTemplateInput, tenantId?: string): Promise<MailTemplate> => {
    const res = await fetchWithAuth(
      `/api/v1/mail/templates/${templateId}`,
      {
        method: "PUT",
        body: JSON.stringify(data),
      },
      tenantId
    );
    if (!res.ok) throw new Error("Failed to update mail template");
    return res.json();
  },

  deleteMailTemplate: async (templateId: string, tenantId?: string): Promise<void> => {
    const res = await fetchWithAuth(
      `/api/v1/mail/templates/${templateId}`,
      { method: "DELETE" },
      tenantId
    );
    if (!res.ok) throw new Error("Failed to delete mail template");
  },

  getAutoResponder: async (mailboxId: string, tenantId?: string): Promise<AutoResponderConfig> => {
    const res = await fetchWithAuth(`/api/v1/mail/mailboxes/${mailboxId}/auto-responder`, {}, tenantId);
    if (!res.ok) throw new Error("Failed to fetch auto-responder configuration");
    return res.json();
  },

  updateAutoResponder: async (mailboxId: string, data: UpdateAutoResponderInput, tenantId?: string): Promise<AutoResponderConfig> => {
    const res = await fetchWithAuth(
      `/api/v1/mail/mailboxes/${mailboxId}/auto-responder`,
      {
        method: "PUT",
        body: JSON.stringify(data),
      },
      tenantId
    );
    if (!res.ok) throw new Error("Failed to update auto-responder configuration");
    return res.json();
  },
};
