export interface Campamento {
  id: number;
  nombre: string;
  descripcion: string | null;
  fecha_inicio: string;
  fecha_fin: string | null;
  lugar: string | null;
  estado: boolean;
  created_at: string;
  updated_at: string | null;
  total_grupos: number;
  total_actividades: number;
  total_jovenes: number;
  total_puntos: number;
}

export interface CampamentoPayload {
  nombre: string;
  descripcion?: string;
  fecha_inicio: string;
  fecha_fin?: string | null;
  lugar?: string;
}

export interface Grupo {
  id: number;
  nombre: string;
  color_hex: string | null;
  puntos_total: number;
  id_campamento: number | null;
  estado: boolean;
  created_at: string;
  updated_at: string | null;
  total_integrantes?: number;
}

export interface GrupoPayload {
  nombre: string;
  color_hex?: string;
  id_campamento?: number | null;
}

export interface Actividad {
  id: number;
  nombre: string;
  descripcion: string | null;
  puntos_base: number;
  porcentaje_reduccion: number;
  categoria: string | null;
  id_campamento: number | null;
  estado: boolean;
  created_at: string;
  updated_at: string | null;
}

export interface ActividadPayload {
  nombre: string;
  descripcion?: string;
  puntos_base: number;
  porcentaje_reduccion?: number;
  categoria?: string;
  id_campamento?: number | null;
}

export interface Puntuacion {
  id: number;
  monto: number;
  motivo: string;
  id_grupo: number;
  id_actividad: number | null;
  id_campamento: number | null;
  url_evidencia: string | null;
  estado: boolean;
  created_at: string;
  actividad?: { id: number; nombre: string } | null;
  grupo?: { id: number; nombre: string } | null;
}

export interface PuntuacionPayload {
  monto: number;
  motivo: string;
  id_grupo: number;
  id_actividad?: number;
  url_evidencia?: string;
}

export interface ResultadoActividadItemPayload {
  id_grupo: number;
  posicion: number;
}

export interface RegistrarResultadoActividadPayload {
  resultados: ResultadoActividadItemPayload[];
}

export interface ResultadoActividadResponse {
  message: string;
  id_actividad: number;
  actividad: {
    id: number;
    nombre: string;
    puntos_base: number;
    porcentaje_reduccion: number;
  };
  reemplazados: number;
  resultados: Array<{
    id_grupo: number;
    grupo_nombre: string;
    posicion: number;
    monto: number;
  }>;
}

export interface JovenCampamento {
  id: number;
  id_asociacion: number;
  alias: string | null;
  nombre_completo: string;
  nombres: string;
  p_apellido: string;
  s_apellido: string | null;
  celular: string | null;
  rol: string | null;
  edad: number | null;
  genero: string;
  id_grupo: number | null;
  grupo_nombre: string | null;
  created_at: string;
}

export interface SugerirGruposPayload {
  numero_grupos: number;
  numero_participantes?: number;
  ids_jovenes?: number[];
}

export interface ParticipanteSugerencia {
  id: number;
  nombre: string;
  nombre_completo?: string;
  alias?: string | null;
  edad: number | null;
  genero: string;
  id_grupo_actual?: number | null;
}

export interface GrupoSugerido {
  nombre: string;
  color_hex: string | null;
  ids_jovenes: number[];
  integrantes: ParticipanteSugerencia[];
}

export interface SugerenciaGrupos {
  id_campamento: number;
  campamento: { id: number; nombre: string };
  numero_grupos: number;
  total_participantes: number;
  fuente: "ia" | "local";
  criterios: string;
  seleccionados: number[];
  candidatos: ParticipanteSugerencia[];
  grupos: GrupoSugerido[];
}

export interface GrupoMasivoPayloadItem {
  nombre: string;
  color_hex?: string;
  ids_jovenes: number[];
}

export interface CrearGruposMasivoPayload {
  grupos: GrupoMasivoPayloadItem[];
}

export interface CrearGruposMasivoResponse {
  message: string;
  grupos_creados: number;
  jovenes_asignados: number;
  grupos: Grupo[];
  asignaciones: Array<{
    id_joven: number;
    id_grupo: number;
    grupo_nombre: string;
  }>;
}

export interface AsignarGrupoResponse {
  message: string;
  id_joven: number;
  id_grupo: number | null;
  grupo: { id: number; nombre: string; color_hex: string | null } | null;
}

export interface JovenDisponible {
  id: number;
  id_persona: number;
  alias: string | null;
  recibe_comunicados: boolean;
  nombre_completo: string;
  nombres: string;
  p_apellido: string;
  s_apellido?: string | null;
  celular: string | null;
  ci: string | null;
}

export type TipoMovimiento = "puntuacion" | "grupo" | "actividad" | "joven";

export interface MovimientoCampamento {
  id: string;
  tipo: TipoMovimiento;
  fecha: string;
  titulo: string;
  detalle: string;
  monto: number | null;
  grupo: string | null;
  actividad: string | null;
}

export interface RegistroCampamento {
  campamento: {
    id: number;
    nombre: string;
    descripcion: string | null;
    fecha_inicio: string;
    fecha_fin: string | null;
    lugar: string | null;
    estado: boolean;
    created_at: string;
  };
  grupos: Grupo[];
  actividades: Actividad[];
  jovenes: JovenCampamento[];
  puntuaciones: Puntuacion[];
  movimientos: MovimientoCampamento[];
  resumen: {
    total_grupos: number;
    total_actividades: number;
    total_jovenes: number;
    total_puntos: number;
    total_puntuaciones: number;
    puntos_positivos: number;
    puntos_negativos: number;
  };
}
