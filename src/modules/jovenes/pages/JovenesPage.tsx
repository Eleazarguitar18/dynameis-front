import { useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router";
import {
  ChevronLeft,
  ChevronRight,
  ClipboardPaste,
  Eye,
  Pencil,
  Phone,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { useAuth } from "../../../context/AuthContext";
import { useSocket } from "../../../context/SocketContext";
import { PageHeader } from "../../../components/common/PageHeader";
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from "../../../components/common/StateViews";
import { ConfirmDialog } from "../../../components/ui/ConfirmDialog";
import { useToast } from "../../../components/ui/Toast";
import { getApiErrorMessage } from "../../../api/http";
import { jovenesService } from "../services/jovenesService";
import type { Joven, JovenesPagina } from "../interfaces/joven.interface";
import { JovenFormModal } from "../components/JovenFormModal";
import { JovenDetailModal } from "../components/JovenDetailModal";
import { ImportarJovenesModal } from "../components/ImportarJovenesModal";
import { iniciales } from "../../../utils/format";

export default function JovenesPage() {
  const { canWrite } = useAuth();
  const { lastDataChange } = useSocket();
  const toast = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const [pagina, setPagina] = useState<JovenesPagina | null>(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [filtroRecibe, setFiltroRecibe] = useState<"" | "true" | "false">("");
  const [recargando, setRecargando] = useState(false);

  const [formOpen, setFormOpen] = useState(false);
  const [jovenEditar, setJovenEditar] = useState<Joven | null>(null);
  const [detalle, setDetalle] = useState<Joven | null>(null);
  const [importarOpen, setImportarOpen] = useState(false);
  const [porEliminar, setPorEliminar] = useState<Joven | null>(null);
  const [eliminando, setEliminando] = useState(false);

  const primeraCarga = useRef(true);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 320);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    if (searchParams.get("nuevo") === "1" && canWrite) {
      setJovenEditar(null);
      setFormOpen(true);
      const next = new URLSearchParams(searchParams);
      next.delete("nuevo");
      setSearchParams(next, { replace: true });
    }
  }, [searchParams, setSearchParams, canWrite]);

  const cargar = useCallback(
    async (silencioso = false) => {
      if (silencioso) setRecargando(true);
      else setCargando(true);
      setError(null);
      try {
        const data = await jovenesService.listar({
          search: search || undefined,
          page,
          limit: 12,
          recibe_comunicados:
            filtroRecibe === "" ? undefined : filtroRecibe === "true",
        });
        setPagina(data);
      } catch (err) {
        setError(
          getApiErrorMessage(err, "No se pudo cargar el listado de jóvenes."),
        );
      } finally {
        setCargando(false);
        setRecargando(false);
        primeraCarga.current = false;
      }
    },
    [search, page, filtroRecibe],
  );

  useEffect(() => {
    void cargar();
  }, [cargar]);

  useEffect(() => {
    if (!lastDataChange || primeraCarga.current) return;
    if (lastDataChange.entity === "joven") void cargar(true);
  }, [lastDataChange, cargar]);

  const abrirNuevo = () => {
    setJovenEditar(null);
    setFormOpen(true);
  };

  const abrirEditar = (j: Joven) => {
    setJovenEditar(j);
    setFormOpen(true);
  };

  const confirmarEliminar = async () => {
    if (!porEliminar) return;
    setEliminando(true);
    try {
      await jovenesService.eliminar(porEliminar.id);
      toast.success("Joven eliminado del listado activo.");
      setPorEliminar(null);
      void cargar(true);
    } catch (err) {
      toast.error(getApiErrorMessage(err, "No se pudo eliminar al joven."));
    } finally {
      setEliminando(false);
    }
  };

  const total = pagina?.total ?? 0;
  const totalPages = pagina?.totalPages ?? 1;
  const items = pagina?.data ?? [];

  return (
    <div className="animate-rise">
      <PageHeader
        eyebrow="Comunidad"
        title="Jóvenes"
        subtitle="Registro de los jóvenes de la Sociedad San Pablo: datos personales, contacto y seguimiento espiritual."
        actions={
          <>
            {recargando ? (
              <span className="inline-flex items-center gap-1.5 text-xs text-muted">
                <RefreshCw size={13} className="animate-spin-slow" /> Actualizando
              </span>
            ) : null}
            {canWrite ? (
              <>
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => setImportarOpen(true)}
                >
                  <ClipboardPaste size={15} /> Importar texto
                </button>
                <button
                  type="button"
                  className="btn btn-gold"
                  onClick={abrirNuevo}
                >
                  <Plus size={15} /> Registrar joven
                </button>
              </>
            ) : null}
          </>
        }
      />

      <section className="panel mb-5 flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1 sm:max-w-md">
            <Search
              size={16}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-cream/35"
            />
            <label className="sr-only" htmlFor="jovenes-search">
              Buscar jóvenes
            </label>
            <input
              id="jovenes-search"
              type="search"
              className="field-input pl-9 pr-9"
              placeholder="Buscar por nombre, alias, CI o celular..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
            />
            {searchInput ? (
              <button
                type="button"
                onClick={() => setSearchInput("")}
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1 text-cream/40 hover:bg-white/5 hover:text-cream"
                aria-label="Limpiar búsqueda"
              >
                <X size={14} />
              </button>
            ) : null}
          </div>
          <div className="flex items-center gap-2">
            <label className="field-label mb-0 shrink-0" htmlFor="jovenes-filtro">
              Comunicados
            </label>
            <select
              id="jovenes-filtro"
              className="field-select w-auto"
              value={filtroRecibe}
              onChange={(e) => {
                setFiltroRecibe(e.target.value as "" | "true" | "false");
                setPage(1);
              }}
            >
              <option value="">Todos</option>
              <option value="true">Sí reciben</option>
              <option value="false">No reciben</option>
            </select>
          </div>
        </div>
        <p className="shrink-0 text-xs text-muted">
          {total} {total === 1 ? "joven activo" : "jóvenes activos"}
        </p>
      </section>

      {cargando && !pagina ? (
        <LoadingState label="Cargando jóvenes..." />
      ) : error ? (
        <ErrorState message={error} onRetry={() => void cargar()} />
      ) : items.length === 0 ? (
        <div className="panel">
          <EmptyState
            icon={<Users size={21} />}
            title={
              search || filtroRecibe
                ? "Sin resultados para esta búsqueda"
                : "Aún no hay jóvenes registrados"
            }
            description={
              search || filtroRecibe
                ? "Prueba con otro nombre, CI o celular, o limpia los filtros."
                : "Registra al primer joven o pega el texto del formulario para importar varios a la vez."
            }
            action={
              search || filtroRecibe ? (
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => {
                    setSearchInput("");
                    setFiltroRecibe("");
                  }}
                >
                  Limpiar filtros
                </button>
              ) : canWrite ? (
                <div className="flex flex-wrap justify-center gap-2">
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => setImportarOpen(true)}
                  >
                    <ClipboardPaste size={14} /> Importar texto
                  </button>
                  <button
                    type="button"
                    className="btn btn-gold btn-sm"
                    onClick={abrirNuevo}
                  >
                    <UserPlus size={14} /> Registrar joven
                  </button>
                </div>
              ) : undefined
            }
          />
        </div>
      ) : (
        <>
          <div className="panel overflow-hidden">
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Joven</th>
                    <th>Edad</th>
                    <th>Celular</th>
                    <th>CI</th>
                    <th>Comunicados</th>
                    <th className="text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((j) => (
                    <tr key={j.id}>
                      <td>
                        <div className="flex items-center gap-3">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-gold/30 bg-gold/10 font-display text-[0.72rem] font-semibold text-gold-light">
                            {iniciales(j.nombre_completo)}
                          </div>
                          <div className="min-w-0">
                            <p className="truncate font-medium text-cream">
                              {j.nombre_completo}
                            </p>
                            {j.alias ? (
                              <p className="truncate text-xs text-muted">
                                «{j.alias}»
                              </p>
                            ) : null}
                          </div>
                        </div>
                      </td>
                      <td className="whitespace-nowrap text-cream/80">
                        {j.edad !== null ? `${j.edad} años` : "—"}
                      </td>
                      <td className="whitespace-nowrap">
                        {j.persona.celular ? (
                          <span className="inline-flex items-center gap-1.5 text-cream/80">
                            <Phone size={13} className="text-gold/60" />
                            {j.persona.celular}
                          </span>
                        ) : (
                          <span className="badge badge-muted">Sin celular</span>
                        )}
                      </td>
                      <td className="whitespace-nowrap text-cream/70">
                        {j.persona.ci ?? "—"}
                      </td>
                      <td>
                        <span
                          className={`badge ${
                            j.recibe_comunicados ? "badge-green" : "badge-muted"
                          }`}
                        >
                          {j.recibe_comunicados ? "Sí" : "No"}
                        </span>
                      </td>
                      <td>
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            className="btn btn-ghost btn-icon btn-sm"
                            onClick={() => setDetalle(j)}
                            aria-label={`Ver ficha de ${j.nombre_completo}`}
                            title="Ver ficha"
                          >
                            <Eye size={15} />
                          </button>
                          {canWrite ? (
                            <>
                              <button
                                type="button"
                                className="btn btn-ghost btn-icon btn-sm"
                                onClick={() => abrirEditar(j)}
                                aria-label={`Editar a ${j.nombre_completo}`}
                                title="Editar"
                              >
                                <Pencil size={15} />
                              </button>
                              <button
                                type="button"
                                className="btn btn-ghost btn-icon btn-sm text-red-300 hover:text-red-200"
                                onClick={() => setPorEliminar(j)}
                                aria-label={`Eliminar a ${j.nombre_completo}`}
                                title="Eliminar"
                              >
                                <Trash2 size={15} />
                              </button>
                            </>
                          ) : null}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="mt-4 flex flex-col items-center justify-between gap-3 sm:flex-row">
            <p className="text-xs text-muted">
              Página {pagina?.page ?? page} de {totalPages} · {total} registros
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page <= 1}
              >
                <ChevronLeft size={14} /> Anterior
              </button>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page >= totalPages}
              >
                Siguiente <ChevronRight size={14} />
              </button>
            </div>
          </div>
        </>
      )}

      <JovenFormModal
        open={formOpen}
        joven={jovenEditar}
        onClose={() => setFormOpen(false)}
        onSaved={() => void cargar(true)}
      />

      <JovenDetailModal
        open={Boolean(detalle)}
        joven={detalle}
        canWrite={canWrite}
        onClose={() => setDetalle(null)}
        onEdit={abrirEditar}
      />

      <ImportarJovenesModal
        open={importarOpen}
        onClose={() => setImportarOpen(false)}
        onImported={() => void cargar(true)}
      />

      <ConfirmDialog
        open={Boolean(porEliminar)}
        title="Eliminar joven"
        message={`¿Seguro que deseas eliminar a ${
          porEliminar?.nombre_completo ?? "este joven"
        }? Dejará de aparecer en el listado y no recibirá comunicados.`}
        confirmLabel="Eliminar"
        loading={eliminando}
        onConfirm={() => void confirmarEliminar()}
        onClose={() => {
          if (!eliminando) setPorEliminar(null);
        }}
      />
    </div>
  );
}
