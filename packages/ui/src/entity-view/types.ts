import { CrmEntityType, CrmFieldDefinition } from "@netgarage/api-client";
import React from "react";

export type EntitySectionId =
  | "header"
  | "properties"
  | "relationships"
  | "timeline"
  | "notes"
  | "files"
  | "tasks"
  | "custom_fields"
  | "ai_insights"
  | "automation"
  | "audit_history";

export interface EntityRelationship {
  entity_type: string;
  label: string;
  count?: number;
  href?: string;
  items?: Array<{ id: string; label: string; href?: string; meta?: string }>;
}

export interface EntityAction {
  id: string;
  label: string;
  icon?: React.ElementType;
  variant?: "primary" | "secondary" | "destructive";
  onClick?: () => void;
  href?: string;
}

export interface EntityConfig {
  entityType: CrmEntityType;
  titleField: string;
  subtitleField?: string;
  statusField?: string;
  ownerField?: string;
  sections: EntitySectionId[];
  relationships?: EntityRelationship[];
  actions?: EntityAction[];
}

export interface EntityViewProps {
  entityType: CrmEntityType;
  entityId: string;
  tenantId?: string;
  data: Record<string, any>;
  config?: Partial<EntityConfig>;
  fieldDefinitions?: CrmFieldDefinition[];
  onFieldChange?: (fieldSlug: string, value: any) => void;
  onAction?: (actionId: string) => void;
}

export interface EntitySectionProps {
  entityType: CrmEntityType;
  entityId: string;
  tenantId?: string;
  data: Record<string, any>;
  config: EntityConfig;
  fieldDefinitions?: CrmFieldDefinition[];
  onFieldChange?: (fieldSlug: string, value: any) => void;
  onAction?: (actionId: string) => void;
}
