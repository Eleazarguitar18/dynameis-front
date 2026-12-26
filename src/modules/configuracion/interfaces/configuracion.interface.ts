export interface ConfigItem {
  id: number;
  clave: string;
  valor: string;
  descripcion: string | null;
  updated_at: string | null;
}

export interface MailEstado {
  driver: "smtp" | "resend" | "log" | string;
  from: string;
  smtpConfigurado: boolean;
  resendConfigurado: boolean;
  modoDesarrollo: boolean;
  mensaje: string;
}

export interface MailPruebaResultado {
  id: string;
  driver: string;
  to: string;
  subject: string;
  previewHtml?: string;
}
