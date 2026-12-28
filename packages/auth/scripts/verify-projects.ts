import { Companies } from "../src/companies/store";
import { dashboard, manageAccess } from "../src/companies/dashboard";
import { createProjectProxy } from "../src/project-proxy";
import assert from "node:assert/strict";
import { randomBytes, randomUUID } from "node:crypto";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { readFile } from "node:fs/promises";
import { Pool } from "pg";
import { createServer } from "node:http";
import { getMigrations } from "better-auth/db/migration";
import { createAuth } from "../src/server-config";
import { createProviderAuth } from "../src/provider-config";
import {
  createProjectAuth,
  createProjectPool,
  projectCredentials,
  projectRequest,
  type Project,
} from "../src/projects";

async function main() {
  const url = new URL(process.env.AUTH_PROVIDER_TEST_ADMIN_URL || "");
  assert.equal(url.hostname, "127.0.0.1");
  const admin = new Pool({ connectionString: url.href });
  const prefix = "ng_test_" + randomUUID().replaceAll("-", "").slice(0, 16);
  const role = prefix + "_runtime";
  const databaseNames = [
    prefix + "_control",
    prefix + "_alpha",
    prefix + "_bravo",
  ];
  const nameSql = (name: string) => '"' + name + '"';
  const connection = (name: string, user?: string) => {
    const target = new URL(url);
    target.pathname = "/" + name;
    if (user) {
      target.username = user;
      target.password = "";
    } // Disposable trust-authenticated fixture.
    return target.href;
  };
  const projects: Project[] = ["alpha", "bravo"].map((slug, i) => ({
    slug,
    name: slug,
    origin: "http://127.0.0.1:" + String(3990 + i),
    enabled: true,
    netgarage_login: false,
  }));
  const config = Object.fromEntries(
    projects.map((p, i) => [
      p.slug,
      {
        database: connection(databaseNames[i + 1], role),
        proxyKey: randomBytes(32).toString("base64url"),
        secret: randomBytes(32).toString("base64url"),
      },
    ]),
  );
  Object.assign(process.env, {
    AUTH_PROJECT_DATABASES: JSON.stringify(config),
    BETTER_AUTH_URL: "http://127.0.0.1:3010",
  });
  let control: Pool | undefined;
  const pools: Pool[] = [];
  const issuerServer = createServer();
  try {
    await admin.query(
      "CREATE ROLE " + nameSql(role) + " LOGIN NOSUPERUSER NOBYPASSRLS",
    );
    for (const name of databaseNames)
      await admin.query("CREATE DATABASE " + nameSql(name));
    control = new Pool({ connectionString: connection(databaseNames[0]) });
    await control.query(
      `CREATE SCHEMA company_identity; CREATE TABLE public.ba_user(id text PRIMARY KEY, email text, "emailVerified" boolean);
      CREATE TABLE company_identity.user_status(user_id text,active boolean);
      CREATE TABLE company_identity.audit(id uuid,actor text,action text,target text,request_id uuid);
      INSERT INTO ba_user VALUES ('admin','admin@example.test',true)`,
    );
    await control.query(
      (
        await readFile(
          new URL("../migrations/projects.sql", import.meta.url),
          "utf8",
        )
      ).replaceAll("auth_runtime", role),
    );
    process.env.AUTH_PROJECTS_ENABLED = "1";
    const adminStore = new Companies(control);
    const operator = {
      id: "admin",
      email: "admin@example.test",
      verified: true,
      operator: true,
    };
    const directory = (project: string, view = "users") =>
      dashboard(adminStore, operator, new URLSearchParams({ view, project }));
    const change = (project: string, target: string, active: boolean) =>
      manageAccess(
        adminStore,
        operator,
        { action: "projectStatus", project, target, active },
        randomUUID(),
      );
    const passwords = ["Fixture-only-alpha-123", "Fixture-only-bravo-456"];
    const email = "same@example.test";
    let cookie = "";
    let firstUser = "";
    for (const [i, p] of projects.entries()) {
      const args = [
        ...process.execArgv,
        new URL("./provision-project.ts", import.meta.url).pathname,
        p.slug,
      ];
      const env = {
        ...process.env,
        AUTH_PROJECT_OWNER_DATABASE_URL: connection(databaseNames[i + 1]),
      };
      await promisify(execFile)(process.execPath, args, { env });
      await promisify(execFile)(process.execPath, args, { env });
      await control.query(
        "INSERT INTO company_identity.auth_project(slug,name,origin) VALUES($1,$2,$3)",
        [p.slug, p.name, p.origin],
      );
      const credentials = projectCredentials(p.slug);
      const database = createProjectPool(credentials);
      pools.push(database);
      let verification = "";
      let passwordReset = "";
      const auth = createProjectAuth(
        p,
        credentials,
        database,
        async (_to, subject, link) => {
          if (subject.includes("reset")) passwordReset = link;
          else verification = link;
        },
      );
      const signup = await auth.handler(
        new Request(p.origin + "/api/auth/sign-up/email", {
          method: "POST",
          headers: { "Content-Type": "application/json", Origin: p.origin },
          body: JSON.stringify({ name: p.name, email, password: passwords[i] }),
        }),
      );
      assert.equal(signup.status, 200);
      assert.ok(verification);
      const hit = (
        path: string,
        body?: object,
        header?: Record<string, string>,
      ) =>
        projectRequest(
          control!,
          new Request("http://127.0.0.1:3010/" + path, {
            method: body ? "POST" : "GET",
            headers: {
              Origin: p.origin,
              "Content-Type": "application/json",
              "x-netgarage-project-key": credentials.proxyKey,
              ...header,
            },
            body: body && JSON.stringify(body),
          }),
          p.slug,
          path.split("/"),
        );
      const before = await hit("sign-in/email", {
        email,
        password: passwords[i],
      });
      assert.equal(before.status, 403);
      await auth.handler(new Request(verification));
      const session = await hit("sign-in/email", {
        email,
        password: passwords[i],
      });
      assert.equal(session.status, 200);
      const sessionCookie = session.headers
        .getSetCookie()
        .map((value) => value.split(";")[0])
        .join("; ");
      const current = await hit("get-session", undefined, {
        Cookie: sessionCookie,
      });
      const profile = await current.json();
      assert.equal(profile.user.name, p.name);
      assert.equal(
        (await hit("sign-in/email", { email, password: passwords[1 - i] }))
          .status,
        401,
      );
      assert.equal(
        (
          await hit(
            "sign-in/email",
            { email, password: passwords[i] },
            { Origin: "https://other.example" },
          )
        ).status,
        403,
      );
      assert.equal(
        (
          await hit("get-session", undefined, {
            "x-netgarage-project-key": config[projects[1 - i].slug].proxyKey,
          })
        ).status,
        404,
      );
      assert.equal(
        (await hit("sign-in/social", { provider: "netgarage" })).status,
        404,
      );
      if (i === 0) {
        cookie = sessionCookie;
        firstUser = profile.user.id;
        const reset = await auth.handler(
          new Request(p.origin + "/api/auth/request-password-reset", {
            method: "POST",
            headers: { "Content-Type": "application/json", Origin: p.origin },
            body: JSON.stringify({ email, redirectTo: p.origin + "/login" }),
          }),
        );
        assert.equal(reset.status, 200);
        assert.ok(passwordReset);
        const token = new URL(passwordReset).pathname.split("/").at(-1);
        assert.equal(
          (
            await hit("reset-password", {
              token,
              newPassword: "Fixture-only-changed-901",
            })
          ).status,
          200,
        );
        assert.equal(
          await (
            await hit("get-session", undefined, { Cookie: cookie })
          ).json(),
          null,
        );
        cookie = (
          await hit("sign-in/email", {
            email,
            password: "Fixture-only-changed-901",
          })
        ).headers
          .getSetCookie()
          .map((v) => v.split(";")[0])
          .join("; ");
      } else {
        assert.notEqual(profile.user.id, firstUser);
        const users = await directory("bravo");
        assert.ok(
          "rows" in users &&
            users.rows.length === 1 &&
            users.rows[0].id === profile.user.id,
        );
        await assert.rejects(() => change("bravo", firstUser, false));
        await change("bravo", profile.user.id, false);
        assert.equal(
          await (
            await hit("get-session", undefined, { Cookie: sessionCookie })
          ).json(),
          null,
        );
        assert.notEqual(
          (await hit("sign-in/email", { email, password: passwords[i] }))
            .status,
          200,
        );
        const other = await directory("alpha", "sessions");
        assert.ok(
          "rows" in other && other.rows.length && !("token" in other.rows[0]),
        );
        await change("bravo", profile.user.id, true);
        assert.equal(
          (await hit("sign-in/email", { email, password: passwords[i] }))
            .status,
          200,
        );
        await manageAccess(
          adminStore,
          operator,
          { action: "revokeAll", target: profile.user.id, project: "bravo" },
          randomUUID(),
        );
        const sessions = await directory("bravo", "sessions");
        assert.ok("rows" in sessions && !sessions.rows.length);
        console.log(
          "Dashboard directory isolation, suspension, reactivation and revocation passed.",
        );
        assert.equal(
          await (
            await hit("get-session", undefined, { Cookie: cookie })
          ).json(),
          null,
        );
        await control.query(
          "UPDATE company_identity.auth_project SET enabled=false WHERE slug=$1",
          [p.slug],
        );
        assert.equal(
          (await hit("get-session", undefined, { Cookie: sessionCookie }))
            .status,
          404,
        );
      }
    }
    // Real discovery, issuer session, consent, PKCE and project callback.
    const idpDb = prefix + "_issuer";
    databaseNames.push(idpDb);
    await admin.query("CREATE DATABASE " + nameSql(idpDb));
    await new Promise<void>((done) =>
      issuerServer.listen(0, "127.0.0.1", done),
    );
    const issuerOrigin =
      "http://127.0.0.1:" + (issuerServer.address() as { port: number }).port;
    const centralEmail = "central@example.test";
    Object.assign(process.env, {
      BETTER_AUTH_URL: issuerOrigin,
      BETTER_AUTH_SECRET: randomBytes(32).toString("hex"),
      AUTH_DATABASE_URL: connection(idpDb),
      AUTH_TRUSTED_ORIGINS: issuerOrigin,
      AUTH_COMPANIES_ENABLED: "0",
      AUTH_PROVIDER_ADMIN_EMAILS: centralEmail,
    });
    const { auth: central, pool: centralPool } = createAuth();
    pools.push(centralPool);
    const provider = createProviderAuth(central.options);
    await (await getMigrations(central.options)).runMigrations();
    await (await getMigrations(provider.options)).runMigrations();
    issuerServer.on("request", async (req, res) => {
      try {
        const path = req.url || "/";
        if (path === "/.well-known/openid-configuration") {
          res.setHeader("Content-Type", "application/json");
          res.end(JSON.stringify(await provider.api.getOpenIdConfig()));
          return;
        }
        const chunks: Buffer[] = [];
        for await (const chunk of req) chunks.push(Buffer.from(chunk));
        const incoming = new Request(issuerOrigin + path, {
          method: req.method,
          headers: req.headers as Record<string, string>,
          body:
            req.method === "POST"
              ? Buffer.concat(chunks).toString()
              : undefined,
        });
        const proxyPath = new URL(incoming.url).pathname.match(
          /^[/]api[/]projects[/]alpha[/]auth[/](.+)$/,
        );
        const response = proxyPath
          ? await projectRequest(
              control!,
              incoming,
              "alpha",
              proxyPath[1].split("/"),
            )
          : await provider.handler(incoming);
        res.statusCode = response.status;
        for (const [name, value] of response.headers)
          if (name !== "set-cookie") res.setHeader(name, value);
        res.setHeader("Set-Cookie", response.headers.getSetCookie());
        res.end(Buffer.from(await response.arrayBuffer()));
      } catch {
        res.statusCode = 500;
        res.end();
      }
    });
    let centralVerification = "";
    central.options.emailVerification!.sendVerificationEmail = async ({
      url,
    }) => {
      centralVerification = url;
    };
    const centralSignup = await central.handler(
      new Request(issuerOrigin + "/api/auth/sign-up/email", {
        method: "POST",
        headers: { Origin: issuerOrigin, "Content-Type": "application/json" },
        body: JSON.stringify({
          email: centralEmail,
          name: "Central fixture",
          password: "Fixture-only-central-123",
        }),
      }),
    );
    assert.equal(centralSignup.status, 200);
    const verified = await central.handler(new Request(centralVerification));
    const centralCookie = verified.headers
      .getSetCookie()
      .map((v) => v.split(";")[0])
      .join("; ");
    const centralPost = (path: string, body: object) =>
      provider.handler(
        new Request(issuerOrigin + path, {
          method: "POST",
          headers: {
            Origin: issuerOrigin,
            "Content-Type": "application/json",
            Cookie: centralCookie,
          },
          body: JSON.stringify(body),
        }),
      );
    const origin = "https://alpha.example.test";
    const registration = await centralPost("/api/oidc/oauth2/create-client", {
      client_name: "Fixture project",
      redirect_uris: [origin + "/api/auth/callback/netgarage"],
      scope: "openid profile email",
      grant_types: ["authorization_code"],
      response_types: ["code"],
      token_endpoint_auth_method: "client_secret_basic",
      application_type: "web",
    });
    assert.ok(
      registration.ok,
      "OIDC fixture registration: " + registration.status,
    );
    const { client_id, client_secret } = await registration.json();
    Object.assign(config.alpha, {
      oauth: { id: client_id, secret: client_secret },
    });
    process.env.AUTH_PROJECT_DATABASES = JSON.stringify(config);
    await control.query(
      "UPDATE company_identity.auth_project SET netgarage_login=true,origin=$1 WHERE slug='alpha'",
      [origin],
    );
    const proxy = createProjectProxy({
      serviceOrigin: issuerOrigin,
      slug: "alpha",
      proxyKey: config.alpha.proxyKey,
    });
    const projectHit = (
      route: string,
      method: string,
      cookie: string,
      body?: object,
    ) =>
      proxy(
        new Request(origin + "/api/auth/" + route, {
          method,
          headers: {
            Origin: origin,
            Cookie: cookie,
            "Content-Type": "application/json",
          },
          body: body ? JSON.stringify(body) : undefined,
        }),
      );
    const start = await projectHit("sign-in/social", "POST", "", {
      provider: "netgarage",
      callbackURL: origin + "/",
    });
    assert.equal(start.status, 200);
    const stateCookies = start.headers
      .getSetCookie()
      .map((v) => v.split(";")[0])
      .join("; ");
    const authorization = await provider.handler(
      new Request((await start.json()).url, {
        headers: { Cookie: centralCookie },
      }),
    );
    const consent = new URL(
      authorization.headers.get("location")!,
      issuerOrigin,
    );
    assert.equal(consent.pathname, "/oauth/consent");
    const allow = await centralPost("/api/oidc/oauth2/consent", {
      accept: true,
      oauth_query: consent.search.slice(1),
    });
    assert.equal(allow.status, 200);
    const callback = new URL((await allow.json()).url);
    const signedIn = await projectHit(
      "callback/netgarage" + callback.search,
      "GET",
      stateCookies,
    );
    assert.equal(signedIn.headers.get("location"), origin + "/");
    const projectCookie = signedIn.headers
      .getSetCookie()
      .filter((v) => v.includes("session_token=") && !v.includes("Max-Age=0"))
      .map((v) => v.split(";")[0])
      .join("; ");
    const oauthUser = await (
      await projectHit("get-session", "GET", projectCookie)
    ).json();
    assert.equal(oauthUser?.user.email, centralEmail);
    assert.equal(
      (
        await pools[1].query(
          'SELECT count(*)::int n FROM "user" WHERE email=$1',
          [centralEmail],
        )
      ).rows[0].n,
      0,
    );
    console.log(
      "Central NetGarage OIDC consent creates a session only in the configured application.",
    );
    // A bad operator configuration must never route traffic into another project's database.
    config.bravo.database = config.alpha.database;
    process.env.AUTH_PROJECT_DATABASES = JSON.stringify(config);
    await control.query(
      "UPDATE company_identity.auth_project SET enabled=true WHERE slug='bravo'",
    );
    const response = await projectRequest(
      control,
      new Request("http://127.0.0.1:3010/get-session", {
        headers: { "x-netgarage-project-key": config.bravo.proxyKey },
      }),
      "bravo",
      ["get-session"],
    );
    assert.equal(response.status, 503);
    console.log(
      "Project provisioning, verification, sign-in, reset, disablement and cross-project isolation passed.",
    );
  } finally {
    issuerServer.close();
    await Promise.all(pools.map((pool) => pool.end()));
    await control?.end();
    for (const name of databaseNames)
      await admin.query(
        "DROP DATABASE IF EXISTS " + nameSql(name) + " WITH (FORCE)",
      );
    await admin.query("DROP ROLE IF EXISTS " + nameSql(role));
    await admin.end();
  }
}
main().catch((error) => {
  console.error(
    "Hosted project fixture failed:",
    error instanceof Error ? error.message : "unknown error",
  );
  process.exitCode = 1;
});
