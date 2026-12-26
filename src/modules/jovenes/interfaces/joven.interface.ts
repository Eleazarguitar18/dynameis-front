export interface JovenDireccion {
  id?: number;
  zona: string | null;
  calle: string | null;
  numero: string | null;
  referencia: string | null;
}

export type TipoContacto = "padre" | "madre" | "otro";

export interface JovenContacto {
  id?: number;
  tipo: TipoContacto | string;
  nombre: string | null;
  telefono: string | null;
  parentesco: string | null;
}

export interface JovenInfoEspiritual {
  id?: number;
  fecha_conversion: string | null;
  fecha_bautizo: string | null;
  recibio_discipulado: boolean | null;
  quien_discipulado: string | null;
  como_llego_iglesia: string | null;
}

export interface Joven {
  id: number;
  alias: string | null;
  recibe_comunicados: boolean;
  estado: boolean;
  created_at: string;
  updated_at: string | null;
  persona: {
    id: number;
    nombres: string;
    p_apellido: string;
    s_apellido: string | null;
    fecha_nacimiento: string | null;
    ci: string | null;
    celular: string | null;
    genero: string;
  };
  direccion: JovenDireccion | null;
  contactos: JovenContacto[];
  info_espiritual: JovenInfoEspiritual | null;
  nombre_completo: string;
  edad: number | null;
}

export interface JovenesPagina {
  data: Joven[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface ListarJovenesParams {
  search?: string;
  page?: number;
  limit?: number;
  recibe_comunicados?: boolean;
}

export interface JovenPayload {
  nombres: string;
  p_apellido: string;
  s_apellido?: string;
  fecha_nacimiento?: string;
  ci?: string;
  celular?: string;
  genero?: string;
  alias?: string;
  recibe_comunicados?: boolean;
  direccion?: Partial<JovenDireccion>;
  contactos?: Array<Partial<JovenContacto>>;
  info_espiritual?: Partial<JovenInfoEspiritual>;
}

export interface ParticipanteOpcion {
  id: number;
  alias: string | null;
  recibe_comunicados: boolean;
  nombre_completo: string;
  nombres: string;
  p_apellido: string;
  celular: string | null;
  ci: string | null;
}

export interface PreviewImportado {
  fila: number;
  incluir: boolean;
  advertencias: string[];
  texto_original: string;
  nombres: string;
  p_apellido: string;
  s_apellido?: string;
  fecha_nacimiento?: string;
  ci?: string;
  celular?: string;
  genero?: string;
  alias?: string;
  recibe_comunicados: boolean;
  direccion?: Partial<JovenDireccion>;
  contactos?: Array<Partial<JovenContacto>>;
  info_espiritual?: Partial<JovenInfoEspiritual>;
}

export interface ImportacionConfirmada {
  message: string;
  creados?: number;
  ids?: number[];
}
