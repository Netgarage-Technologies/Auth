"use client";

import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from "react";
import { isInventoryRelease } from "./release";
import {
  api,
  type CrmTeamspace,
  type CrmTeamspaceMember,
  type CreateCrmTeamspaceInput,
  type UpdateCrmTeamspaceInput,
  type AddCrmTeamspaceMemberInput,
} from "@netgarage/api-client";

interface TeamspaceContextType {
  teamspaces: CrmTeamspace[];
  currentTeamspace: CrmTeamspace | null;
  currentTeamspaceId: string | null;
  isGlobalView: boolean;
  isLoading: boolean;
  setTeamspace: (teamspace: CrmTeamspace | null) => void;
  setTeamspaceById: (id: string | null) => void;
  refreshTeamspaces: () => Promise<void>;
  createTeamspace: (input: CreateCrmTeamspaceInput) => Promise<CrmTeamspace>;
  updateTeamspace: (id: string, input: UpdateCrmTeamspaceInput) => Promise<CrmTeamspace>;
  deleteTeamspace: (id: string) => Promise<void>;
  members: CrmTeamspaceMember[];
  loadMembers: (teamspaceId: string) => Promise<CrmTeamspaceMember[]>;
  addMember: (teamspaceId: string, input: AddCrmTeamspaceMemberInput) => Promise<CrmTeamspaceMember>;
  updateMemberRole: (
    teamspaceId: string,
    memberId: string,
    role: "owner" | "admin" | "member" | "viewer"
  ) => Promise<CrmTeamspaceMember>;
  removeMember: (teamspaceId: string, memberId: string) => Promise<void>;
}

const TeamspaceContext = createContext<TeamspaceContextType | undefined>(undefined);

export interface TeamspaceProviderProps {
  children: React.ReactNode;
  tenantId?: string | null;
}

export function TeamspaceProvider({ children, tenantId }: TeamspaceProviderProps) {
  const [teamspaces, setTeamspaces] = useState<CrmTeamspace[]>([]);
  const [currentTeamspaceId, setCurrentTeamspaceId] = useState<string | null>(null);
  const [members, setMembers] = useState<CrmTeamspaceMember[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const storageKey = useMemo(() => {
    return `netgarage_active_teamspace_${tenantId || "default"}`;
  }, [tenantId]);

  const refreshTeamspaces = useCallback(async () => {
    if (isInventoryRelease) {
      setTeamspaces([]);
      setCurrentTeamspaceId(null);
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    try {
      const data = await api.listCrmTeamspaces(tenantId || undefined);
      setTeamspaces(data);

      // Restore active teamspace or set default
      let activeId = typeof window !== "undefined" ? localStorage.getItem(storageKey) : null;
      if (activeId === "ALL_GLOBAL_VIEW") {
        setCurrentTeamspaceId(null);
      } else if (activeId && data.some((t) => t.id === activeId)) {
        setCurrentTeamspaceId(activeId);
      } else if (data.length > 0) {
        const defaultTs = data.find((t) => t.is_default) || data[0];
        setCurrentTeamspaceId(defaultTs.id);
        if (typeof window !== "undefined") {
          localStorage.setItem(storageKey, defaultTs.id);
        }
      } else {
        setCurrentTeamspaceId(null);
      }
    } catch (err) {
      console.error("Failed to load teamspaces:", err);
    } finally {
      setIsLoading(false);
    }
  }, [tenantId, storageKey]);

  useEffect(() => {
    refreshTeamspaces();
  }, [refreshTeamspaces]);

  const currentTeamspace = useMemo(() => {
    if (!currentTeamspaceId) return null;
    return teamspaces.find((t) => t.id === currentTeamspaceId) || null;
  }, [teamspaces, currentTeamspaceId]);

  const setTeamspace = useCallback(
    (ts: CrmTeamspace | null) => {
      if (ts) {
        setCurrentTeamspaceId(ts.id);
        if (typeof window !== "undefined") {
          localStorage.setItem(storageKey, ts.id);
        }
      } else {
        setCurrentTeamspaceId(null);
        if (typeof window !== "undefined") {
          localStorage.setItem(storageKey, "ALL_GLOBAL_VIEW");
        }
      }
    },
    [storageKey]
  );

  const setTeamspaceById = useCallback(
    (id: string | null) => {
      if (id) {
        const found = teamspaces.find((t) => t.id === id);
        if (found) {
          setTeamspace(found);
        } else {
          setCurrentTeamspaceId(id);
          if (typeof window !== "undefined") {
            localStorage.setItem(storageKey, id);
          }
        }
      } else {
        setTeamspace(null);
      }
    },
    [teamspaces, setTeamspace, storageKey]
  );

  const createTeamspace = useCallback(
    async (input: CreateCrmTeamspaceInput): Promise<CrmTeamspace> => {
      const created = await api.createCrmTeamspace(input, tenantId || undefined);
      await refreshTeamspaces();
      setTeamspace(created);
      return created;
    },
    [tenantId, refreshTeamspaces, setTeamspace]
  );

  const updateTeamspace = useCallback(
    async (id: string, input: UpdateCrmTeamspaceInput): Promise<CrmTeamspace> => {
      const updated = await api.updateCrmTeamspace(id, input, tenantId || undefined);
      await refreshTeamspaces();
      return updated;
    },
    [tenantId, refreshTeamspaces]
  );

  const deleteTeamspace = useCallback(
    async (id: string): Promise<void> => {
      await api.deleteCrmTeamspace(id, tenantId || undefined);
      await refreshTeamspaces();
    },
    [tenantId, refreshTeamspaces]
  );

  const loadMembers = useCallback(
    async (teamspaceId: string): Promise<CrmTeamspaceMember[]> => {
      try {
        const list = await api.listCrmTeamspaceMembers(teamspaceId, tenantId || undefined);
        setMembers(list);
        return list;
      } catch (err) {
        console.error("Failed to load members:", err);
        return [];
      }
    },
    [tenantId]
  );

  const addMember = useCallback(
    async (teamspaceId: string, input: AddCrmTeamspaceMemberInput): Promise<CrmTeamspaceMember> => {
      const added = await api.addCrmTeamspaceMember(teamspaceId, input, tenantId || undefined);
      await loadMembers(teamspaceId);
      await refreshTeamspaces();
      return added;
    },
    [tenantId, loadMembers, refreshTeamspaces]
  );

  const updateMemberRole = useCallback(
    async (
      teamspaceId: string,
      memberId: string,
      role: "owner" | "admin" | "member" | "viewer"
    ): Promise<CrmTeamspaceMember> => {
      const updated = await api.updateCrmTeamspaceMemberRole(
        teamspaceId,
        memberId,
        role,
        tenantId || undefined
      );
      await loadMembers(teamspaceId);
      return updated;
    },
    [tenantId, loadMembers]
  );

  const removeMember = useCallback(
    async (teamspaceId: string, memberId: string): Promise<void> => {
      await api.removeCrmTeamspaceMember(teamspaceId, memberId, tenantId || undefined);
      await loadMembers(teamspaceId);
      await refreshTeamspaces();
    },
    [tenantId, loadMembers, refreshTeamspaces]
  );

  // Load members when active teamspace changes
  useEffect(() => {
    if (currentTeamspaceId) {
      loadMembers(currentTeamspaceId);
    } else {
      setMembers([]);
    }
  }, [currentTeamspaceId, loadMembers]);

  return (
    <TeamspaceContext.Provider
      value={{
        teamspaces,
        currentTeamspace,
        currentTeamspaceId,
        isGlobalView: currentTeamspaceId === null,
        isLoading,
        setTeamspace,
        setTeamspaceById,
        refreshTeamspaces,
        createTeamspace,
        updateTeamspace,
        deleteTeamspace,
        members,
        loadMembers,
        addMember,
        updateMemberRole,
        removeMember,
      }}
    >
      {children}
    </TeamspaceContext.Provider>
  );
}

export function useTeamspace(): TeamspaceContextType {
  const context = useContext(TeamspaceContext);
  if (!context) {
    throw new Error("useTeamspace must be used within a TeamspaceProvider");
  }
  return context;
}
