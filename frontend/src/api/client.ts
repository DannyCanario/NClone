import axios, { AxiosError, type InternalAxiosRequestConfig } from "axios";

import type { TokenPair } from "../types";

const API_URL = import.meta.env.VITE_API_URL || "/api/v1";

const ACCESS_TOKEN_KEY = "nclone.access_token";
const REFRESH_TOKEN_KEY = "nclone.refresh_token";
const PROFILE_ID_KEY = "nclone.profile_id";

export const authStorage = {
  getAccessToken: () => localStorage.getItem(ACCESS_TOKEN_KEY),
  getRefreshToken: () => localStorage.getItem(REFRESH_TOKEN_KEY),
  getProfileId: () => localStorage.getItem(PROFILE_ID_KEY),
  setTokens(tokens: TokenPair) {
    localStorage.setItem(ACCESS_TOKEN_KEY, tokens.access_token);
    localStorage.setItem(REFRESH_TOKEN_KEY, tokens.refresh_token);
  },
  setProfileId(profileId: string | null) {
    if (profileId) localStorage.setItem(PROFILE_ID_KEY, profileId);
    else localStorage.removeItem(PROFILE_ID_KEY);
  },
  clear() {
    localStorage.removeItem(ACCESS_TOKEN_KEY);
    localStorage.removeItem(REFRESH_TOKEN_KEY);
    localStorage.removeItem(PROFILE_ID_KEY);
  },
};

/** Cliente normal: añade el token de acceso y el perfil activo. */
export const api = axios.create({
  baseURL: API_URL,
  timeout: 20000,
});

/** Cliente auxiliar para refrescar tokens sin interceptor (evita bucles). */
const rawApi = axios.create({ baseURL: API_URL, timeout: 20000 });

api.interceptors.request.use((config) => {
  const token = authStorage.getAccessToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  const profileId = authStorage.getProfileId();
  if (profileId) {
    config.headers["X-Profile-Id"] = profileId;
  }
  return config;
});

interface RetryableConfig extends InternalAxiosRequestConfig {
  _retry?: boolean;
}

let refreshPromise: Promise<string> | null = null;

function sessionExpired() {
  authStorage.clear();
  window.dispatchEvent(new Event("nclone:session-expired"));
}

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const original = error.config as RetryableConfig | undefined;
    const status = error.response?.status;
    const isAuthRoute =
      original?.url?.includes("/auth/login") ||
      original?.url?.includes("/auth/register") ||
      original?.url?.includes("/auth/refresh");

    if (!original || status !== 401 || original._retry || isAuthRoute) {
      return Promise.reject(error);
    }

    const refreshToken = authStorage.getRefreshToken();
    if (!refreshToken) {
      sessionExpired();
      return Promise.reject(error);
    }

    original._retry = true;
    try {
      refreshPromise =
        refreshPromise ??
        rawApi
          .post<TokenPair>("/auth/refresh", { refresh_token: refreshToken })
          .then((response) => {
            authStorage.setTokens(response.data);
            return response.data.access_token;
          })
          .finally(() => {
            refreshPromise = null;
          });

      const newAccessToken = await refreshPromise;
      original.headers = original.headers ?? {};
      original.headers.Authorization = `Bearer ${newAccessToken}`;
      return api(original);
    } catch (refreshError) {
      sessionExpired();
      return Promise.reject(refreshError);
    }
  },
);

/** Extrae un mensaje legible de un error de axios o de validación de FastAPI. */
export function getErrorMessage(
  error: unknown,
  fallback = "Ha ocurrido un error. Inténtalo de nuevo.",
): string {
  if (axios.isAxiosError(error)) {
    const detail = (error.response?.data as { detail?: unknown } | undefined)?.detail;
    if (typeof detail === "string") return detail;
    if (Array.isArray(detail)) {
      const messages = detail
        .map((item) => (item as { msg?: string }).msg)
        .filter((message): message is string => Boolean(message));
      if (messages.length) return messages.join(". ");
    }
    if (error.code === "ERR_NETWORK") {
      return "No se puede conectar con el servidor. Comprueba que la API esté arrancada.";
    }
  }
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}

export { API_URL };
