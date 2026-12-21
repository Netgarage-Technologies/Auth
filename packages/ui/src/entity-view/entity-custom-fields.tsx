"use client";

import React from "react";
import { EntitySectionChrome, EmptySection } from "./entity-section";
import { EntitySectionProps } from "./types";

function formatValue(value: any, fieldType: string): string {
  if (value === null || value === undefined) return "—";
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (Array.isArray(value)) return value.join(", ");
  if (fieldType === "date" && typeof value === "string") {
    return new Date(value).toLocaleDateString();
  }
  return String(value);
}

export function EntityCustomFields({
  data,
  fieldDefinitions,
}: EntitySectionProps) {
  const fields = fieldDefinitions?.filter(
    (f) => f.section === "properties" && !f.is_system
  ) ?? [];

  if (fields.length === 0) {
    return (
      <EntitySectionChrome title="Custom Fields">
        <EmptySection message="No custom fields defined. Add fields in CRM Settings." />
      </EntitySectionChrome>
    );
  }

  return (
    <EntitySectionChrome title="Custom Fields">
      <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-4">
        {fields.map((field) => (
          <div key={field.id}>
            <dt className="text-xs font-medium text-[var(--ink-tertiary)] uppercase tracking-wider mb-1">
              {field.label}
              {field.is_required && (
                <span className="text-[var(--status-danger)] ml-0.5">*</span>
              )}
            </dt>
            <dd className="text-sm text-[var(--ink-primary)] font-medium">
              {formatValue(data[field.slug], field.field_type)}
            </dd>
          </div>
        ))}
      </dl>
    </EntitySectionChrome>
  );
}
