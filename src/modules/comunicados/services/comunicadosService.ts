import { api, API_BASE_URL, tokenStore } from "../../../api/http";
import type {
  Comunicado,
  ComunicadoEnvio,
  ComunicadoPayload,
  ComunicadosPagina,
  EnviarComunicadoPayload,
  PreviewComunicado,
} from "../interfaces/comunicado.interface";

export const comunicadosService = {
  async listar(params: {
    search?: string;
    page?: number;
    limit?: number;
  }): Promise<ComunicadosPagina> {
    const { data } = await api.get<ComunicadosPagina>("/comunicados", { params });
    return data;
  },

  async obtener(id: number): Promise<Comunicado> {
    const { data } = await api.get<Comunicado>(`/comunicados/${id}`);
    return data;
  },

  async crear(payload: ComunicadoPayload): Promise<Comunicado> {
    const { data } = await api.post<Comunicado>("/comunicados", payload);
    return data;
  },

  async actualizar(id: number, payload: ComunicadoPayload): Promise<Comunicado> {
    const { data } = await api.put<Comunicado>(`/comunicados/${id}`, payload);
    return data;
  },

  async eliminar(id: number): Promise<void> {
    await api.delete(`/comunicados/${id}`);
  },

  async preview(payload: ComunicadoPayload): Promise<PreviewComunicado> {
    const { data } = await api.post<PreviewComunicado>(
      "/comunicados/preview",
      payload,
      { timeout: 60000 },
    );
    return data;
  },

  async imagenBlob(id: number): Promise<{ blob: Blob; filename: string }> {
    const token = tokenStore.access();
    const res = await fetch(`${API_BASE_URL}/comunicados/${id}/imagen`, {
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    });
    if (!res.ok) {
      throw new Error("No se pudo descargar la imagen del comunicado.");
    }
    const blob = await res.blob();
    const disposition = res.headers.get("Content-Disposition") ?? "";
    const match = /filename="?([^";]+)"?/i.exec(disposition);
    return {
      blob,
      filename: match?.[1] ?? `comunicado-${id}.png`,
    };
  },

  async enviar(
    id: number,
    payload: EnviarComunicadoPayload,
  ): Promise<ComunicadoEnvio> {
    const { data } = await api.post<ComunicadoEnvio>(
      `/comunicados/${id}/enviar`,
      payload,
    );
    return data;
  },

  async listarEnvios(params?: {
    comunicado_id?: number;
    limit?: number;
  }): Promise<ComunicadoEnvio[]> {
    const { data } = await api.get<ComunicadoEnvio[]>("/comunicados/envios", {
      params,
    });
    return Array.isArray(data) ? data : [];
  },

  async obtenerEnvio(id: number): Promise<ComunicadoEnvio> {
    const { data } = await api.get<ComunicadoEnvio>(`/comunicados/envios/${id}`);
    return data;
  },

  async reintentar(id: number): Promise<ComunicadoEnvio> {
    const { data } = await api.post<ComunicadoEnvio>(
      `/comunicados/envios/${id}/reintentar`,
    );
    return data;
  },
};
