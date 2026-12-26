import { api } from "../../../api/http";
import type {
  ActualizarUsuarioPayload,
  CrearUsuarioPayload,
  CrearUsuarioResponse,
  RestablecerPasswordResponse,
  Rol,
  UsuarioAdmin,
  UsuariosPagina,
} from "../interfaces/usuario.interface";

export const usuariosService = {
  async listar(params: {
    search?: string;
    page?: number;
    limit?: number;
  }): Promise<UsuariosPagina> {
    const { data } = await api.get<UsuariosPagina>("/usuarios", { params });
    return data;
  },

  async roles(): Promise<Rol[]> {
    const { data } = await api.get<Rol[]>("/usuarios/roles");
    return Array.isArray(data) ? data : [];
  },

  async crear(payload: CrearUsuarioPayload): Promise<CrearUsuarioResponse> {
    const { data } = await api.post<CrearUsuarioResponse>("/usuarios", payload);
    return data;
  },

  async actualizar(
    id: number,
    payload: ActualizarUsuarioPayload,
  ): Promise<UsuarioAdmin> {
    const { data } = await api.put<UsuarioAdmin>(`/usuarios/${id}`, payload);
    return data;
  },

  async eliminar(id: number): Promise<{ message: string }> {
    const { data } = await api.delete<{ message: string }>(`/usuarios/${id}`);
    return data;
  },

  async restaurar(id: number): Promise<UsuarioAdmin> {
    const { data } = await api.patch<UsuarioAdmin>(`/usuarios/${id}/restaurar`);
    return data;
  },

  async restablecerPassword(
    id: number,
  ): Promise<RestablecerPasswordResponse> {
    const { data } = await api.post<RestablecerPasswordResponse>(
      `/usuarios/${id}/restablecer-password`,
    );
    return data;
  },
};
