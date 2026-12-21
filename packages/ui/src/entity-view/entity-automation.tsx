"use client";

import React from "react";
import { Zap } from "lucide-react";
import { EntitySectionChrome, EmptySection } from "./entity-section";
import { EntitySectionProps } from "./types";

export function EntityAutomation({ entityType, entityId }: EntitySectionProps) {
  return (
    <EntitySectionChrome title="Automation">
      <EmptySection
        message="Sales playbooks and workflow automations will be available once playbooks are implemented."
        action={
          <span className="inline-flex items-center gap-1.5 text-xs text-[var(--ink-tertiary)]">
            <Zap size={14} />
            Entity: {entityType} / {entityId}
          </span>
        }
      />
    </EntitySectionChrome>
  );
}
