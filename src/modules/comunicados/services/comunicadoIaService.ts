import { api } from "../../../api/http";

export type TonoComunicado = "cercano" | "formal" | "entusiasta";
export type NivelEmojisComunicado = "sin" | "sutil" | "gracia";

export interface PropuestaComunicadoIa {
  titulo: string;
  motivo: string;
  fecha: string;
  lugar: string;
  mensaje: string;
}

export interface RedactarComunicadoIaPayload {
  idea: string;
  tono?: TonoComunicado;
  emojis?: NivelEmojisComunicado;
}

export interface MejorarMotivoIaPayload {
  motivo: string;
  titulo?: string;
  fecha_texto?: string;
  lugar?: string;
  tono?: TonoComunicado;
}

export interface MejorarMensajeIaPayload {
  mensaje: string;
  titulo?: string;
  tono?: TonoComunicado;
  emojis?: NivelEmojisComunicado;
}

export const comunicadoIaService = {
  async redactar(
    payload: RedactarComunicadoIaPayload,
  ): Promise<PropuestaComunicadoIa[]> {
    const { data } = await api.post<{ propuestas: PropuestaComunicadoIa[] }>(
      "/asistente-ia/comunicados/redactar",
      payload,
      { timeout: 60000 },
    );
    return Array.isArray(data?.propuestas) ? data.propuestas : [];
  },

  async mejorarMotivo(
    payload: MejorarMotivoIaPayload,
  ): Promise<{ motivo: string }> {
    const { data } = await api.post<{ motivo: string }>(
      "/asistente-ia/comunicados/mejorar-motivo",
      payload,
      { timeout: 60000 },
    );
    return data;
  },

  async mejorarMensaje(
    payload: MejorarMensajeIaPayload,
  ): Promise<{ mensaje: string }> {
    const { data } = await api.post<{ mensaje: string }>(
      "/asistente-ia/comunicados/mejorar-mensaje",
      payload,
      { timeout: 60000 },
    );
    return data;
  },
};
