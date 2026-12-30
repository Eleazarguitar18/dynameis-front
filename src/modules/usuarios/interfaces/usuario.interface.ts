export interface Rol {
  id: number;
  nombre: string;
  descripcion: string | null;
}

export interface UsuarioAdmin {
  id: number;
  name: string;
  email: string;
  estado: boolean;
  created_at: string;
  updated_at: string | null;
  role: Rol;
  persona: {
    id: number;
    nombres: string;
    p_apellido: string;
    s_apellido: string | null;
    celular: string | null;
  } | null;
}

export interface UsuariosPagina {
  data: UsuarioAdmin[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface CorreoResultado {
  enviado: boolean;
  driver: string;
  error?: string;
}

export interface CrearUsuarioPayload {
  nombres: string;
  p_apellido: string;
  s_apellido?: string;
  email: string;
  password?: string;
  id_role: number;
  celular?: string;
  id_persona?: number;
}

export type ActualizarUsuarioPayload = Partial<CrearUsuarioPayload> & {
  estado?: boolean;
};

export interface CrearUsuarioResponse {
  usuario: UsuarioAdmin;
  correo: CorreoResultado;
  password_temporal?: string;
}

export interface RestablecerPasswordResponse {
  message: string;
  password_temporal: string;
  correo: CorreoResultado;
}
