import { createAccessControl } from "better-auth/plugins/access";
import {
  defaultStatements,
  ownerAc,
  adminAc,
  memberAc,
} from "better-auth/plugins/organization/access";
export const ac = createAccessControl({
  ...defaultStatements,
  erp: ["access", "manage"],
  codemap: ["access", "manage"],
  billing: ["read", "manage"],
  webhooks: ["read", "manage"],
} as const);
export const roles = {
  owner: ac.newRole({
    ...ownerAc.statements,
    erp: ["access", "manage"],
    codemap: ["access", "manage"],
    billing: ["read", "manage"],
    webhooks: ["read", "manage"],
  }),
  admin: ac.newRole({
    ...adminAc.statements,
    member: ["delete"],
    erp: ["access"],
    codemap: ["access"],
    billing: ["read"],
    webhooks: ["read"],
  }),
  member: ac.newRole({
    ...memberAc.statements,
    erp: ["access"],
    codemap: ["access"],
  }),
};
export const dynamicAccessControl = { enabled: true } as const;
