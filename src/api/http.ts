import axios, { AxiosHeaders } from "axios";
import type { AxiosError, InternalAxiosRequestConfig } from "axios";

const rawBase = (
  import.meta.env.VITE_API_BASE_URL as string | undefined
)?.trim();

function defaultApiBase(): string {
  if (typeof window === "undefined") return "http://localhost:3000/api";
  const { protocol, hostname } = window.location;
  return `${protocol}//${hostname}:3000/api`;
}

export const API_BASE_URL = (rawBase || defaultApiBase()).replace(
  /\/+$/,
  "",
);

export const SOCKET_URL = API_BASE_URL.replace(/\/api$/, "");

const ACCESS_KEY = "dynameis_access_token";
const REFRESH_KEY = "dynameis_refresh_token";

export const tokenStore = {
  access(): string | null {
    try {
      return localStorage.getItem(ACCESS_KEY);
    } catch {
      return null;
    }
  },
  refresh(): string | null {
    try {
      return localStorage.getItem(REFRESH_KEY);
    } catch {
      return null;
    }
  },
  set(access: string, refresh?: string | null): void {
    try {
      localStorage.setItem(ACCESS_KEY, access);
      if (refresh) localStorage.setItem(REFRESH_KEY, refresh);
    } catch {
      // Almacenamiento no disponible: la sesión durará lo que esta pestaña.
    }
  },
  clear(): void {
    try {
      localStorage.removeItem(ACCESS_KEY);
      localStorage.removeItem(REFRESH_KEY);
    } catch {
      // Sin almacenamiento por limpiar.
    }
  },
};

export const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
  headers: { "Content-Type": "application/json" },
});

api.interceptors.request.use((config) => {
  const token = tokenStore.access();
  if (token) {
    if (!(config.headers instanceof AxiosHeaders)) {
      config.headers = new AxiosHeaders(config.headers);
    }
    config.headers.set("Authorization", `Bearer ${token}`);
  }
  return config;
});

interface RetryConfig extends InternalAxiosRequestConfig {
  _retry?: boolean;
}

interface RefreshResponse {
  access_token: string;
  refresh_token?: string;
}

let refreshPromise: Promise<string | null> | null = null;

async function refreshAccessToken(): Promise<string | null> {
  const refresh = tokenStore.refresh();
  if (!refresh) return null;
  try {
    const { data } = await axios.post<RefreshResponse>(
      `${API_BASE_URL}/auth/refresh_token`,
      {},
      { headers: { Authorization: `Bearer ${refresh}` }, timeout: 15000 },
    );
    tokenStore.set(data.access_token, data.refresh_token ?? refresh);
    return data.access_token;
  } catch {
    tokenStore.clear();
    window.dispatchEvent(new Event("dynameis:session-expired"));
    return null;
  }
}

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const config = error.config as RetryConfig | undefined;
    const status = error.response?.status;
    const url = config?.url ?? "";
    const esAuthPublica =
      url.includes("/auth/login") ||
      url.includes("/auth/refresh_token") ||
      url.includes("/auth/forgot-password") ||
      url.includes("/auth/reset-password");

    if (status === 401 && config && !config._retry && !esAuthPublica) {
      config._retry = true;
      if (!refreshPromise) {
        refreshPromise = refreshAccessToken().finally(() => {
          refreshPromise = null;
        });
      }
      const token = await refreshPromise;
      if (token) {
        if (!(config.headers instanceof AxiosHeaders)) {
          config.headers = new AxiosHeaders(config.headers);
        }
        config.headers.set("Authorization", `Bearer ${token}`);
        return api.request(config);
      }
    }

    return Promise.reject(error);
  },
);

interface ApiErrorBody {
  message?: string | string[];
  error?: string;
}

export function getApiErrorMessage(
  error: unknown,
  fallback = "Ocurrió un error inesperado. Intenta nuevamente.",
): string {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as ApiErrorBody | undefined;
    const message = data?.message ?? data?.error;
    if (Array.isArray(message) && message.length) return message.join(". ");
    if (typeof message === "string" && message.trim()) return message;
    if (error.code === "ECONNABORTED") {
      return "La solicitud tardó demasiado. Intenta nuevamente.";
    }
    if (!error.response) {
      return "No se pudo conectar con el servidor. Verifica tu conexión e intenta nuevamente.";
    }
  }
  if (error instanceof Error && error.message.trim()) return error.message;
  return fallback;
}
