import { api } from "../../../api/http";
import type {
  ImportacionConfirmada,
  Joven,
  JovenPayload,
  JovenesPagina,
  ListarJovenesParams,
  ParticipanteOpcion,
  PreviewImportado,
} from "../interfaces/joven.interface";

export const jovenesService = {
  async listar(params: ListarJovenesParams = {}): Promise<JovenesPagina> {
    const { data } = await api.get<JovenesPagina>("/jovenes", { params });
    return data;
  },

  async obtener(id: number): Promise<Joven> {
    const { data } = await api.get<Joven>(`/jovenes/${id}`);
    return data;
  },

  async participantes(search?: string): Promise<ParticipanteOpcion[]> {
    const { data } = await api.get<ParticipanteOpcion[]>("/jovenes/participantes", {
      params: search ? { search } : undefined,
    });
    return data;
  },

  async crear(payload: JovenPayload): Promise<Joven> {
    const { data } = await api.post<Joven>("/jovenes", payload);
    return data;
  },

  async actualizar(id: number, payload: JovenPayload): Promise<Joven> {
    const { data } = await api.put<Joven>(`/jovenes/${id}`, payload);
    return data;
  },

  async eliminar(id: number): Promise<void> {
    await api.delete(`/jovenes/${id}`);
  },

  async restaurar(id: number): Promise<Joven> {
    const { data } = await api.patch<Joven>(`/jovenes/${id}/restaurar`);
    return data;
  },

  async previewImportar(texto: string): Promise<PreviewImportado[]> {
    const { data } = await api.post<PreviewImportado[]>(
      "/jovenes/importar/preview",
      { texto },
    );
    return Array.isArray(data) ? data : [];
  },

  async confirmarImportar(
    registros: PreviewImportado[],
  ): Promise<ImportacionConfirmada> {
    const { data } = await api.post<ImportacionConfirmada>(
      "/jovenes/importar/confirmar",
      { registros },
    );
    return data;
  },
};
