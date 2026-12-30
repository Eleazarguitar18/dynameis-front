import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import { Link } from "react-router";
import {
  AlertTriangle,
  Check,
  Eye,
  Loader2,
  MessageCircle,
  RefreshCw,
  Send,
  Smartphone,
  Users,
} from "lucide-react";
import { Modal } from "../../../components/ui/Modal";
import { Spinner } from "../../../components/ui/Spinner";
import { useToast } from "../../../components/ui/Toast";
import { api, getApiErrorMessage } from "../../../api/http";
import { jovenesService } from "../../jovenes/services/jovenesService";
import type { ParticipanteOpcion } from "../../jovenes/interfaces/joven.interface";
import { comunicadosService } from "../services/comunicadosService";
import type {
  Comunicado,
  ComunicadoEnvio,
  DestinoEnvio,
  EnviarComunicadoPayload,
  GrupoWhatsapp,
} from "../interfaces/comunicado.interface";

interface EnviarComunicadoModalProps {
  open: boolean;
  comunicado: Comunicado | null;
  onClose: () => void;
  onSent: (envio: ComunicadoEnvio) => void;
}

interface EstadoWhatsapp {
  conectado: boolean;
  estado: string;
  telefono: string | null;
  nombre: string | null;
  mensaje?: string;
}

const DESTINOS: Array<{
  valor: DestinoEnvio;
  label: string;
  descripcion: string;
  icon: typeof Users;
}> = [
  {
    valor: "jovenes",
    label: "Jóvenes",
    descripcion: "Elige jóvenes del registro",
    icon: Users,
  },
  {
    valor: "grupo",
    label: "Grupo",
    descripcion: "Un grupo de WhatsApp",
    icon: MessageCircle,
  },
  {
    valor: "prueba",
    label: "Prueba",
    descripcion: "Un solo número",
    icon: Smartphone,
  },
];

export function EnviarComunicadoModal({
  open,
  comunicado,
  onClose,
  onSent,
}: EnviarComunicadoModalProps) {
  const toast = useToast();
  const [destino, setDestino] = useState<DestinoEnvio>("jovenes");
  const [whatsapp, setWhatsapp] = useState<EstadoWhatsapp | null>(null);
  const [cargandoWa, setCargandoWa] = useState(false);

  const [jovenes, setJovenes] = useState<ParticipanteOpcion[]>([]);
  const [cargandoJovenes, setCargandoJovenes] = useState(false);
  const [busquedaJoven, setBusquedaJoven] = useState("");
  const [seleccionados, setSeleccionados] = useState<Set<number>>(new Set());

  const [grupos, setGrupos] = useState<GrupoWhatsapp[]>([]);
  const [cargandoGrupos, setCargandoGrupos] = useState(false);
  const [gruposError, setGruposError] = useState<string | null>(null);
  const [grupoJid, setGrupoJid] = useState("");

  const [telefono, setTelefono] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewCargando, setPreviewCargando] = useState(false);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [previewRefresh, setPreviewRefresh] = useState(0);
  const comunicadoId = comunicado?.id ?? null;

  // Reinicio al abrir.
  useEffect(() => {
    if (!open || !comunicado) return;
    setDestino("jovenes");
    setError(null);
    setEnviando(false);
    setTelefono("");
    setGrupoJid("");
    setGrupos([]);
    setGruposError(null);
    setJovenes([]);
    setBusquedaJoven("");
    const iniciales = (comunicado.participantes ?? [])
      .filter((p) => p.seleccionado && p.id_joven)
      .map((p) => Number(p.id_joven));
    setSeleccionados(new Set(iniciales));
  }, [open, comunicado]);

  // Vista previa del afiche que se enviará.
  useEffect(() => {
    if (!open || !comunicadoId) {
      setPreviewUrl(null);
      setPreviewError(null);
      setPreviewCargando(false);
      return;
    }
    let activo = true;
    let objectUrl: string | null = null;
    setPreviewUrl(null);
    setPreviewError(null);
    setPreviewCargando(true);
    void comunicadosService
      .imagenBlob(comunicadoId)
      .then(({ blob }) => {
        if (!activo) return;
        objectUrl = URL.createObjectURL(blob);
        setPreviewUrl(objectUrl);
      })
      .catch((err) => {
        if (activo) {
          setPreviewError(
            getApiErrorMessage(
              err,
              "No se pudo cargar la vista previa del afiche.",
            ),
          );
        }
      })
      .finally(() => {
        if (activo) setPreviewCargando(false);
      });
    return () => {
      activo = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [open, comunicadoId, previewRefresh]);

  // Estado de WhatsApp al abrir.
  useEffect(() => {
    if (!open) return;
    let activo = true;
    setCargandoWa(true);
    void api
      .get<EstadoWhatsapp>("/whatsapp/estado")
      .then(({ data }) => {
        if (activo) setWhatsapp(data);
      })
      .catch(() => {
        if (activo) setWhatsapp(null);
      })
      .finally(() => {
        if (activo) setCargandoWa(false);
      });
    return () => {
      activo = false;
    };
  }, [open]);

  // Jóvenes disponibles para destino "jovenes".
  useEffect(() => {
    if (!open || destino !== "jovenes") return;
    let activo = true;
    setCargandoJovenes(true);
    void jovenesService
      .participantes()
      .then((data) => {
        if (activo) setJovenes(data);
      })
      .catch((err) => {
        if (activo) {
          setError(
            getApiErrorMessage(err, "No se pudo cargar la lista de jóvenes."),
          );
        }
      })
      .finally(() => {
        if (activo) setCargandoJovenes(false);
      });
    return () => {
      activo = false;
    };
  }, [open, destino]);

  // Grupos de WhatsApp para destino "grupo".
  useEffect(() => {
    if (!open || destino !== "grupo") return;
    let activo = true;
    setCargandoGrupos(true);
    setGruposError(null);
    void api
      .get<GrupoWhatsapp[]>("/whatsapp/grupos")
      .then(({ data }) => {
        if (activo) setGrupos(data);
      })
      .catch((err) => {
        if (activo) {
          setGrupos([]);
          setGruposError(
            getApiErrorMessage(
              err,
              "No se pudieron obtener los grupos de WhatsApp.",
            ),
          );
        }
      })
      .finally(() => {
        if (activo) setCargandoGrupos(false);
      });
    return () => {
      activo = false;
    };
  }, [open, destino]);

  const toggleJoven = (id: number) =>
    setSeleccionados((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const jovenesFiltrados = useMemo(() => {
    const q = busquedaJoven.trim().toLowerCase();
    if (!q) return jovenes;
    return jovenes.filter((j) =>
      `${j.alias ?? ""} ${j.nombre_completo} ${j.celular ?? ""}`
        .toLowerCase()
        .includes(q),
    );
  }, [jovenes, busquedaJoven]);

  const vinculadosSeleccionados = useMemo(
    () =>
      (comunicado?.participantes ?? []).filter(
        (p) => p.seleccionado && p.id_joven,
      ).length,
    [comunicado],
  );

  const sinCelular = useMemo(
    () =>
      jovenes.filter((j) => seleccionados.has(j.id) && !j.celular).length,
    [jovenes, seleccionados],
  );

  const noReciben = useMemo(
    () =>
      jovenes.filter((j) => seleccionados.has(j.id) && !j.recibe_comunicados)
        .length,
    [jovenes, seleccionados],
  );

  const whatsappListo = Boolean(whatsapp?.conectado);

  const puedeEnviar = useMemo(() => {
    if (!whatsappListo || enviando) return false;
    if (destino === "jovenes") return seleccionados.size > 0;
    if (destino === "grupo") return Boolean(grupoJid);
    return telefono.trim().length >= 7;
  }, [whatsappListo, enviando, destino, seleccionados, grupoJid, telefono]);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!comunicado) return;
    setError(null);
    const payload: EnviarComunicadoPayload = { destino };
    if (destino === "jovenes") {
      payload.joven_ids = Array.from(seleccionados);
    } else if (destino === "grupo") {
      const grupo = grupos.find((g) => g.id === grupoJid);
      payload.grupo_jid = grupoJid;
      payload.grupo_nombre = grupo?.nombre;
    } else {
      payload.telefono_prueba = telefono.trim();
    }
    setEnviando(true);
    try {
      const envio = await comunicadosService.enviar(comunicado.id, payload);
      toast.success(
        "Envío encolado. El progreso se actualiza en tiempo real.",
      );
      onSent(envio);
      onClose();
    } catch (err) {
      setError(
        getApiErrorMessage(err, "No se pudo iniciar el envío del comunicado."),
      );
    } finally {
      setEnviando(false);
    }
  };

  const cerrar = () => {
    if (enviando) return;
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={cerrar}
      title="Enviar comunicado por WhatsApp"
      description={
        comunicado
          ? `«${comunicado.titulo}» se enviará como imagen PNG acompañada del mensaje.`
          : undefined
      }
      size="xl"
      footer={
        <>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={cerrar}
            disabled={enviando}
          >
            Cancelar
          </button>
          <button
            type="submit"
            form="enviar-comunicado-form"
            className="btn btn-wa"
            disabled={!puedeEnviar}
          >
            {enviando ? (
              <Loader2 size={16} className="animate-spin-slow" />
            ) : (
              <Send size={16} />
            )}
            {enviando ? "Encolando envío..." : "Enviar por WhatsApp"}
          </button>
        </>
      }
    >
      <div className="grid gap-5 lg:grid-cols-[minmax(0,270px)_minmax(0,1fr)]">
        <aside className="space-y-3 lg:sticky lg:top-0 lg:self-start">
          <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-gold-light">
            <Eye size={14} /> Vista previa del afiche
          </p>
          <div className="overflow-hidden rounded-xl border border-line-strong bg-input">
            <div className="aspect-[3/4] w-full">
              {previewUrl ? (
                <img
                  src={previewUrl}
                  alt={`Vista previa de ${comunicado?.titulo ?? "el comunicado"}`}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full flex-col items-center justify-center gap-2 px-4 text-center">
                  {previewCargando ? (
                    <>
                      <Spinner size={22} className="text-gold" />
                      <p className="text-xs text-muted">
                        Generando vista previa...
                      </p>
                    </>
                  ) : (
                    <>
                      <Eye size={24} className="text-gold/50" />
                      <p className="text-xs text-muted">
                        {previewError ??
                          "No se pudo cargar la vista previa del afiche."}
                      </p>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => setPreviewRefresh((n) => n + 1)}
                      >
                        <RefreshCw size={12} /> Reintentar
                      </button>
                    </>
                  )}
                </div>
              )}
            </div>
          </div>
          {comunicado?.mensaje ? (
            <div>
              <p className="mb-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-cream/55">
                Mensaje que se enviará
              </p>
              <pre className="max-h-40 overflow-y-auto whitespace-pre-wrap break-words rounded-xl border border-line/70 bg-black/20 px-3 py-2.5 font-sans text-[0.7rem] leading-relaxed text-cream/80">
                {comunicado.mensaje}
              </pre>
            </div>
          ) : null}
        </aside>

        <form
          id="enviar-comunicado-form"
          onSubmit={submit}
          className="min-w-0 space-y-5"
        >
        {cargandoWa ? (
          <p className="flex items-center gap-2 text-sm text-muted">
            <Spinner size={14} /> Verificando conexión de WhatsApp...
          </p>
        ) : whatsapp && !whatsapp.conectado ? (
          <div className="flex flex-col gap-3 rounded-xl border border-amber-400/35 bg-amber-400/[0.08] p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-2.5">
              <AlertTriangle
                size={17}
                className="mt-0.5 shrink-0 text-amber-200"
              />
              <div>
                <p className="text-sm font-medium text-amber-100">
                  WhatsApp no está conectado
                </p>
                <p className="mt-0.5 text-xs leading-relaxed text-amber-100/75">
                  {whatsapp.mensaje ||
                    "Vincula un número desde la sección WhatsApp para poder enviar."}
                </p>
              </div>
            </div>
            <Link to="/whatsapp" className="btn btn-ghost btn-sm shrink-0">
              Ir a WhatsApp
            </Link>
          </div>
        ) : whatsapp?.conectado ? (
          <p className="flex items-center gap-2 rounded-xl border border-emerald-400/25 bg-emerald-400/[0.06] px-3.5 py-2.5 text-xs text-emerald-100/90">
            <span className="h-2 w-2 rounded-full bg-emerald-400" />
            Conectado
            {whatsapp.nombre ? ` como ${whatsapp.nombre}` : ""}
            {whatsapp.telefono ? ` · +${whatsapp.telefono}` : ""}
          </p>
        ) : null}

        <div>
          <p className="field-label">Destino del envío</p>
          <div
            className="grid gap-2 sm:grid-cols-3"
            role="radiogroup"
            aria-label="Destino del envío"
          >
            {DESTINOS.map((d) => {
              const Icon = d.icon;
              const activo = destino === d.valor;
              return (
                <button
                  key={d.valor}
                  type="button"
                  role="radio"
                  aria-checked={activo}
                  onClick={() => {
                    setDestino(d.valor);
                    setError(null);
                  }}
                  className={`flex items-start gap-2.5 rounded-xl border px-3 py-2.5 text-left transition ${
                    activo
                      ? "border-gold/60 bg-gold/10 text-gold-light"
                      : "border-line bg-black/15 text-cream/75 hover:border-line-strong"
                  }`}
                >
                  <Icon size={16} className="mt-0.5 shrink-0" />
                  <span>
                    <span className="block text-sm font-semibold">
                      {d.label}
                    </span>
                    <span className="mt-0.5 block text-[0.66rem] leading-snug text-muted">
                      {d.descripcion}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {destino === "jovenes" ? (
          <div>
            <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm text-cream/85">
                Jóvenes seleccionados:{" "}
                <strong className="text-gold-light">
                  {seleccionados.size}
                </strong>
              </p>
              {jovenes.length > 0 ? (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() =>
                      setSeleccionados((prev) => {
                        const next = new Set(prev);
                        jovenesFiltrados.forEach((j) => next.add(j.id));
                        return next;
                      })
                    }
                  >
                    {busquedaJoven.trim() ? "Seleccionar visibles" : "Todos"}
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => setSeleccionados(new Set())}
                  >
                    Ninguno
                  </button>
                </div>
              ) : null}
            </div>
            <p className="mb-2 text-xs leading-relaxed text-muted">
              {vinculadosSeleccionados > 0
                ? "Se preseleccionaron los participantes del comunicado; puedes ajustar la lista."
                : "Elige uno o más jóvenes del registro como destinatarios. El comunicado no necesita tener participantes en el afiche."}
            </p>
            {cargandoJovenes ? (
              <p className="flex items-center gap-2 rounded-xl border border-line px-3 py-4 text-sm text-muted">
                <Spinner size={14} /> Cargando jóvenes...
              </p>
            ) : jovenes.length === 0 ? (
              <p className="rounded-xl border border-dashed border-line px-3 py-4 text-sm text-muted">
                No hay jóvenes registrados para seleccionar.
              </p>
            ) : (
              <>
                <div className="relative mb-2">
                  <Users
                    size={14}
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-cream/35"
                  />
                  <label className="sr-only" htmlFor="env-buscar-joven">
                    Buscar joven por nombre, alias o celular
                  </label>
                  <input
                    id="env-buscar-joven"
                    type="search"
                    className="field-input pl-9 text-sm"
                    placeholder="Buscar por nombre, alias o celular..."
                    value={busquedaJoven}
                    onChange={(e) => setBusquedaJoven(e.target.value)}
                    autoComplete="off"
                  />
                </div>
                <div className="max-h-64 overflow-y-auto rounded-xl border border-line bg-black/15 p-1.5">
                  {jovenesFiltrados.length === 0 ? (
                    <p className="px-3 py-4 text-center text-sm text-muted">
                      Ningún joven coincide con la búsqueda.
                    </p>
                  ) : (
                    <ul className="space-y-0.5">
                      {jovenesFiltrados.map((j) => {
                        const marcado = seleccionados.has(j.id);
                        return (
                          <li key={j.id}>
                            <label
                              className={`flex cursor-pointer items-center gap-3 rounded-lg px-2.5 py-2 transition ${
                                marcado
                                  ? "bg-gold/[0.08]"
                                  : "hover:bg-white/[0.03]"
                              }`}
                            >
                              <input
                                type="checkbox"
                                checked={marcado}
                                onChange={() => toggleJoven(j.id)}
                                className="h-4 w-4 accent-gold"
                              />
                              <span className="min-w-0 flex-1">
                                <span className="block truncate text-sm text-cream">
                                  {j.alias?.trim() || j.nombre_completo}
                                </span>
                                <span className="block truncate text-xs text-muted">
                                  {j.nombre_completo}
                                  {j.celular
                                    ? ` · ${j.celular}`
                                    : " · Sin celular"}
                                </span>
                              </span>
                              {j.recibe_comunicados === false ? (
                                <span className="badge badge-muted shrink-0">
                                  No recibe
                                </span>
                              ) : null}
                              {!j.celular ? (
                                <span className="badge badge-amber shrink-0">
                                  Sin celular
                                </span>
                              ) : null}
                            </label>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              </>
            )}
            {seleccionados.size === 0 ? (
              <p className="mt-2 text-xs text-amber-100/75">
                Selecciona al menos un joven para enviar.
              </p>
            ) : noReciben > 0 ? (
              <p className="mt-2 text-xs text-amber-100/75">
                {noReciben}{" "}
                {noReciben === 1
                  ? "joven seleccionado no está marcado para recibir comunicados"
                  : "jóvenes seleccionados no están marcados para recibir comunicados"}
                ; se marcarán como fallidos.
              </p>
            ) : sinCelular > 0 ? (
              <p className="mt-2 text-xs text-amber-100/75">
                {sinCelular}{" "}
                {sinCelular === 1
                  ? "joven seleccionado no tiene celular"
                  : "jóvenes seleccionados no tienen celular"}
                ; se marcarán como fallidos.
              </p>
            ) : null}
          </div>
        ) : null}

        {destino === "grupo" ? (
          <div>
            <label className="field-label" htmlFor="env-grupo">
              Grupo de WhatsApp
            </label>
            {cargandoGrupos ? (
              <p className="flex items-center gap-2 rounded-xl border border-line px-3 py-3 text-sm text-muted">
                <Spinner size={14} /> Cargando grupos...
              </p>
            ) : gruposError ? (
              <p
                role="alert"
                className="rounded-lg border border-red-400/35 bg-red-400/10 px-3 py-2.5 text-sm text-red-200"
              >
                {gruposError}
              </p>
            ) : grupos.length === 0 ? (
              <p className="rounded-xl border border-dashed border-line px-3 py-4 text-sm text-muted">
                El número conectado no participa en grupos de WhatsApp.
              </p>
            ) : (
              <select
                id="env-grupo"
                className="field-select"
                value={grupoJid}
                onChange={(e) => setGrupoJid(e.target.value)}
              >
                <option value="">Selecciona un grupo...</option>
                {grupos.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.nombre} ({g.participantes} participantes)
                  </option>
                ))}
              </select>
            )}
          </div>
        ) : null}

        {destino === "prueba" ? (
          <div>
            <label className="field-label" htmlFor="env-telefono">
              Número de prueba
            </label>
            <input
              id="env-telefono"
              type="tel"
              inputMode="tel"
              className="field-input"
              value={telefono}
              onChange={(e) => setTelefono(e.target.value)}
              placeholder="Ej. 75879070"
              autoComplete="off"
            />
            <p className="mt-1.5 text-xs text-muted">
              Se enviará el afiche y el mensaje solo a este número. Si lo dejas
              vacío y existe un número de prueba configurado, se usará ese.
            </p>
          </div>
        ) : null}

        <div className="rounded-xl border border-line/70 bg-black/15 px-3.5 py-3 text-xs leading-relaxed text-muted">
          <p>
            Los envíos se procesan en cola, uno por uno, con pausas humanas,
            simulación de escritura y un límite diario para cuidar la cuenta de
            WhatsApp. Recibirás el progreso en tiempo real y podrás reintentar
            los destinos fallidos desde el detalle del envío.
          </p>
          <p className="mt-1.5">
            Recomendación anti-bloqueo: guarda el número del bot en la agenda de
            WhatsApp de los administradores y anima a los destinatarios a hacer
            lo mismo.
          </p>
        </div>

        {error ? (
          <p
            role="alert"
            className="rounded-lg border border-red-400/35 bg-red-400/10 px-3 py-2.5 text-sm text-red-200"
          >
            {error}
          </p>
        ) : null}

        {whatsappListo && destino === "jovenes" && seleccionados.size > 0 ? (
          <p className="flex items-center gap-1.5 text-xs text-emerald-200/80">
            <Check size={13} /> Listo para enviar a {seleccionados.size}{" "}
            {seleccionados.size === 1 ? "destinatario" : "destinatarios"}.
          </p>
        ) : null}
        </form>
      </div>
    </Modal>
  );
}
