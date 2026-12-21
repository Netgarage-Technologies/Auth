"use client";

import React from "react";
import { ChevronRight, Link2 } from "lucide-react";
import { EntitySectionChrome, EmptySection } from "./entity-section";
import { EntitySectionProps } from "./types";

export function EntityRelationships({ config }: EntitySectionProps) {
  const relationships = config.relationships ?? [];

  return (
    <EntitySectionChrome title="Relationships">
      {relationships.length === 0 ? (
        <EmptySection message="No related entities yet." />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {relationships.map((rel, idx) => (
            <a
              key={`${rel.entity_type}-${idx}`}
              href={rel.href || "#"}
              className="group flex items-center justify-between rounded-lg border border-[var(--border-subtle)] bg-[var(--canvas-subtle)] p-3 hover:border-[var(--border-default)] hover:bg-[var(--surface-hover)] transition-colors"
            >
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-[var(--surface-default)] border border-[var(--border-subtle)] flex items-center justify-center text-[var(--ink-tertiary)]">
                  <Link2 size={14} />
                </div>
                <div>
                  <p className="text-sm font-medium text-[var(--ink-primary)]">{rel.label}</p>
                  <p className="text-xs text-[var(--ink-tertiary)] capitalize">
                    {rel.count !== undefined ? `${rel.count} ${rel.entity_type}` : rel.entity_type}
                  </p>
                </div>
              </div>
              <ChevronRight size={16} className="text-[var(--ink-tertiary)] group-hover:text-[var(--ink-primary)]" />
            </a>
          ))}
        </div>
      )}
    </EntitySectionChrome>
  );
}
