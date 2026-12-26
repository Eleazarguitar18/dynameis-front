import { useEffect, useState } from "react";
import { Link } from "react-router";
import { Wifi, WifiOff } from "lucide-react";
import { api } from "../../api/http";
import { useAuth } from "../../context/AuthContext";

interface EstadoResumen {
  estado: string;
  conectado: boolean;
  telefono: string | null;
}

export function WhatsAppStatusPill() {
  const { canWrite } = useAuth();
  const [estado, setEstado] = useState<EstadoResumen | null>(null);

  useEffect(() => {
    let activo = true;
    const cargar = async () => {
      try {
        const { data } = await api.get<EstadoResumen>("/whatsapp/estado");
        if (activo) setEstado(data);
      } catch {
        if (activo) setEstado(null);
      }
    };
    void cargar();
    const timer = window.setInterval(() => void cargar(), 15000);
    return () => {
      activo = false;
      window.clearInterval(timer);
    };
  }, []);

  if (!estado) return null;

  const contenido = (
    <>
      {estado.conectado ? (
        <Wifi size={13} className="text-emerald-300" />
      ) : (
        <WifiOff size={13} className="text-gold/70" />
      )}
      <span className="hidden sm:inline">
        {estado.conectado ? "WhatsApp conectado" : "WhatsApp sin conectar"}
      </span>
      <span className="sm:hidden">
        {estado.conectado ? "Conectado" : "Sin conectar"}
      </span>
    </>
  );

  const clases = `inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[0.7rem] font-medium transition ${
    estado.conectado
      ? "border-emerald-400/30 bg-emerald-400/10 text-emerald-200"
      : "border-line bg-gold/5 text-gold-light"
  }`;

  if (canWrite) {
    return (
      <Link
        to="/whatsapp"
        className={`${clases} hover:border-line-strong`}
        title="Ver estado de WhatsApp"
      >
        {contenido}
      </Link>
    );
  }
  return (
    <span className={clases} title="Estado de WhatsApp">
      {contenido}
    </span>
  );
}
