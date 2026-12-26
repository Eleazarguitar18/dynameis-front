export interface DashboardComunicado {
  id: number;
  titulo: string;
  motivo: string | null;
  fecha_texto: string | null;
  lugar: string | null;
  created_at: string;
}

export interface DashboardEnvio {
  id: number;
  id_comunicado: number;
  titulo: string | null;
  destino: string;
  estado: string;
  total: number;
  enviados: number;
  fallidos: number;
  pendientes: number;
  created_at: string;
}

export interface DashboardCumpleanio {
  id: number;
  nombre: string;
  alias: string | null;
  fecha_nacimiento: string;
  dia: number;
  mes: number;
  edad: number | null;
}

export interface DashboardResumen {
  comunidad: string;
  fecha: string;
  mes_actual: string;
  jovenes: {
    total: number;
    reciben_comunicados: number;
    sin_celular: number;
  };
  usuarios: { activos: number };
  comunicados: {
    total: number;
    mes: number;
    ultimos: DashboardComunicado[];
  };
  envios: {
    total: number;
    mes: number;
    completados: number;
    recientes: DashboardEnvio[];
  };
  cumpleanios: {
    mes: string;
    total_mes: number;
    hoy: DashboardCumpleanio[];
    del_mes: DashboardCumpleanio[];
  };
  campamentos: {
    grupos: number;
    ranking: Array<{
      id: number;
      nombre: string;
      color_hex: string | null;
      puntos_total: number;
    }>;
  };
  whatsapp: {
    estado: string;
    conectado: boolean;
    telefono: string | null;
    nombre: string | null;
    mensaje: string;
    conectado_en: string | null;
  };
  pablo: {
    habilitado: boolean;
    canal: string;
    groq_configurado: boolean;
    numeros_autorizados: number;
  };
}
