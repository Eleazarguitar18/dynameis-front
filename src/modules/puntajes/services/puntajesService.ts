import { api } from "../../../api/http";
import type {
  CampamentoPublico,
  MiGrupoParticipante,
  TableroPuntajes,
} from "../interfaces/tablero.interface";

export const puntajesService = {
  async campamentosPublicos(): Promise<CampamentoPublico[]> {
    const { data } = await api.get<CampamentoPublico[]>(
      "/tablero/campamentos",
    );
    return Array.isArray(data) ? data : [];
  },

  async tablero(idCampamento: number): Promise<TableroPuntajes> {
    const { data } = await api.get<TableroPuntajes>(
      `/tablero/campamento/${idCampamento}`,
    );
    return data;
  },

  async miGrupo(): Promise<MiGrupoParticipante> {
    const { data } = await api.get<MiGrupoParticipante>("/tablero/mi-grupo");
    return data;
  },
};
