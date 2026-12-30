import { useCallback, useEffect, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  KeyRound,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  UserCheck,
  UserX,
  Users,
  X,
} from "lucide-react";
import { PageHeader } from "../../../components/common/PageHeader";
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from "../../../components/common/StateViews";
import { ConfirmDialog } from "../../../components/ui/ConfirmDialog";
import { useToast } from "../../../components/ui/Toast";
import { getApiErrorMessage } from "../../../api/http";
import { useAuth } from "../../../context/AuthContext";
import { formatFecha, iniciales } from "../../../utils/format";
import { usuariosService } from "../services/usuariosService";
import type {
  CorreoResultado,
  CrearUsuarioResponse,
  Rol,
  UsuarioAdmin,
  UsuariosPagina,
} from "../interfaces/usuario.interface";
import { UsuarioFormModal } from "../components/UsuarioFormModal";
import { CredencialesModal } from "../components/CredencialesModal";

function claseRol(nombre: string): string {
  if (nombre === "Administrador") return "badge-gold";
  if (nombre === "Operador") return "badge-blue";
  if (nombre === "Participante") return "badge-green";
  return "badge-muted";
}

interface CredencialesState {
  title: string;
  description?: string;
  passwordTemporal: string | null;
  correo: CorreoResultado | null;
}

export default function UsuariosPage() {
  const { user } = useAuth();
  const toast = useToast();

  const [pagina, setPagina] = useState<UsuariosPagina | null>(null);
  const [roles, setRoles] = useState<Rol[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refrescando, setRefrescando] = useState(false);
  const [page, setPage] = useState(1);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");

  const [formOpen, setFormOpen] = useState(false);
  const [editando, setEditando] = useState<UsuarioAdmin | null>(null);
  const [porEliminar, setPorEliminar] = useState<UsuarioAdmin | null>(null);
  const [porRestablecer, setPorRestablecer] = useState<UsuarioAdmin | null>(
    null,
  );
  const [porRestaurar, setPorRestaurar] = useState<UsuarioAdmin | null>(null);
  const [procesando, setProcesando] = useState(false);
  const [credenciales, setCredenciales] = useState<CredencialesState | null>(
    null,
  );

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 320);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const cargar = useCallback(
    async (silencioso = false) => {
      if (silencioso) setRefrescando(true);
      else setCargando(true);
      setError(null);
      try {
        const data = await usuariosService.listar({
          search: search || undefined,
          page,
          limit: 20,
        });
        setPagina(data);
      } catch (err) {
        setError(
          getApiErrorMessage(err, "No se pudo cargar el listado de usuarios."),
        );
      } finally {
        setCargando(false);
        setRefrescando(false);
      }
    },
    [search, page],
  );

  useEffect(() => {
    void cargar();
  }, [cargar]);

  useEffect(() => {
    let activo = true;
    void usuariosService
      .roles()
      .then((data) => {
        if (activo) setRoles(data);
      })
      .catch(() => {
        // Los roles se reintentan al abrir el formulario.
      });
    return () => {
      activo = false;
    };
  }, []);

  const abrirNuevo = async () => {
    setEditando(null);
    if (roles.length === 0) {
      try {
        setRoles(await usuariosService.roles());
      } catch {
        // El formulario mostrará el aviso de roles no disponibles.
      }
    }
    setFormOpen(true);
  };

  const onSaved = (resultado?: CrearUsuarioResponse) => {
    void cargar(true);
    if (resultado) {
      setCredenciales({
        title: "Usuario creado",
        description: `Cuenta creada para ${resultado.usuario.email}.`,
        passwordTemporal: resultado.password_temporal ?? null,
        correo: resultado.correo ?? null,
      });
    }
  };

  const confirmarEliminar = async () => {
    if (!porEliminar) return;
    setProcesando(true);
    try {
      await usuariosService.eliminar(porEliminar.id);
      toast.success("Usuario desactivado correctamente.");
      setPorEliminar(null);
      void cargar(true);
    } catch (err) {
      toast.error(
        getApiErrorMessage(err, "No se pudo desactivar el usuario."),
      );
    } finally {
      setProcesando(false);
    }
  };

  const confirmarRestaurar = async () => {
    if (!porRestaurar) return;
    setProcesando(true);
    try {
      await usuariosService.restaurar(porRestaurar.id);
      toast.success("Usuario reactivado correctamente.");
      setPorRestaurar(null);
      void cargar(true);
    } catch (err) {
      toast.error(
        getApiErrorMessage(err, "No se pudo reactivar el usuario."),
      );
    } finally {
      setProcesando(false);
    }
  };

  const confirmarRestablecer = async () => {
    if (!porRestablecer) return;
    const target = porRestablecer;
    setProcesando(true);
    try {
      const res = await usuariosService.restablecerPassword(target.id);
      setPorRestablecer(null);
      setCredenciales({
        title: "Contraseña restablecida",
        description: `Se generó una nueva contraseña temporal para ${target.email}.`,
        passwordTemporal: res.password_temporal ?? null,
        correo: res.correo ?? null,
      });
    } catch (err) {
      toast.error(
        getApiErrorMessage(err, "No se pudo restablecer la contraseña."),
      );
    } finally {
      setProcesando(false);
    }
  };

  const items = pagina?.data ?? [];
  const total = pagina?.total ?? 0;
  const totalPages = pagina?.totalPages ?? 1;

  return (
    <div className="animate-rise">
      <PageHeader
        eyebrow="Administración"
        title="Usuarios"
        subtitle="Gestiona las cuentas que acceden a Dynameis y asigna el rol adecuado según sus responsabilidades."
        actions={
          <>
            {refrescando ? (
              <span className="inline-flex items-center gap-1.5 text-xs text-muted">
                <RefreshCw size={13} className="animate-spin-slow" />{" "}
                Actualizando
              </span>
            ) : null}
            <button type="button" className="btn btn-gold" onClick={() => void abrirNuevo()}>
              <Plus size={15} /> Nuevo usuario
            </button>
          </>
        }
      />

      <div className="mb-5 grid gap-3 sm:grid-cols-3">
        <div className="panel flex items-start gap-3 p-4 sm:col-span-2">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-gold/30 bg-gold/10 text-gold">
            <ShieldCheck size={17} />
          </div>
          <p className="text-sm leading-relaxed text-muted">
            <strong className="font-medium text-cream/90">Administrador:</strong>{" "}
            acceso total, usuarios y WhatsApp.{" "}
            <strong className="font-medium text-cream/90">Operador:</strong>{" "}
            crea y edita jóvenes, comunicados y campamentos.{" "}
            <strong className="font-medium text-cream/90">Usuario:</strong> solo
            lectura.{" "}
            <strong className="font-medium text-cream/90">Participante:</strong>{" "}
            ve en tiempo real los puntajes y actividades de su campamento.
          </p>
        </div>
        <div className="relative">
          <Search
            size={15}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-cream/35"
          />
          <label className="sr-only" htmlFor="usr-search">
            Buscar usuarios
          </label>
          <input
            id="usr-search"
            type="search"
            className="field-input h-full pl-9 pr-9"
            placeholder="Buscar por nombre, correo o celular..."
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
      </div>

      {cargando && !pagina ? (
        <LoadingState label="Cargando usuarios..." />
      ) : error ? (
        <ErrorState message={error} onRetry={() => void cargar()} />
      ) : items.length === 0 ? (
        <div className="panel">
          <EmptyState
            icon={<Users size={21} />}
            title={
              search ? "Sin resultados para esta búsqueda" : "No hay usuarios"
            }
            description={
              search
                ? "Prueba con otro nombre, correo o celular."
                : "Crea la primera cuenta para que tu equipo pueda acceder a Dynameis."
            }
            action={
              search ? (
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => setSearchInput("")}
                >
                  Limpiar búsqueda
                </button>
              ) : (
                <button
                  type="button"
                  className="btn btn-gold btn-sm"
                  onClick={() => void abrirNuevo()}
                >
                  <Plus size={14} /> Nuevo usuario
                </button>
              )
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
                    <th>Usuario</th>
                    <th>Rol</th>
                    <th>Celular</th>
                    <th>Estado</th>
                    <th>Registro</th>
                    <th className="text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((u) => {
                    const esYo = u.id === user?.id;
                    return (
                      <tr key={u.id} className={u.estado ? "" : "opacity-65"}>
                        <td>
                          <div className="flex items-center gap-3">
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-gold/30 bg-gold/10 font-display text-[0.72rem] font-semibold text-gold-light">
                              {iniciales(u.name)}
                            </div>
                            <div className="min-w-0">
                              <p className="truncate font-medium text-cream">
                                {u.name}
                                {esYo ? (
                                  <span className="badge badge-muted ml-2 align-middle">
                                    Tú
                                  </span>
                                ) : null}
                              </p>
                              <p className="truncate text-xs text-muted">
                                {u.email}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td>
                          <span className={`badge ${claseRol(u.role.nombre)}`}>
                            {u.role.nombre}
                          </span>
                        </td>
                        <td className="whitespace-nowrap text-cream/75">
                          {u.persona?.celular ?? "—"}
                        </td>
                        <td>
                          <span
                            className={`badge ${
                              u.estado ? "badge-green" : "badge-red"
                            }`}
                          >
                            {u.estado ? "Activo" : "Inactivo"}
                          </span>
                        </td>
                        <td className="whitespace-nowrap text-xs text-cream/55">
                          {formatFecha(u.created_at)}
                        </td>
                        <td>
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              className="btn btn-ghost btn-icon btn-sm"
                              onClick={() => {
                                setEditando(u);
                                setFormOpen(true);
                              }}
                              aria-label={`Editar a ${u.name}`}
                              title="Editar"
                            >
                              <Pencil size={15} />
                            </button>
                            <button
                              type="button"
                              className="btn btn-ghost btn-icon btn-sm"
                              onClick={() => setPorRestablecer(u)}
                              aria-label={`Restablecer contraseña de ${u.name}`}
                              title="Restablecer contraseña"
                              disabled={!u.estado}
                            >
                              <KeyRound size={15} />
                            </button>
                            {u.estado ? (
                              <button
                                type="button"
                                className="btn btn-ghost btn-icon btn-sm text-red-300 hover:text-red-200"
                                onClick={() => setPorEliminar(u)}
                                aria-label={`Desactivar a ${u.name}`}
                                title="Desactivar"
                                disabled={esYo}
                              >
                                <UserX size={15} />
                              </button>
                            ) : (
                              <button
                                type="button"
                                className="btn btn-ghost btn-icon btn-sm text-emerald-300 hover:text-emerald-200"
                                onClick={() => setPorRestaurar(u)}
                                aria-label={`Reactivar a ${u.name}`}
                                title="Reactivar"
                              >
                                <UserCheck size={15} />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <div className="mt-4 flex flex-col items-center justify-between gap-3 sm:flex-row">
            <p className="text-xs text-muted">
              Página {pagina?.page ?? page} de {totalPages} · {total}{" "}
              {total === 1 ? "usuario" : "usuarios"}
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

      <UsuarioFormModal
        open={formOpen}
        usuario={editando}
        roles={roles}
        onClose={() => setFormOpen(false)}
        onSaved={onSaved}
      />

      <CredencialesModal
        open={Boolean(credenciales)}
        title={credenciales?.title ?? ""}
        description={credenciales?.description}
        passwordTemporal={credenciales?.passwordTemporal ?? null}
        correo={credenciales?.correo ?? null}
        onClose={() => setCredenciales(null)}
      />

      <ConfirmDialog
        open={Boolean(porEliminar)}
        title="Desactivar usuario"
        message={`¿Seguro que deseas desactivar a ${
          porEliminar?.name ?? "este usuario"
        }? No podrá iniciar sesión hasta que lo reactives.`}
        confirmLabel="Desactivar"
        loading={procesando}
        onConfirm={() => void confirmarEliminar()}
        onClose={() => {
          if (!procesando) setPorEliminar(null);
        }}
      />

      <ConfirmDialog
        open={Boolean(porRestaurar)}
        title="Reactivar usuario"
        message={`¿Reactivar la cuenta de ${
          porRestaurar?.name ?? "este usuario"
        }? Podrá iniciar sesión nuevamente con su contraseña actual.`}
        confirmLabel="Reactivar"
        tone="gold"
        loading={procesando}
        onConfirm={() => void confirmarRestaurar()}
        onClose={() => {
          if (!procesando) setPorRestaurar(null);
        }}
      />

      <ConfirmDialog
        open={Boolean(porRestablecer)}
        title="Restablecer contraseña"
        message={`Se generará una contraseña temporal nueva para ${
          porRestablecer?.email ?? "este usuario"
        } y se enviará por correo si está configurado. La contraseña anterior dejará de funcionar.`}
        confirmLabel="Restablecer contraseña"
        tone="gold"
        loading={procesando}
        onConfirm={() => void confirmarRestablecer()}
        onClose={() => {
          if (!procesando) setPorRestablecer(null);
        }}
      />
    </div>
  );
}
