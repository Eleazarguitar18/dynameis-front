export interface CampamentoPublico {
  id: number;
  nombre: string;
  descripcion: string | null;
  fecha_inicio: string;
  fecha_fin: string | null;
  lugar: string | null;
}

export interface IntegranteGrupo {
  id: number;
  nombre: string;
  alias: string | null;
  edad: number | null;
  genero: string;
}

export interface PuntosActividadGrupo {
  id_actividad: number | null;
  actividad_nombre: string;
  puntos: number;
}

export interface GrupoTablero {
  id: number;
  nombre: string;
  color_hex: string | null;
  puntos_total: number;
  posicion: number;
  total_integrantes: number;
  integrantes: IntegranteGrupo[];
  puntos_por_actividad: PuntosActividadGrupo[];
}

export interface PuntuacionActividadGrupo {
  id_grupo: number;
  grupo_nombre: string;
  grupo_color: string | null;
  monto: number;
  motivo: string;
}

export interface ActividadTablero {
  id: number;
  nombre: string;
  descripcion: string | null;
  puntos_base: number;
  porcentaje_reduccion: number;
  categoria: string | null;
  total_otorgado: number;
  veces_puntuada: number;
  puntuaciones: PuntuacionActividadGrupo[];
}

export interface PuntuacionTablero {
  id: number;
  monto: number;
  motivo: string;
  id_grupo: number;
  grupo_nombre: string;
  grupo_color: string | null;
  id_actividad: number | null;
  actividad_nombre: string | null;
  url_evidencia: string | null;
  created_at: string;
}

export interface TableroPuntajes {
  campamento: {
    id: number;
    nombre: string;
    descripcion: string | null;
    fecha_inicio: string;
    fecha_fin: string | null;
    lugar: string | null;
  };
  grupos: GrupoTablero[];
  actividades: ActividadTablero[];
  puntuaciones: PuntuacionTablero[];
  resumen: {
    total_grupos: number;
    total_participantes: number;
    total_participantes_asignados: number;
    total_actividades: number;
    total_puntos: number;
    puntos_positivos: number;
    puntos_negativos: number;
    total_puntuaciones: number;
    ultima_actualizacion: string;
  };
}

export interface MiGrupoParticipante {
  vinculado: boolean;
  asignado: boolean;
  id_joven?: number;
  id_campamento?: number;
  campamento?: {
    id: number;
    nombre: string;
    fecha_inicio: string;
    fecha_fin: string | null;
    lugar: string | null;
  };
  id_grupo?: number | null;
  grupo?: {
    id: number;
    nombre: string;
    color_hex: string | null;
    puntos_total: number;
  } | null;
  message: string;
}
