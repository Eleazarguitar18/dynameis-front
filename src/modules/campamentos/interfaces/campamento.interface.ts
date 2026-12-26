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
  created_at: string;
}

export interface JovenDisponible {
  id: number;
  alias: string | null;
  recibe_comunicados: boolean;
  nombre_completo: string;
  nombres: string;
  p_apellido: string;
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
