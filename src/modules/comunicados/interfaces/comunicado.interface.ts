export type BgMode = "poster" | "clean" | "custom";

export interface ComunicadoParticipante {
  id?: number;
  id_joven: number | null;
  nombre: string;
  rol: string | null;
  seleccionado: boolean;
  orden: number;
}

export interface Comunicado {
  id: number;
  titulo: string;
  motivo: string | null;
  fecha_texto: string | null;
  lugar: string | null;
  mensaje: string | null;
  bg_mode: BgMode;
  bg_custom?: string | null;
  tiene_bg_custom: boolean;
  scrim: number;
  mostrar_iconos: boolean;
  participantes: ComunicadoParticipante[];
  estado: boolean;
  created_at: string;
  updated_at: string | null;
}

export interface ComunicadosPagina {
  data: Comunicado[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface ParticipantePayload {
  id_joven?: number | null;
  nombre: string;
  rol?: string | null;
  seleccionado?: boolean;
  orden?: number;
}

export interface ComunicadoPayload {
  titulo: string;
  motivo?: string;
  fecha_texto?: string;
  lugar?: string;
  mensaje?: string;
  bg_mode?: BgMode;
  bg_custom?: string;
  scrim?: number;
  mostrar_iconos?: boolean;
  participantes?: ParticipantePayload[];
}

export interface PreviewComunicado {
  data_url: string;
  base64: string;
  width: number;
  height: number;
  filename: string;
  mensaje: string;
  generated_message: string;
}

export type DestinoEnvio = "jovenes" | "grupo" | "prueba";

export interface EnviarComunicadoPayload {
  destino: DestinoEnvio;
  grupo_jid?: string;
  grupo_nombre?: string;
  telefono_prueba?: string;
  joven_ids?: number[];
}

export interface EnvioDestino {
  id: number;
  id_joven: number | null;
  nombre: string;
  telefono: string | null;
  jid: string | null;
  estado: string;
  error: string | null;
  enviado_en: string | null;
  orden: number;
}

export interface ComunicadoEnvio {
  id: number;
  id_comunicado: number;
  comunicado?: { id: number; titulo: string } | null;
  destino: DestinoEnvio;
  grupo_jid: string | null;
  grupo_nombre: string | null;
  telefono_prueba: string | null;
  estado: string;
  total: number;
  enviados: number;
  fallidos: number;
  pendientes: number;
  error: string | null;
  iniciado_en: string | null;
  finalizado_en: string | null;
  created_at: string;
  destinos?: EnvioDestino[];
}

export interface GrupoWhatsapp {
  id: string;
  nombre: string;
  participantes: number;
}
