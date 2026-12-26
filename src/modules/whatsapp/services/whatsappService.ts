import { api } from "../../../api/http";
import type {
  GrupoWhatsapp,
  PabloEstado,
  PabloRespuesta,
  WhatsappStatus,
} from "../interfaces/whatsapp.interface";

export const whatsappService = {
  async estado(): Promise<WhatsappStatus> {
    const { data } = await api.get<WhatsappStatus>("/whatsapp/estado");
    return data;
  },

  async conectar(): Promise<WhatsappStatus> {
    const { data } = await api.post<WhatsappStatus>("/whatsapp/conectar");
    return data;
  },

  async reconectar(): Promise<WhatsappStatus> {
    const { data } = await api.post<WhatsappStatus>("/whatsapp/reconectar");
    return data;
  },

  async cerrarSesion(): Promise<WhatsappStatus> {
    const { data } = await api.post<WhatsappStatus>("/whatsapp/cerrar-sesion");
    return data;
  },

  async reset(): Promise<WhatsappStatus> {
    const { data } = await api.post<WhatsappStatus>("/whatsapp/reset", null, {
      timeout: 45000,
    });
    return data;
  },

  async grupos(): Promise<GrupoWhatsapp[]> {
    const { data } = await api.get<GrupoWhatsapp[]>("/whatsapp/grupos", {
      timeout: 30000,
    });
    return Array.isArray(data) ? data : [];
  },

  async enviarPrueba(telefono: string, mensaje?: string): Promise<{ message: string }> {
    const { data } = await api.post<{ message: string }>(
      "/whatsapp/enviar-prueba",
      { telefono, mensaje: mensaje?.trim() || undefined },
    );
    return data;
  },

  async pabloEstado(): Promise<PabloEstado> {
    const { data } = await api.get<PabloEstado>("/asistente-ia/estado");
    return data;
  },

  async pabloProbar(texto: string): Promise<PabloRespuesta> {
    const { data } = await api.post<PabloRespuesta>("/asistente-ia/probar", {
      texto,
    });
    return data;
  },
};
