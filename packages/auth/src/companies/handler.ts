import { dashboard, manageAccess } from "./dashboard";
import { randomUUID, timingSafeEqual } from "node:crypto";
import { getAuthServer, getProviderServer, getIdentityPool } from "../server";
import { sendAuthEmail } from "../email";
import {
  Companies,
  CompanyError,
  companyEnabled,
  authOrigin,
  text,
  type Actor,
} from "./store";
import {
  applicationIdentity,
  accessSnapshot,
  reconcileCompany,
  suspend,
  introspectAccessToken,
} from "./access";
import { approveApplication, drainDeliveries } from "./webhooks";

async function json(request: Request): Promise<Record<string, unknown>> {
  if (!request.headers.get("content-type")?.startsWith("application/json"))
    throw new CompanyError(415, "JSON required");
  const reader = request.body?.getReader();
  let total = 0;
  const chunks: Uint8Array[] = [];
  if (reader)
    for (;;) {
      const next = await reader.read();
      if (next.done) break;
      total += next.value.length;
      if (total > 16384) {
        await reader.cancel();
        throw new CompanyError(413, "Request too large");
      }
      chunks.push(next.value);
    }
  try {
    const value = JSON.parse(Buffer.concat(chunks).toString());
    if (!value || typeof value !== "object" || Array.isArray(value))
      throw new Error();
    return value;
  } catch {
    throw new CompanyError(400, "Invalid JSON");
  }
}
async function browser(request: Request, store: Companies): Promise<Actor> {
  if (
    request.headers.get("sec-fetch-site") === "cross-site" ||
    (request.method !== "GET" && request.headers.get("origin") !== authOrigin())
  )
    throw new CompanyError(403, "Same-origin request required");
  const session = await getAuthServer().api.getSession({
    headers: request.headers,
  });
  if (!session) throw new CompanyError(401, "Sign in required");
  if (
    request.method === "POST" &&
    /company-operators|[/](role|create-role|transfer|remove|application)$/.test(
      new URL(request.url).pathname,
    ) &&
    Date.now() - new Date(session.session.createdAt).getTime() > 600000
  )
    throw new CompanyError(403, "Sign in again to manage access");
  const user = session.user;
  const actor: Actor = {
    headers: request.headers,
    id: user.id,
    email: user.email,
    verified: user.emailVerified,
    operator: (process.env.AUTH_PROVIDER_ADMIN_EMAILS || "")
      .split(",")
      .some((v) => v.trim().toLowerCase() === user.email.toLowerCase()),
  };
  await store.active(store.pool, actor);
  return actor;
}
export async function handleCompanies(request: Request) {
  const requestId = randomUUID();
  const reply = (value: unknown, status = 200) =>
    Response.json(value, {
      status,
      headers: {
        "Cache-Control": "no-store",
        "X-Request-Id": requestId,
        "Referrer-Policy": "no-referrer",
      },
    });
  if (!companyEnabled()) return reply({ error: "Not found" }, 404);
  const store = new Companies(getIdentityPool());
  const url = new URL(request.url);
  const segments = url.pathname.split("/").filter(Boolean);
  try {
    if (segments[1] === "company-access") {
      if (request.method !== "GET")
        throw new CompanyError(405, "Method not allowed");
      const { actor, client } = await applicationIdentity(
        request,
        store,
        (basic, token) =>
          introspectAccessToken(getProviderServer(), basic, token),
      );
      const id = url.searchParams.get("company_id") || undefined;
      if (url.searchParams.get("snapshot") === "members" && id)
        return reply(await reconcileCompany(store, client, actor, id));
      return reply(await accessSnapshot(store, client, actor, id));
    }
    if (segments[1] === "company-worker") {
      const provided = request.headers.get("authorization") || "";
      const expected = `Bearer ${process.env.CRON_SECRET || ""}`;
      if (
        !process.env.CRON_SECRET ||
        provided.length !== expected.length ||
        !timingSafeEqual(Buffer.from(provided), Buffer.from(expected))
      )
        throw new CompanyError(401, "Worker authentication required");
      if (!["GET", "POST"].includes(request.method))
        throw new CompanyError(405, "Method not allowed");
      return reply(await drainDeliveries(store));
    }
    const actor = await browser(request, store);
    await store.limit(store.pool, `browser:${actor.id}`, 120, 60);
    if (segments[1] === "company-operators") {
      if (!actor.operator)
        throw new CompanyError(403, "Provider operator required");
      if (request.method === "GET" && url.searchParams.has("view"))
        return reply(await dashboard(store, actor, url.searchParams));
      if (request.method === "GET")
        return reply({
          applications: (
            await store.pool.query(
              "SELECT client_id,name,active,webhook_url,key_id FROM company_identity.application ORDER BY name LIMIT 100",
            )
          ).rows,
          deliveries: (
            await store.pool.query(
              "SELECT state,count(*)::int count FROM company_identity.delivery GROUP BY state",
            )
          ).rows,
        });
      if (request.method !== "POST")
        throw new CompanyError(405, "Method not allowed");
      const input = await json(request);
      if (
        ["client", "revoke", "revokeAll", "projectStatus"].includes(
          String(input.action),
        )
      )
        return reply(await manageAccess(store, actor, input, requestId));
      if (input.action === "application")
        return reply(await approveApplication(store, actor, input, requestId));
      if (input.action === "drain") return reply(await drainDeliveries(store));
      if (
        input.action !== "status" ||
        !["user", "company"].includes(String(input.kind)) ||
        typeof input.active !== "boolean"
      )
        throw new CompanyError(400, "Invalid action");
      return reply(
        await suspend(
          store,
          actor,
          input.kind as "user" | "company",
          text(input.target, 256),
          input.active,
          requestId,
        ),
      );
    }
    const id = segments[3];
    const action = segments[4];
    if (request.method === "GET")
      return reply(
        id
          ? await store.details(actor, id)
          : { companies: await store.list(actor) },
      );
    if (request.method !== "POST")
      throw new CompanyError(405, "Method not allowed");
    const input = await json(request);
    if (id === "accept-invitation")
      return reply(await store.accept(actor, input.secret, requestId));
    if (!id)
      return reply(await store.create(actor, input.name, requestId), 201);
    if (action === "invite") {
      const invitation = await store.invite(
        actor,
        id,
        input.email,
        input.role,
        requestId,
      );
      try {
        await sendAuthEmail(
          invitation.email,
          "Your NetGarage company invitation",
          `${authOrigin()}/company-invitation#${invitation.secret}`,
        );
      } catch {
        await store.transaction(async (db) => {
          await db.query(
            "SELECT id FROM company_identity.company WHERE id=$1 FOR UPDATE",
            [id],
          );
          const revoked = await db.query(
            "UPDATE company_identity.invitation SET status='canceled' WHERE id=$1 AND company_id=$2 AND inviter=$3 AND status='pending' RETURNING id",
            [invitation.id, id, actor.id],
          );
          if (revoked.rowCount)
            await store.emit(
              db,
              actor,
              id,
              "invitation.revoked",
              invitation.id,
              requestId,
              { reason: "email_delivery_failed" },
            );
        });
        throw new CompanyError(
          503,
          "Invitation could not be delivered; retry later",
        );
      }
      return reply({ id: invitation.id }, 201);
    }
    return reply(await store.change(actor, id, action || "", input, requestId));
  } catch (error) {
    if (error instanceof CompanyError)
      return reply({ error: error.message }, error.status);
    if ((error as { code?: string }).code === "23514")
      return reply(
        { error: "Company ownership constraint prevented this change" },
        409,
      );
    // Never log request bodies, invitation fragments or credentials.
    console.error("Company identity request failed", requestId);
    return reply(
      { error: "Company service unavailable", request_id: requestId },
      503,
    );
  }
}
export { drainDeliveries } from "./webhooks";
