import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import type { ReactNode } from "react";
import { io } from "socket.io-client";
import type { Socket } from "socket.io-client";
import { SOCKET_URL } from "../api/http";
import { useAuth } from "./AuthContext";

export interface DataChangedPayload {
  entity: string;
  action: string;
  id?: number;
  timestamp: string;
}

export interface ProgresoEnvioPayload {
  envio_id: number;
  comunicado_id: number;
  estado: string;
  total: number;
  enviados: number;
  fallidos: number;
  pendientes: number;
  actual: {
    id: number;
    nombre: string;
    estado: string;
    error: string | null;
  } | null;
  timestamp: string;
}

export interface WhatsappEstadoPayload {
  estado: string;
  conectado: boolean;
  ultimoError: string | null;
  telefono: string | null;
  timestamp: string;
}

interface SocketContextValue {
  socket: Socket | null;
  connected: boolean;
  lastDataChange: DataChangedPayload | null;
  lastProgress: ProgresoEnvioPayload | null;
  whatsappEstado: WhatsappEstadoPayload | null;
}

const SocketContext = createContext<SocketContextValue>({
  socket: null,
  connected: false,
  lastDataChange: null,
  lastProgress: null,
  whatsappEstado: null,
});

export function SocketProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [socket, setSocket] = useState<Socket | null>(null);
  const [connected, setConnected] = useState(false);
  const [lastDataChange, setLastDataChange] =
    useState<DataChangedPayload | null>(null);
  const [lastProgress, setLastProgress] =
    useState<ProgresoEnvioPayload | null>(null);
  const [whatsappEstado, setWhatsappEstado] =
    useState<WhatsappEstadoPayload | null>(null);

  const userId = user?.id ?? null;

  useEffect(() => {
    if (!userId) {
      setSocket(null);
      setConnected(false);
      return;
    }
    const nuevo = io(SOCKET_URL, {
      transports: ["websocket", "polling"],
      reconnection: true,
      reconnectionDelay: 1500,
    });
    setSocket(nuevo);

    const onConnect = () => setConnected(true);
    const onDisconnect = () => setConnected(false);
    const onData = (payload: DataChangedPayload) => setLastDataChange(payload);
    const onProgress = (payload: ProgresoEnvioPayload) =>
      setLastProgress(payload);
    const onWhatsapp = (payload: WhatsappEstadoPayload) =>
      setWhatsappEstado(payload);

    nuevo.on("connect", onConnect);
    nuevo.on("disconnect", onDisconnect);
    nuevo.on("dataChanged", onData);
    nuevo.on("comunicado:progreso", onProgress);
    nuevo.on("whatsapp:estado", onWhatsapp);

    return () => {
      nuevo.off("connect", onConnect);
      nuevo.off("disconnect", onDisconnect);
      nuevo.off("dataChanged", onData);
      nuevo.off("comunicado:progreso", onProgress);
      nuevo.off("whatsapp:estado", onWhatsapp);
      nuevo.disconnect();
      setSocket(null);
      setConnected(false);
      setWhatsappEstado(null);
    };
  }, [userId]);

  const value = useMemo<SocketContextValue>(
    () => ({
      socket,
      connected,
      lastDataChange,
      lastProgress,
      whatsappEstado,
    }),
    [socket, connected, lastDataChange, lastProgress, whatsappEstado],
  );

  return (
    <SocketContext.Provider value={value}>{children}</SocketContext.Provider>
  );
}

export function useSocket(): SocketContextValue {
  return useContext(SocketContext);
}
