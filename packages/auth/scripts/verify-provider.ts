import assert from "node:assert/strict";
import { randomUUID, createHash, randomBytes } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import { jwtVerify, createLocalJWKSet } from "jose";
import { Pool } from "pg";
import { symmetricDecrypt } from "better-auth/crypto";
import { getMigrations } from "better-auth/db/migration";
import { createProviderAuth } from "../src/provider-config";
import { spawn } from "node:child_process";
import { createRequire } from "node:module";
import { createServer } from "node:net";
import { fileURLToPath } from "node:url";

async function main() {
  const adminUrl = new URL(process.env.AUTH_PROVIDER_TEST_ADMIN_URL || "");
  if (!["localhost", "127.0.0.1"].includes(adminUrl.hostname)) throw new Error("Disposable local PostgreSQL admin URL required");
  const database = `ng_provider_${randomUUID().replaceAll("-", "")}`;
  const admin = new Pool({ connectionString: adminUrl.toString() });
  await admin.query(`CREATE DATABASE ${database}`);
  const connection = new URL(adminUrl); connection.pathname = `/${database}`;
  const base = "http://localhost:3010";
  Object.assign(process.env, { NODE_ENV: "development", BETTER_AUTH_URL: base,
    BETTER_AUTH_SECRET: randomBytes(48).toString("hex"), AUTH_DATABASE_URL: connection.toString(),
    AUTH_TRUSTED_ORIGINS: `${base},http://localhost:3000`, AUTH_COOKIE_DOMAIN: "",
    NEXT_PUBLIC_AUTH_PRODUCT_MODE: "erp",
    AUTH_PROVIDER_ADMIN_EMAILS: "operator@netgarage.test" });
  const { createAuth } = await import("../src/server-config");
  const { createAuthHandler } = await import("../src/server-handler");
  let core: ReturnType<typeof createAuth>;
  try { core = createAuth(); }
  catch (error) { await admin.query(`DROP DATABASE ${database} WITH (FORCE)`); await admin.end(); throw error; }
  let provider = createProviderAuth(core.auth.options);
  let checks = 0;
  const check = (value: unknown, label: string) => { assert.ok(value, label); checks++; console.log(`PASS ${label}`); };
  let coreHandler = createAuthHandler(core.auth);
  let providerHandler = createAuthHandler(provider);
  const runtimeRole = `${database}_runtime`;
  let roleCreated = false;
  type Jar = Map<string, string>;
  const operator: Jar = new Map();
  const user: Jar = new Map();
  const unverified: Jar = new Map();
  const links = new Map<string, string>();
  const mail = async ({ user, url }: { user: { email: string }; url: string }) => { links.set(user.email, url); };
  core.auth.options.emailVerification!.sendVerificationEmail = mail;
  provider.options.emailVerification!.sendVerificationEmail = mail;
  async function request(path: string, { body, jar = user, method, origin = base, basic }: { body?: unknown; jar?: Jar; method?: string; origin?: string; basic?: string } = {}) {
    const headers = new Headers({ Origin: origin, "X-Forwarded-For": "127.0.0.1" });
    if (jar.size) headers.set("Cookie", [...jar].map(([key, value]) => `${key}=${value}`).join("; "));
    if (body !== undefined) headers.set("Content-Type", body instanceof URLSearchParams ? "application/x-www-form-urlencoded" : "application/json");
    if (basic) headers.set("Authorization", `Basic ${basic}`);
    const response = await (path.startsWith("/api/oidc") ? providerHandler : coreHandler)(new Request(`${base}${path}`, {
      method: method || (body === undefined ? "GET" : "POST"), headers,
      body: body === undefined ? undefined : body instanceof URLSearchParams ? body : JSON.stringify(body),
    }));
    for (const cookie of response.headers.getSetCookie()) {
      const entry = cookie.split(";")[0]; const split = entry.indexOf("=");
      if (split >= 0) jar.set(entry.slice(0, split), entry.slice(split + 1));
    }
    const text = await response.text();
    let data: any;
    try { data = JSON.parse(text); } catch { data = text; }
    return { response, data };
  }
  async function signup(email: string, jar: Jar, verify = true) {
    const result = await request("/api/auth/sign-up/email", { jar, body: { email, password: "Synthetic-test-password-123", name: "Synthetic Account", callbackURL: "/" } });
    check(result.response.ok, `signup ${email}`);
    check(links.has(email), "verification email generated");
    if (verify) {
      const url = new URL(links.get(email)!);
      const verified = await request(url.pathname + url.search, { jar });
      check(verified.response.status === 302, "email verified through real handler");
      check((await request("/api/auth/get-session", { jar })).data?.user?.emailVerified, "verified session established");
    }
  }
  try {
    await (await getMigrations(core.auth.options)).runMigrations();
    const plan = await getMigrations(provider.options);
    check(!plan.unsafeChanges.length && !plan.schemaProblems.length, "provider migration is additive");
    const revocationSql = await readFile(new URL("./provider-session-revocation.sql", import.meta.url), "utf8");
    const generatedSql = `${await plan.compileMigrations()}\n\n${revocationSql}`;
    const migrationPath = new URL("../../../backend/migrations/20261221000001_oidc_provider.sql", import.meta.url);
    if (process.env.AUTH_PROVIDER_WRITE_MIGRATION) await writeFile(process.env.AUTH_PROVIDER_WRITE_MIGRATION, generatedSql);
    const reviewedSql = await readFile(migrationPath, "utf8");
    check(reviewedSql === generatedSql, "checked-in migration matches provider schema and revocation trigger");
    await core.pool.query(reviewedSql);
    const rerun = await getMigrations(provider.options);
    check(rerun.toBeCreated.length === 0 && rerun.toBeAdded.length === 0 && rerun.toBeAddedIndexes.length === 0, "provider migration rerun is empty");
    // Exercise HTTP behavior with the production privilege boundary, after
    // the migration owner has installed tables and applied reviewed grants.
    const password = randomBytes(24).toString("hex");
    await admin.query(`CREATE ROLE ${runtimeRole} LOGIN NOSUPERUSER NOBYPASSRLS PASSWORD '${password}'`);
    roleCreated = true;
    const grants = await readFile(new URL("./grant-provider-runtime.sql", import.meta.url), "utf8");
    await core.pool.query(grants.replaceAll("tenant_db", database).replaceAll("auth_runtime", runtimeRole));
    await core.pool.end();
    const runtimeUrl = new URL(connection); runtimeUrl.username = runtimeRole; runtimeUrl.password = password;
    process.env.AUTH_DATABASE_URL = runtimeUrl.toString();
    core = createAuth();
    core.auth.options.rateLimit = { ...core.auth.options.rateLimit, customRules: { "/sign-up/email": { window: 60, max: 10 } } };
    provider = createProviderAuth(core.auth.options);
    core.auth.options.emailVerification!.sendVerificationEmail = mail;
    provider.options.emailVerification!.sendVerificationEmail = mail;
    coreHandler = createAuthHandler(core.auth); providerHandler = createAuthHandler(provider);
    const role = await core.pool.query("SELECT rolsuper, rolbypassrls FROM pg_roles WHERE rolname=current_user");
    check(!role.rows[0].rolsuper && !role.rows[0].rolbypassrls, "requests use restricted runtime role");
    if (process.env.AUTH_PROVIDER_TEST_NEXT_RUNTIME === "1") {
      const listener = createServer();
      await new Promise<void>(resolve => listener.listen(0, "127.0.0.1", resolve));
      const address = listener.address();
      if (!address || typeof address === "string") throw new Error("Test port allocation failed");
      const port = address.port;
      await new Promise<void>((resolve, reject) => listener.close(error => error ? reject(error) : resolve()));
      const publicOrigin = "https://auth.netgarage.test";
      const childEnv = { ...process.env, NODE_ENV: "production", NEXT_PUBLIC_AUTH_PRODUCT_MODE: "provider",
        BETTER_AUTH_URL: publicOrigin, NEXT_PUBLIC_AUTH_URL: publicOrigin, API_BASE_URL: "", NEXT_PUBLIC_API_URL: "",
        AUTH_API_AUDIENCE: "netgarage-api", AUTH_EMAIL_FROM: "accounts@netgarage.test", RESEND_API_KEY: "synthetic-not-used",
        AUTH_TRUSTED_ORIGINS: `${publicOrigin},https://codemap.netgarage.test` };
      delete childEnv.AUTH_PROVIDER_TEST_ADMIN_URL;
      delete childEnv.AUTH_MIGRATION_DATABASE_URL;
      delete childEnv.AUTH_PROVIDER_WRITE_MIGRATION;
      const require = createRequire(import.meta.url);
      const child = spawn(process.execPath, [require.resolve("next/dist/bin/next"), "start", "-p", String(port), "-H", "127.0.0.1"], {
        cwd: fileURLToPath(new URL("../../../apps/auth", import.meta.url)), env: childEnv, stdio: ["ignore", "pipe", "pipe"],
      });
      let log = "";
      child.stdout.on("data", data => { log += data; }); child.stderr.on("data", data => { log += data; });
      try {
        const url = `http://127.0.0.1:${port}`;
        let ready = false;
        for (let attempt = 0; attempt < 80; attempt++) {
          if (child.exitCode !== null) throw new Error("Production test process exited");
          ready = await fetch(`${url}/login`).then(response => response.ok).catch(() => false);
          if (ready) break;
          await new Promise(resolve => setTimeout(resolve, 250));
        }
        check(ready, "production Next.js runtime starts");
        const signupPage = await fetch(`${url}/signup`);
        check(signupPage.ok && signupPage.headers.get("referrer-policy") === "no-referrer" && signupPage.headers.get("x-frame-options") === "DENY", "production signup page and response headers work");
        for (const path of ["/register", "/join", "/sso"]) check((await fetch(url + path)).status === 404, `standalone runtime excludes ${path}`);
        for (const path of ["/api/companies/v1", "/api/company-access/v1", "/api/company-operators/v1", "/api/company-worker"]) check((await fetch(url + path)).status === 404, `company feature remains opt-in at ${path}`);
        const discovery = await fetch(`${url}/.well-known/openid-configuration`);
        check(discovery.ok && (await discovery.json()).issuer === `${publicOrigin}/api/oidc`, "production discovery route loads the real provider");
        const issuerDiscovery = await fetch(`${url}/api/oidc/.well-known/openid-configuration`);
        check(issuerDiscovery.ok && (await issuerDiscovery.json()).issuer === `${publicOrigin}/api/oidc`, "issuer discovery path works through Next.js catch-all");
        check((await fetch(`${url}/api/auth/token`)).status === 404, "production runtime disables legacy ERP token issuance");
        const cors = await fetch(`${url}/api/oidc/oauth2/token`, { method: "OPTIONS", headers: { Origin: "https://codemap.netgarage.test" } });
        check(cors.status === 204 && cors.headers.get("access-control-allow-origin") === "https://codemap.netgarage.test", "production credentialed CORS accepts CodeMap");
        check((await fetch(`${url}/api/oidc/oauth2/token`, { method: "OPTIONS", headers: { Origin: "https://untrusted.example" } })).status === 403, "production CORS rejects untrusted origins");
      } catch (error) { console.error(log); throw error; }
      finally {
        if (child.exitCode === null) { child.kill("SIGTERM"); await new Promise(resolve => child.once("exit", resolve)); }
      }
    }
    await signup("operator@netgarage.test", operator);
    await signup("person@netgarage.test", user);
    await signup("unverified@netgarage.test", unverified, false);
    // MFA regression uses a separate synthetic account so OIDC fixtures stay unchanged.
    const mfa: Jar = new Map();
    await signup("mfa@netgarage.test", mfa);
    const setup = await request("/api/auth/two-factor/enable", { jar: mfa, body: { password: "Synthetic-test-password-123" } });
    check(setup.response.ok && setup.data.totpURI && setup.data.backupCodes?.length, "MFA enrollment returns authenticator setup and recovery codes");
    const mfaSecret = await core.pool.query('SELECT secret FROM ba_two_factor WHERE "userId"=(SELECT id FROM ba_user WHERE email=$1)', ["mfa@netgarage.test"]);
    const rawMfaSecret = await symmetricDecrypt({ key: process.env.BETTER_AUTH_SECRET!, data: mfaSecret.rows[0].secret });
    const otp = await import(createRequire(createRequire(import.meta.url).resolve("better-auth")).resolve("@better-auth/utils/otp"));
    const totpCode = await otp.createOTP(rawMfaSecret).totp();
    check((await request("/api/auth/two-factor/verify-totp", { jar: mfa, body: { code: totpCode } })).response.ok, "MFA authenticator setup verifies using the established OTP library");
    await request("/api/auth/sign-out", { jar: mfa, body: {} });
    const mfaLogin = await request("/api/auth/sign-in/email", { jar: mfa, body: { email: "mfa@netgarage.test", password: "Synthetic-test-password-123" } });
    check(mfaLogin.data.twoFactorRedirect === true, "MFA account cannot sign in with password alone");
    check(!(await request("/api/auth/two-factor/verify-totp", { jar: mfa, body: { code: "invalid" } })).response.ok, "invalid MFA code rejected");
    check((await request("/api/auth/two-factor/verify-backup-code", { jar: mfa, body: { code: setup.data.backupCodes[0] } })).response.ok, "MFA recovery code completes authenticated sign-in");
    check((await request("/api/auth/get-session", { jar: mfa })).data.user?.twoFactorEnabled, "MFA session remains active after company code changes");
    const metadata = await provider.api.getOpenIdConfig();
    check(metadata.issuer === `${base}/api/oidc`, "OIDC issuer is separate from ERP issuer");
    check(metadata.scopes_supported?.join(" ") === "openid profile email", "only identity scopes advertised");
    const clientBody = { client_name: "CodeMap test", redirect_uris: ["https://codemap.netgarage.in/callback"], scope: "openid profile email",
      grant_types: ["authorization_code"], response_types: ["code"], token_endpoint_auth_method: "client_secret_basic", application_type: "web" };
    check((await request("/api/oidc/oauth2/create-client", { body: clientBody, jar: user })).response.status === 401, "ordinary account cannot register applications");
    check((await request("/api/oidc/oauth2/create-client", { body: clientBody, jar: unverified })).response.status === 401, "unverified account cannot register applications");
    check(!(await request("/api/oidc/oauth2/register", { body: clientBody, jar: new Map() })).response.ok, "public dynamic registration disabled");
    const registration = await request("/api/oidc/oauth2/create-client", { body: clientBody, jar: operator });
    check(registration.response.status === 201, "verified provider operator can register a client with core session cookie");
    const clientId = registration.data.client_id;
    const clientSecret = registration.data.client_secret;
    check(typeof clientId === "string" && typeof clientSecret === "string", "client credentials issued");
    const verifier = randomBytes(32).toString("base64url");
    const query = new URLSearchParams({ client_id: clientId, redirect_uri: clientBody.redirect_uris[0], response_type: "code",
      scope: "openid profile email", state: "synthetic-state", nonce: "synthetic-nonce",
      code_challenge: createHash("sha256").update(verifier).digest("base64url"), code_challenge_method: "S256" });
    async function authorize(params = query, jar = user) { return request(`/api/oidc/oauth2/authorize?${params}`, { jar }); }
    const spoofed = new URLSearchParams(query); spoofed.set("redirect_uri", "https://untrusted.example/callback");
    const spoofedResult = await authorize(spoofed);
    check(!spoofedResult.response.headers.get("location")?.startsWith("https://untrusted.example"), "unregistered redirect never receives a redirect");
    const missingPkce = new URLSearchParams(query); missingPkce.delete("code_challenge"); missingPkce.delete("code_challenge_method");
    const noPkce = await authorize(missingPkce);
    check(!noPkce.response.headers.get("location")?.includes("code=") && (noPkce.response.status >= 400 || noPkce.response.headers.get("location")?.includes("error=")), "PKCE required");
    const login = await authorize(query, new Map());
    check(login.response.headers.get("location")?.includes("/oauth/login?"), "unauthenticated client sent to provider login");
    const loginQuery = new URL(login.response.headers.get("location")!, base).search.slice(1);
    const projectUser: Jar = new Map();
    const providerLogin = await request("/api/oidc/sign-in/email", { jar: projectUser, body: {
      email: "person@netgarage.test", password: "Synthetic-test-password-123", oauth_query: loginQuery,
    } });
    check(providerLogin.response.ok && providerLogin.data.url?.includes("/oauth/consent?"), "provider login resumes the signed authorization request");
    check((await request("/api/auth/get-session", { jar: projectUser })).data.user?.emailVerified, "provider login creates a central account session");
    const consent = await authorize();
    const consentLocation = consent.response.headers.get("location");
    check(consentLocation?.includes("/oauth/consent?"), "verified account without ERP membership reaches consent");
    const signedQuery = new URL(consentLocation!, base).search.slice(1);
    const altered = new URLSearchParams(signedQuery); altered.set("client_id", "other-client");
    check(!(await request("/api/oidc/oauth2/consent", { body: { accept: true, oauth_query: altered.toString() } })).response.ok, "consent rejects a modified authorization context");
    const denied = await request("/api/oidc/oauth2/consent", { body: { accept: false, oauth_query: signedQuery } });
    check(denied.data.url?.includes("error=access_denied"), "denied consent returns no code");
    const accepted = await request("/api/oidc/oauth2/consent", { body: { accept: true, oauth_query: signedQuery } });
    check(accepted.response.ok && accepted.data.url, "explicit consent completes authorization");
    const callback = new URL(accepted.data.url);
    check(callback.origin === "https://codemap.netgarage.in" && callback.searchParams.get("state") === "synthetic-state", "registered callback and state preserved");
    const authCode = callback.searchParams.get("code")!;
    const basic = Buffer.from(`${clientId}:${clientSecret}`).toString("base64");
    const tokenBody = new URLSearchParams({ grant_type: "authorization_code", code: authCode, redirect_uri: clientBody.redirect_uris[0], code_verifier: verifier });
    const wrongVerifier = new URLSearchParams(tokenBody); wrongVerifier.set("code_verifier", randomBytes(32).toString("base64url"));
    check(!(await request("/api/oidc/oauth2/token", { body: wrongVerifier, basic, jar: new Map() })).response.ok, "incorrect PKCE verifier rejected");
    // Obtain a fresh code because a failed exchange may consume the prior one.
    const again = await authorize();
    const againUrl = again.response.headers.get("location") || again.data.url;
    const freshCode = new URL(againUrl, base).searchParams.get("code");
    check(freshCode, "previous consent reused for the same client");
    tokenBody.set("code", freshCode!);
    const token = await request("/api/oidc/oauth2/token", { body: tokenBody, basic, jar: new Map() });
    check(token.response.ok && token.data.id_token && token.data.access_token, "authorization code exchanged for ID and access tokens");
    check(!token.data.refresh_token, "refresh tokens excluded from first release");
    const claims = JSON.parse(Buffer.from(token.data.id_token.split(".")[1], "base64url").toString());
    const jwks = await request("/api/oidc/jwks", { jar: new Map() });
    const verifiedToken = await jwtVerify(token.data.id_token, createLocalJWKSet(jwks.data), { issuer: metadata.issuer, audience: clientId, algorithms: ["RS256"] });
    check(verifiedToken.payload.sub === claims.sub, "ID token signature verified with published provider keys");
    check(claims.iss === metadata.issuer && claims.aud === clientId && claims.nonce === "synthetic-nonce", "ID token binds issuer, client and nonce");
    check(token.response.headers.get("cache-control")?.includes("no-store"), "token response is not cacheable");
    const info = await providerHandler(new Request(`${base}/api/oidc/oauth2/userinfo`, { headers: { Authorization: `Bearer ${token.data.access_token}` } }));
    const infoData = await info.json();
    check(info.ok && infoData.email === "person@netgarage.test" && infoData.sub === claims.sub, "UserInfo returns the consented verified identity");
    const projectAuthorization = await authorize(query, projectUser);
    const projectCallback = new URL(projectAuthorization.response.headers.get("location") || projectAuthorization.data.url, base);
    const projectBody = new URLSearchParams(tokenBody); projectBody.set("code", projectCallback.searchParams.get("code")!);
    const projectToken = await request("/api/oidc/oauth2/token", { body: projectBody, basic, jar: new Map() });
    check(projectToken.response.ok, "independent browser session gets its own provider grant");
    const projectSession = await request("/api/auth/get-session", { jar: projectUser });
    await core.pool.query('DELETE FROM ba_session WHERE id=$1', [projectSession.data.session.id]);
    const deletedSessionInfo = await providerHandler(new Request(`${base}/api/oidc/oauth2/userinfo`, { headers: { Authorization: `Bearer ${projectToken.data.access_token}` } }));
    check(deletedSessionInfo.status === 401, "direct database session deletion revokes provider grants atomically");
    check((await request("/api/oidc/token")).response.status === 404, "provider session-token shortcut disabled");
    check((await request("/api/auth/token")).response.ok, "ERP token bridge remains available separately");
    process.env.NEXT_PUBLIC_AUTH_PRODUCT_MODE = "provider";
    const standalone = createAuth();
    try {
      const standaloneHandler = createAuthHandler(standalone.auth);
      check((await standaloneHandler(new Request(`${base}/api/auth/token`))).status === 404, "standalone mode disables the ERP token bridge");
      const standaloneProvider = createProviderAuth(standalone.auth.options);
      check((await standaloneProvider.api.getOpenIdConfig()).issuer === metadata.issuer, "standalone mode keeps the OIDC provider available");
    } finally { await standalone.pool.end(); process.env.NEXT_PUBLIC_AUTH_PRODUCT_MODE = "erp"; }
    check(!(await request("/api/oidc/oauth2/token", { body: tokenBody, basic, origin: "https://untrusted.example" })).response.ok, "untrusted browser origin denied");
    const signout = await request("/api/auth/sign-out", { body: {} });
    check(signout.response.ok, "central logout succeeds");
    const afterLogout = await providerHandler(new Request(`${base}/api/oidc/oauth2/userinfo`, { headers: { Authorization: `Bearer ${token.data.access_token}` } }));
    check(afterLogout.status === 401, "central logout invalidates provider UserInfo access");
    check(!(await request("/api/oidc/oauth2/token", { body: tokenBody, basic, jar: new Map() })).response.ok, "authorization code cannot be reused");
    console.log(`${checks} provider integration checks passed`);
  } finally {
    await core.pool.end();
    await admin.query(`DROP DATABASE ${database} WITH (FORCE)`);
    if (roleCreated) await admin.query(`DROP ROLE ${runtimeRole}`);
    await admin.end();
  }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
