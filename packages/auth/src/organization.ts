import { betterAuth } from "better-auth";
import { organization } from "better-auth/plugins";
import { Pool, type PoolClient } from "pg";
import { randomUUID } from "node:crypto";
import { ac, roles, dynamicAccessControl } from "./roles";
import type { Companies, Actor } from "./companies/store";

export const orgOptions = {
  ac,
  roles,
  dynamicAccessControl,
  requireEmailVerificationOnInvitation: true,
  allowUserToCreateOrganization: false,
  schema: {
    organizationRole: { modelName: "ba_organization_role" },
    organization: {
      modelName: "ba_organization",
      additionalFields: {
        ngCreator: { type: "string", required: false, input: false },
        ngStatus: { type: "string", required: false, input: false },
        ngTier: { type: "string", required: false, input: false },
        erpMapping: {
          type: "string",
          required: false,
          input: false,
          returned: false,
        },
      },
    },
    member: {
      modelName: "ba_member",
      additionalFields: {
        ngJoinedVia: { type: "string", required: false, input: false },
      },
    },
    invitation: {
      modelName: "ba_invitation",
      additionalFields: {
        ngDigest: {
          type: "string",
          required: false,
          input: false,
          returned: false,
        },
      },
    },
  },
} as const;

// Server-only adapter for an already authenticated, locked policy transaction.
// The inner adapter borrows the caller's connection and never releases it.
export function nativeOrganization(
  db: PoolClient,
  store: Companies,
  actor: Actor,
  requestId: string,
) {
  const pinned = new Pool();
  const connection = Object.create(db);
  connection.query = db.query.bind(db);
  connection.release = () => {};
  Object.assign(pinned, { connect: async () => connection });
  const emit = async (
    id: string,
    type: string,
    target: string,
    role?: string,
  ) => {
    await store.emit(
      db,
      actor,
      id,
      type,
      target,
      requestId,
      role ? { role } : {},
    );
  };
  return betterAuth({
    database: pinned,
    baseURL: process.env.BETTER_AUTH_URL,
    secret: process.env.BETTER_AUTH_SECRET,
    advanced: { database: { generateId: () => randomUUID() } },
    account: { modelName: "ba_account" },
    verification: { modelName: "ba_verification" },
    user: { modelName: "ba_user" },
    session: { modelName: "ba_session" },
    plugins: [
      organization({
        ...orgOptions,
        organizationHooks: {
          beforeCreateOrganization: async ({ user }) => {
            if (user.id !== actor.id || !user.emailVerified)
              throw Error("Verified creator required");
            return {
              data: { ngCreator: user.id, ngStatus: "active", ngTier: "free" },
            };
          },
          afterCreateOrganization: async ({ organization, member }) => {
            await emit(organization.id, "company.created", organization.id);
            await emit(
              organization.id,
              "membership.created",
              member.userId,
              member.role,
            );
          },
          afterAddMember: async ({ member }) => {
            if (member.userId !== actor.id || member.role !== "owner")
              await emit(
                member.organizationId,
                "membership.created",
                member.userId,
                member.role,
              );
          },
          beforeRemoveMember: async ({ member }) => {
            await store.member(db, actor, member.organizationId, true);
          },
          afterRemoveMember: async ({ member }) =>
            emit(member.organizationId, "membership.removed", member.userId),
          afterUpdateMemberRole: async ({ member }) =>
            emit(
              member.organizationId,
              "membership.role_changed",
              member.userId,
              member.role,
            ),
          afterAcceptInvitation: async ({ member }) => {
            await emit(
              member.organizationId,
              "membership.created",
              member.userId,
              member.role,
            );
            await emit(
              member.organizationId,
              "invitation.accepted",
              member.userId,
              member.role,
            );
          },
          afterUpdateOrganization: async ({ organization }) => {
            if (organization)
              await emit(organization.id, "company.updated", organization.id);
          },
        },
      }),
    ],
  }).api;
}
