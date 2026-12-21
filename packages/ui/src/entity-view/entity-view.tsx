"use client";

import React from "react";
import { CrmEntityType } from "@netgarage/api-client";
import { EntityConfig, EntitySectionId, EntityViewProps } from "./types";
import { EntityHeader } from "./entity-header";
import { EntityProperties } from "./entity-properties";
import { EntityRelationships } from "./entity-relationships";
import { EntityTimeline } from "./entity-timeline";
import { EntityNotes } from "./entity-notes";
import { EntityFiles } from "./entity-files";
import { EntityTasks } from "./entity-tasks";
import { EntityCustomFields } from "./entity-custom-fields";
import { EntityAIInsights } from "./entity-ai-insights";
import { EntityAutomation } from "./entity-automation";
import { EntityAuditHistory } from "./entity-audit-history";

const DEFAULT_SECTIONS: EntitySectionId[] = [
  "header",
  "properties",
  "relationships",
  "timeline",
  "notes",
  "files",
  "tasks",
  "custom_fields",
  "ai_insights",
  "automation",
  "audit_history",
];

const SECTION_COMPONENTS: Record<
  EntitySectionId,
  React.ComponentType<any>
> = {
  header: EntityHeader,
  properties: EntityProperties,
  relationships: EntityRelationships,
  timeline: EntityTimeline,
  notes: EntityNotes,
  files: EntityFiles,
  tasks: EntityTasks,
  custom_fields: EntityCustomFields,
  ai_insights: EntityAIInsights,
  automation: EntityAutomation,
  audit_history: EntityAuditHistory,
};

function buildConfig(
  entityType: CrmEntityType,
  overrides: Partial<EntityConfig> = {}
): EntityConfig {
  return {
    entityType,
    titleField: "name",
    sections: DEFAULT_SECTIONS,
    relationships: [],
    actions: [],
    ...overrides,
  };
}

export function EntityView({
  entityType,
  entityId,
  tenantId,
  data,
  config: configOverrides,
  fieldDefinitions,
  onFieldChange,
  onAction,
}: EntityViewProps) {
  const config = React.useMemo(
    () => buildConfig(entityType, configOverrides),
    [entityType, configOverrides]
  );

  const sectionProps = {
    entityType,
    entityId,
    tenantId,
    data,
    config,
    fieldDefinitions,
    onFieldChange,
    onAction,
  };

  return (
    <div className="space-y-6">
      {config.sections.map((sectionId) => {
        const Section = SECTION_COMPONENTS[sectionId];
        if (!Section) {
          return (
            <div
              key={sectionId}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-default)] p-4 text-sm text-[var(--ink-tertiary)]"
            >
              Unknown section: {sectionId}
            </div>
          );
        }
        return (
          <section
            key={sectionId}
            id={`entity-section-${sectionId}`}
            aria-label={sectionId.replace(/_/g, " ")}
          >
            <Section {...sectionProps} />
          </section>
        );
      })}
    </div>
  );
}
