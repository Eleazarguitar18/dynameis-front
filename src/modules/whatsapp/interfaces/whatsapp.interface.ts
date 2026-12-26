export type WhatsappEstado =
  | "desconectado"
  | "conectando"
  | "esperando_qr"
  | "conectado"
  | "cerrando"
  | "error"
  | string;

export interface WhatsappStatus {
  success: boolean;
  estado: WhatsappEstado;
  conectado: boolean;
  qrBase64: string | null;
  qrActualizadoEn: string | null;
  telefono: string | null;
  nombre: string | null;
  mensaje: string;
  intentosReconexion: number;
  ultimoError: string | null;
  conectadoEn: string | null;
}

export interface GrupoWhatsapp {
  id: string;
  nombre: string;
  participantes: number;
}

export interface PabloEstado {
  nombre: string;
  habilitado: boolean;
  canal: string;
  groq_configurado: boolean;
  modelo: string;
  numeros_autorizados: string[];
  total_numeros_autorizados: number;
  alcance: string;
  datos_privados_protegidos: string[];
  mensaje: string;
}

export interface PabloRespuesta {
  respuesta: string;
  fuente: "reglas" | "groq" | "fallback" | string;
}
