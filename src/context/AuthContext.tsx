import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import type { ReactNode } from "react";
import { api, getApiErrorMessage, tokenStore } from "../api/http";

export type RolNombre = "Administrador" | "Operador" | "Usuario" | "Participante";

export interface UsuarioSesion {
  id: number;
  name: string;
  email: string;
  roleName: RolNombre | string;
  role: { id: number; nombre: string };
  persona: {
    id: number;
    nombres: string;
    p_apellido: string;
    s_apellido: string | null;
    celular: string | null;
  } | null;
}

interface LoginResponse {
  access_token: string;
  refresh_token: string;
  user: UsuarioSesion;
}

interface AuthContextValue {
  user: UsuarioSesion | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<UsuarioSesion>;
  logout: () => void;
  refreshProfile: () => Promise<void>;
  isAdmin: boolean;
  canWrite: boolean;
  canManageWhatsapp: boolean;
  isParticipante: boolean;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UsuarioSesion | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshProfile = useCallback(async () => {
    if (!tokenStore.access()) {
      setUser(null);
      return;
    }
    try {
      const { data } = await api.get<UsuarioSesion>("/auth/profile");
      setUser(data);
    } catch {
      tokenStore.clear();
      setUser(null);
    }
  }, []);

  useEffect(() => {
    let activo = true;
    const iniciar = async () => {
      if (!tokenStore.access()) {
        if (activo) {
          setUser(null);
          setLoading(false);
        }
        return;
      }
      try {
        const { data } = await api.get<UsuarioSesion>("/auth/profile");
        if (activo) setUser(data);
      } catch {
        tokenStore.clear();
        if (activo) setUser(null);
      } finally {
        if (activo) setLoading(false);
      }
    };
    void iniciar();
    return () => {
      activo = false;
    };
  }, []);

  useEffect(() => {
    const onExpirada = () => {
      tokenStore.clear();
      setUser(null);
    };
    window.addEventListener("dynameis:session-expired", onExpirada);
    return () =>
      window.removeEventListener("dynameis:session-expired", onExpirada);
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    try {
      const { data } = await api.post<LoginResponse>("/auth/login", {
        email: email.trim(),
        password,
      });
      tokenStore.set(data.access_token, data.refresh_token);
      setUser(data.user);
      return data.user;
    } catch (error) {
      throw new Error(
        getApiErrorMessage(error, "No se pudo iniciar sesión."),
      );
    }
  }, []);

  const logout = useCallback(() => {
    tokenStore.clear();
    setUser(null);
  }, []);

  const value = useMemo<AuthContextValue>(() => {
    const roleName = user?.roleName ?? "";
    const isAdmin = roleName === "Administrador";
    const canWrite = isAdmin || roleName === "Operador";
    const isParticipante = roleName === "Participante";
    return {
      user,
      loading,
      login,
      logout,
      refreshProfile,
      isAdmin,
      canWrite,
      canManageWhatsapp: isAdmin,
      isParticipante,
    };
  }, [user, loading, login, logout, refreshProfile]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth debe usarse dentro de AuthProvider.");
  }
  return ctx;
}
