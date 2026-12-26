"use client";
import { useState, useEffect } from "react";
import Image from "next/image";
export function ClientBrand({ id }: { id: string }) {
  const [data, set] = useState<{
    name: string;
    verified: boolean;
    icon?: string;
    client_type: string;
  }>();
  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/client-brand?id=" + encodeURIComponent(id), {
      signal: controller.signal,
    })
      .then((r) => (r.ok ? r.json() : undefined))
      .then(set)
      .catch(() => {});
    return () => controller.abort();
  }, [id]);
  if (!data) return null;
  return (
    <div className="flex items-center gap-3">
      {data.icon && (
        <Image unoptimized src={data.icon} width={32} height={32} alt="" />
      )}
      <span>
        {data.client_type === "first_party" ? "Continue to " : "Application · "}
        {data.name} · {data.verified ? "Verified" : "Unverified"}
      </span>
    </div>
  );
}
