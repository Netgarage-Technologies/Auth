"use client";

import React from "react";
import { EntitySectionChrome } from "./entity-section";
import { EntitySectionProps } from "./types";

function formatValue(value: any, fieldType: string): string {
  if (value === null || value === undefined) return "—";
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (Array.isArray(value)) return value.join(", ");
  if (fieldType === "date" && typeof value === "string") {
    return new Date(value).toLocaleDateString();
  }
  if (fieldType === "datetime" && typeof value === "string") {
    return new Date(value).toLocaleString();
  }
  return String(value);
}

export function EntityProperties({
  data,
  fieldDefinitions,
  onFieldChange,
}: EntitySectionProps) {
  const fields = fieldDefinitions?.filter(
    (f) => f.section === "properties" && f.is_system
  ) ?? [];

  if (fields.length === 0) {
    return (
      <EntitySectionChrome title="Properties">
        <p className="text-sm text-[var(--ink-tertiary)]">
          No property fields configured for this entity.
        </p>
      </EntitySectionChrome>
    );
  }

  return (
    <EntitySectionChrome title="Properties">
      <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-4">
        {fields.map((field) => (
          <div key={field.id} className="group">
            <dt className="text-xs font-medium text-[var(--ink-tertiary)] uppercase tracking-wider mb-1">
              {field.label}
              {field.is_required && (
                <span className="text-[var(--status-danger)] ml-0.5">*</span>
              )}
            </dt>
            <dd className="text-sm text-[var(--ink-primary)]">
              {onFieldChange ? (
                <input
                  type="text"
                  value={data[field.slug] ?? ""}
                  onChange={(e) => onFieldChange(field.slug, e.target.value)}
                  className="w-full h-8 px-2 rounded-md bg-[var(--canvas-inset)] border border-[var(--border-default)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--focus-ring)]"
                  aria-label={field.label}
                />
              ) : (
                <span className="font-medium">
                  {formatValue(data[field.slug], field.field_type)}
                </span>
              )}
            </dd>
          </div>
        ))}
      </dl>
    </EntitySectionChrome>
  );
}
