import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { useQueryClient } from "@tanstack/react-query";

import { authStorage } from "../api/client";
import { authApi, profilesApi } from "../api/endpoints";
import type { Profile, ProfilePayload, RegisterPayload, User } from "../types";

interface AuthContextValue {
  user: User | null;
  profiles: Profile[];
  activeProfile: Profile | null;
  activeProfileId: string | null;
  initializing: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (payload: RegisterPayload) => Promise<void>;
  logout: () => Promise<void>;
  selectProfile: (profileId: string) => void;
  createProfile: (payload: ProfilePayload) => Promise<Profile>;
  deleteProfile: (profileId: string) => Promise<void>;
  refreshSession: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [user, setUser] = useState<User | null>(null);
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [activeProfileId, setActiveProfileId] = useState<string | null>(() =>
    authStorage.getProfileId(),
  );
  const [initializing, setInitializing] = useState(true);

  const reset = useCallback(() => {
    authStorage.clear();
    setUser(null);
    setProfiles([]);
    setActiveProfileId(null);
    queryClient.clear();
  }, [queryClient]);

  const loadSession = useCallback(async () => {
    if (!authStorage.getAccessToken()) {
      setInitializing(false);
      return;
    }
    try {
      const [me, profileList] = await Promise.all([authApi.me(), profilesApi.list()]);
      setUser(me);
      setProfiles(profileList);

      const storedProfileId = authStorage.getProfileId();
      if (storedProfileId && !profileList.some((profile) => profile.id === storedProfileId)) {
        authStorage.setProfileId(null);
        setActiveProfileId(null);
      }
    } catch {
      reset();
    } finally {
      setInitializing(false);
    }
  }, [reset]);

  useEffect(() => {
    void loadSession();
  }, [loadSession]);

  useEffect(() => {
    const handleExpired = () => reset();
    window.addEventListener("nclone:session-expired", handleExpired);
    return () => window.removeEventListener("nclone:session-expired", handleExpired);
  }, [reset]);

  const login = useCallback(
    async (email: string, password: string) => {
      const tokens = await authApi.login(email, password);
      authStorage.setTokens(tokens);
      await loadSession();
    },
    [loadSession],
  );

  const register = useCallback(
    async (payload: RegisterPayload) => {
      const tokens = await authApi.register(payload);
      authStorage.setTokens(tokens);
      await loadSession();
    },
    [loadSession],
  );

  const logout = useCallback(async () => {
    const refreshToken = authStorage.getRefreshToken();
    try {
      if (refreshToken) await authApi.logout(refreshToken);
    } catch {
      // Si la API no está disponible, cerramos la sesión local igualmente.
    }
    reset();
    queryClient.clear();
  }, [queryClient, reset]);

  const selectProfile = useCallback(
    (profileId: string) => {
      authStorage.setProfileId(profileId);
      setActiveProfileId(profileId);
      queryClient.clear();
    },
    [queryClient],
  );

  const createProfile = useCallback(async (payload: ProfilePayload) => {
    const profile = await profilesApi.create(payload);
    setProfiles((previous) => [...previous, profile]);
    return profile;
  }, []);

  const deleteProfile = useCallback(
    async (profileId: string) => {
      await profilesApi.remove(profileId);
      setProfiles((previous) => previous.filter((profile) => profile.id !== profileId));
      if (authStorage.getProfileId() === profileId) {
        authStorage.setProfileId(null);
        setActiveProfileId(null);
      }
    },
    [],
  );

  const activeProfile = useMemo(
    () => profiles.find((profile) => profile.id === activeProfileId) ?? null,
    [profiles, activeProfileId],
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      profiles,
      activeProfile,
      activeProfileId,
      initializing,
      login,
      register,
      logout,
      selectProfile,
      createProfile,
      deleteProfile,
      refreshSession: loadSession,
    }),
    [
      user,
      profiles,
      activeProfile,
      activeProfileId,
      initializing,
      login,
      register,
      logout,
      selectProfile,
      createProfile,
      deleteProfile,
      loadSession,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth debe usarse dentro de <AuthProvider>");
  }
  return context;
}
