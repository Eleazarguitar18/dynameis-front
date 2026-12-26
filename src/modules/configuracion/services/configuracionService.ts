import { api } from "../../../api/http";
import type {
  ConfigItem,
  MailEstado,
  MailPruebaResultado,
} from "../interfaces/configuracion.interface";

export const configuracionService = {
  async listar(): Promise<ConfigItem[]> {
    const { data } = await api.get<ConfigItem[]>("/configuracion");
    return Array.isArray(data) ? data : [];
  },

  async establecer(
    clave: string,
    valor: string,
    descripcion?: string,
  ): Promise<ConfigItem> {
    const { data } = await api.put<ConfigItem>(
      `/configuracion/${encodeURIComponent(clave)}`,
      { valor, descripcion: descripcion?.trim() || undefined },
    );
    return data;
  },

  async eliminar(clave: string): Promise<{ message: string }> {
    const { data } = await api.delete<{ message: string }>(
      `/configuracion/${encodeURIComponent(clave)}`,
    );
    return data;
  },

  async mailEstado(): Promise<MailEstado> {
    const { data } = await api.get<MailEstado>("/mail/estado");
    return data;
  },

  async enviarMailPrueba(to: string): Promise<MailPruebaResultado> {
    const { data } = await api.post<MailPruebaResultado>("/mail/prueba", {
      to,
    });
    return data;
  },
};
