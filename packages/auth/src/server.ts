import "server-only";
import { createAuth } from "./server-config";
import { createProviderAuth } from "./provider-config";

let instance: ReturnType<typeof createAuth> | undefined;
export function getAuthServer() {
  instance ??= createAuth();
  return instance.auth;
}

let provider: ReturnType<typeof createProviderAuth> | undefined;
export function getProviderServer() {
  provider ??= createProviderAuth(getAuthServer().options);
  return provider;
}

export { createAuthHandler } from "./server-handler";
