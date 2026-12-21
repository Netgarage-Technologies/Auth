import assert from "node:assert/strict";
import { NextRequest } from "next/server";
import { resolveAppUrl } from "../../ui/src/utils";
import { createAuthMiddleware } from "../src/middleware";

const originalAuth = process.env.NEXT_PUBLIC_AUTH_URL;
const originalRoot = process.env.NEXT_PUBLIC_ROOT_DOMAIN;
let checks = 0;
function equal(actual: unknown, expected: unknown) {
  assert.equal(actual, expected);
  checks += 1;
}
try {
  process.env.NEXT_PUBLIC_AUTH_URL = "http://127.0.0.1:3010";
  delete process.env.NEXT_PUBLIC_ROOT_DOMAIN;
  equal(resolveAppUrl(3000), "http://127.0.0.1:3000");
  equal(resolveAppUrl("http://localhost:3001"), "http://127.0.0.1:3001");
  equal(resolveAppUrl("http://localhost:3001", "/security"), "http://127.0.0.1:3001/security");
  equal(resolveAppUrl("http://localhost:3002/leads?q=test#results"), "http://127.0.0.1:3002/leads?q=test#results");
  equal(resolveAppUrl("https://inventory.netgarage.in/stock"), "http://127.0.0.1:3004/stock");
  equal(resolveAppUrl("/profile"), "/profile");
  equal(resolveAppUrl("https://example.com/help?q=one"), "https://example.com/help?q=one");
  const response = createAuthMiddleware()(new NextRequest("http://localhost:3004/purchase-orders?view=mine", {
    headers: { host: "127.0.0.1:3004" },
  }));
  const redirect = new URL(response.headers.get("location")!);
  equal(redirect.origin, "http://127.0.0.1:3010");
  equal(redirect.searchParams.get("redirect_url"), "http://127.0.0.1:3004/purchase-orders?view=mine");
  process.env.NEXT_PUBLIC_AUTH_URL = "https://auth.netgarage.in";
  equal(resolveAppUrl(3004), "https://inventory.netgarage.in");
  equal(resolveAppUrl("http://localhost:3006/settings"), "https://mail.netgarage.in/settings");
  equal(resolveAppUrl("https://crm.netgarage.in/leads"), "https://crm.netgarage.in/leads");
  process.env.NEXT_PUBLIC_AUTH_URL = "https://auth.example.co.in";
  equal(resolveAppUrl(3001), "https://settings.example.co.in");
  console.log(`${checks} app URL and login-return checks passed`);
} finally {
  if (originalAuth === undefined) delete process.env.NEXT_PUBLIC_AUTH_URL;
  else process.env.NEXT_PUBLIC_AUTH_URL = originalAuth;
  if (originalRoot === undefined) delete process.env.NEXT_PUBLIC_ROOT_DOMAIN;
  else process.env.NEXT_PUBLIC_ROOT_DOMAIN = originalRoot;
}
