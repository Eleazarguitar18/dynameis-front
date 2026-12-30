import { api } from "../../../api/http";
import type {
  Actividad,
  ActividadPayload,
  AsignarGrupoResponse,
  Campamento,
  CampamentoPayload,
  CrearGruposMasivoPayload,
  CrearGruposMasivoResponse,
  Grupo,
  GrupoPayload,
  JovenDisponible,
  Puntuacion,
  PuntuacionPayload,
  RegistrarResultadoActividadPayload,
  RegistroCampamento,
  ResultadoActividadResponse,
  SugerenciaGrupos,
  SugerirGruposPayload,
} from "../interfaces/campamento.interface";

function filtroCampamento(idCampamento?: number | null) {
  return idCampamento !== undefined && idCampamento !== null
    ? { params: { id_campamento: idCampamento } }
    : undefined;
}

export const campamentosService = {
  // Campamentos
  async campamentos(): Promise<Campamento[]> {
    const { data } = await api.get<Campamento[]>("/campamento");
    return Array.isArray(data) ? data : [];
  },

  async campamentosEliminados(): Promise<Campamento[]> {
    const { data } = await api.get<Campamento[]>("/campamento/deleted");
    return Array.isArray(data) ? data : [];
  },

  async campamento(id: number): Promise<Campamento> {
    const { data } = await api.get<Campamento>(`/campamento/${id}`);
    return data;
  },

  async registro(id: number): Promise<RegistroCampamento> {
    const { data } = await api.get<RegistroCampamento>(
      `/campamento/${id}/registro`,
    );
    return data;
  },

  async crearCampamento(payload: CampamentoPayload): Promise<Campamento> {
    const { data } = await api.post<Campamento>("/campamento", payload);
    return data;
  },

  async actualizarCampamento(
    id: number,
    payload: CampamentoPayload,
  ): Promise<Campamento> {
    const { data } = await api.put<Campamento>(`/campamento/${id}`, payload);
    return data;
  },

  async eliminarCampamento(id: number): Promise<{ message: string }> {
    const { data } = await api.delete<{ message: string }>(
      `/campamento/${id}`,
    );
    return data;
  },

  async restaurarCampamento(id: number): Promise<Campamento> {
    const { data } = await api.patch<Campamento>(`/campamento/${id}/restore`);
    return data;
  },

  async asociarJovenes(
    idCampamento: number,
    idsJovenes: number[],
  ): Promise<{ message: string; agregados: number; existentes: number }> {
    const { data } = await api.post<{
      message: string;
      agregados: number;
      existentes: number;
    }>(`/campamento/${idCampamento}/jovenes`, { ids_jovenes: idsJovenes });
    return data;
  },

  async quitarJoven(
    idCampamento: number,
    idJoven: number,
  ): Promise<{ message: string }> {
    const { data } = await api.delete<{ message: string }>(
      `/campamento/${idCampamento}/jovenes/${idJoven}`,
    );
    return data;
  },

  async asignarGrupoJoven(
    idCampamento: number,
    idJoven: number,
    idGrupo: number | null,
  ): Promise<AsignarGrupoResponse> {
    const { data } = await api.patch<AsignarGrupoResponse>(
      `/campamento/${idCampamento}/jovenes/${idJoven}/grupo`,
      { id_grupo: idGrupo },
    );
    return data;
  },

  async sugerirGrupos(
    idCampamento: number,
    payload: SugerirGruposPayload,
  ): Promise<SugerenciaGrupos> {
    const { data } = await api.post<SugerenciaGrupos>(
      `/campamento/${idCampamento}/grupos/sugerir`,
      payload,
    );
    return data;
  },

  async crearGruposMasivo(
    idCampamento: number,
    payload: CrearGruposMasivoPayload,
  ): Promise<CrearGruposMasivoResponse> {
    const { data } = await api.post<CrearGruposMasivoResponse>(
      `/campamento/${idCampamento}/grupos/masivo`,
      payload,
    );
    return data;
  },

  async jovenesDisponibles(search?: string): Promise<JovenDisponible[]> {
    const { data } = await api.get<JovenDisponible[]>(
      "/jovenes/participantes",
      { params: search ? { search } : undefined },
    );
    return Array.isArray(data) ? data : [];
  },

  // Grupos
  async grupos(idCampamento?: number | null): Promise<Grupo[]> {
    const { data } = await api.get<Grupo[]>(
      "/grupo",
      filtroCampamento(idCampamento),
    );
    return Array.isArray(data) ? data : [];
  },

  async ranking(idCampamento?: number | null): Promise<Grupo[]> {
    const { data } = await api.get<Grupo[]>(
      "/grupo/ranking",
      filtroCampamento(idCampamento),
    );
    return Array.isArray(data) ? data : [];
  },

  async gruposEliminados(idCampamento?: number | null): Promise<Grupo[]> {
    const { data } = await api.get<Grupo[]>(
      "/grupo/deleted",
      filtroCampamento(idCampamento),
    );
    return Array.isArray(data) ? data : [];
  },

  async crearGrupo(payload: GrupoPayload): Promise<Grupo> {
    const { data } = await api.post<Grupo>("/grupo", payload);
    return data;
  },

  async actualizarGrupo(id: number, payload: GrupoPayload): Promise<Grupo> {
    const { data } = await api.put<Grupo>(`/grupo/${id}`, payload);
    return data;
  },

  async eliminarGrupo(id: number): Promise<{ message: string }> {
    const { data } = await api.delete<{ message: string }>(`/grupo/${id}`);
    return data;
  },

  async restaurarGrupo(id: number): Promise<Grupo> {
    const { data } = await api.patch<Grupo>(`/grupo/${id}/restore`);
    return data;
  },

  // Actividades
  async actividades(idCampamento?: number | null): Promise<Actividad[]> {
    const { data } = await api.get<Actividad[]>(
      "/actividad",
      filtroCampamento(idCampamento),
    );
    return Array.isArray(data) ? data : [];
  },

  async crearActividad(payload: ActividadPayload): Promise<Actividad> {
    const { data } = await api.post<Actividad>("/actividad", payload);
    return data;
  },

  async actualizarActividad(
    id: number,
    payload: ActividadPayload,
  ): Promise<Actividad> {
    const { data } = await api.put<Actividad>(`/actividad/${id}`, payload);
    return data;
  },

  async eliminarActividad(id: number): Promise<{ message: string }> {
    const { data } = await api.delete<{ message: string }>(`/actividad/${id}`);
    return data;
  },

  // Puntuaciones
  async puntuacionesGrupo(idGrupo: number): Promise<Puntuacion[]> {
    const { data } = await api.get<Puntuacion[]>(`/puntuacion/grupo/${idGrupo}`);
    return Array.isArray(data) ? data : [];
  },

  async crearPuntuacion(payload: PuntuacionPayload): Promise<Puntuacion> {
    const { data } = await api.post<Puntuacion>("/puntuacion", payload);
    return data;
  },

  async registrarResultadoActividad(
    idActividad: number,
    payload: RegistrarResultadoActividadPayload,
  ): Promise<ResultadoActividadResponse> {
    const { data } = await api.post<ResultadoActividadResponse>(
      `/puntuacion/actividad/${idActividad}/resultado`,
      payload,
    );
    return data;
  },
};
