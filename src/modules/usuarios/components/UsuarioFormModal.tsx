import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { Loader2, Save, ShieldCheck, UserPlus } from "lucide-react";
import { Modal } from "../../../components/ui/Modal";
import { useToast } from "../../../components/ui/Toast";
import { getApiErrorMessage } from "../../../api/http";
import { usuariosService } from "../services/usuariosService";
import { campamentosService } from "../../campamentos/services/campamentosService";
import type { JovenDisponible } from "../../campamentos/interfaces/campamento.interface";
import type {
  ActualizarUsuarioPayload,
  CrearUsuarioPayload,
  CrearUsuarioResponse,
  Rol,
  UsuarioAdmin,
} from "../interfaces/usuario.interface";

interface UsuarioFormModalProps {
  open: boolean;
  usuario: UsuarioAdmin | null;
  roles: Rol[];
  onClose: () => void;
  onSaved: (resultado?: CrearUsuarioResponse) => void;
}

function descripcionRol(nombre: string): string {
  if (nombre === "Administrador") {
    return "Acceso total: usuarios, WhatsApp, configuración y escritura.";
  }
  if (nombre === "Operador") {
    return "Crea y edita jóvenes, comunicados y campamentos; no gestiona usuarios ni WhatsApp.";
  }
  if (nombre === "Participante") {
    return "Joven del campamento: ve en tiempo real los puntajes de los grupos y el valor de cada actividad.";
  }
  return "Solo lectura del panel, jóvenes, comunicados y campamentos.";
}

export function UsuarioFormModal({
  open,
  usuario,
  roles,
  onClose,
  onSaved,
}: UsuarioFormModalProps) {
  const toast = useToast();
  const [nombres, setNombres] = useState("");
  const [pApellido, setPApellido] = useState("");
  const [sApellido, setSApellido] = useState("");
  const [email, setEmail] = useState("");
  const [celular, setCelular] = useState("");
  const [idRol, setIdRol] = useState<number>(0);
  const [password, setPassword] = useState("");
  const [estado, setEstado] = useState(true);
  const [idPersonaVinculada, setIdPersonaVinculada] = useState<number>(0);
  const [jovenesDisponibles, setJovenesDisponibles] = useState<
    JovenDisponible[]
  >([]);
  const [cargandoJovenes, setCargandoJovenes] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const rolSeleccionado = roles.find((r) => r.id === idRol);
  const esParticipante = rolSeleccionado?.nombre === "Participante";

  useEffect(() => {
    if (!open || !esParticipante) return;
    let activo = true;
    setCargandoJovenes(true);
    void campamentosService
      .jovenesDisponibles()
      .then((lista) => {
        if (activo) setJovenesDisponibles(lista);
      })
      .catch(() => {
        if (activo) setJovenesDisponibles([]);
      })
      .finally(() => {
        if (activo) setCargandoJovenes(false);
      });
    return () => {
      activo = false;
    };
  }, [open, esParticipante]);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setPassword("");
    if (usuario) {
      setNombres(usuario.persona?.nombres ?? "");
      setPApellido(usuario.persona?.p_apellido ?? "");
      setSApellido(usuario.persona?.s_apellido ?? "");
      setEmail(usuario.email);
      setCelular(usuario.persona?.celular ?? "");
      setIdRol(usuario.role.id);
      setIdPersonaVinculada(usuario.persona?.id ?? 0);
      setEstado(usuario.estado);
    } else {
      setNombres("");
      setPApellido("");
      setSApellido("");
      setEmail("");
      setCelular("");
      const rolPorDefecto =
        roles.find((r) => r.nombre === "Usuario") ?? roles[0];
      setIdRol(rolPorDefecto?.id ?? 0);
      setIdPersonaVinculada(0);
      setEstado(true);
    }
  }, [open, usuario, roles]);

  const seleccionarJoven = (personaId: number) => {
    setIdPersonaVinculada(personaId);
    const joven = jovenesDisponibles.find((j) => j.id_persona === personaId);
    if (!joven) return;
    setNombres(joven.nombres);
    setPApellido(joven.p_apellido);
    setSApellido(joven.s_apellido ?? "");
    setCelular(joven.celular ?? "");
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    if (esParticipante && !idPersonaVinculada) {
      setError("Selecciona el joven al que pertenece esta cuenta.");
      return;
    }
    if (!nombres.trim() || !pApellido.trim()) {
      setError("Los nombres y el apellido paterno son obligatorios.");
      return;
    }
    if (!email.trim()) {
      setError("El correo electrónico es obligatorio.");
      return;
    }
    if (!idRol) {
      setError("Selecciona un rol para el usuario.");
      return;
    }
    if (password && password.length < 8) {
      setError("La contraseña debe tener al menos 8 caracteres.");
      return;
    }
    setGuardando(true);
    try {
      if (usuario) {
        const payload: ActualizarUsuarioPayload = {
          nombres: nombres.trim(),
          p_apellido: pApellido.trim(),
          s_apellido: sApellido.trim() || undefined,
          email: email.trim(),
          celular: celular.trim() || undefined,
          id_role: idRol,
          estado,
        };
        if (esParticipante && idPersonaVinculada) {
          payload.id_persona = idPersonaVinculada;
        }
        if (password.trim()) payload.password = password.trim();
        await usuariosService.actualizar(usuario.id, payload);
        toast.success("Usuario actualizado correctamente.");
        onSaved();
      } else {
        const payload: CrearUsuarioPayload = {
          nombres: nombres.trim(),
          p_apellido: pApellido.trim(),
          s_apellido: sApellido.trim() || undefined,
          email: email.trim(),
          celular: celular.trim() || undefined,
          id_role: idRol,
        };
        if (esParticipante && idPersonaVinculada) {
          payload.id_persona = idPersonaVinculada;
        }
        if (password.trim()) payload.password = password.trim();
        const res = await usuariosService.crear(payload);
        toast.success("Usuario creado correctamente.");
        onSaved(res);
      }
      onClose();
    } catch (err) {
      setError(
        getApiErrorMessage(err, "No se pudo guardar el usuario."),
      );
    } finally {
      setGuardando(false);
    }
  };

  const cerrar = () => {
    if (guardando) return;
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={cerrar}
      title={usuario ? "Editar usuario" : "Nuevo usuario"}
      description={
        usuario
          ? "Actualiza los datos de la cuenta, su rol y estado."
          : "Crea la cuenta y define su rol. Si no indicas contraseña, se generará una temporal y se enviará por correo."
      }
      size="lg"
      footer={
        <>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={cerrar}
            disabled={guardando}
          >
            Cancelar
          </button>
          <button
            type="submit"
            form="usuario-form"
            className="btn btn-gold"
            disabled={guardando}
          >
            {guardando ? (
              <Loader2 size={16} className="animate-spin-slow" />
            ) : usuario ? (
              <Save size={16} />
            ) : (
              <UserPlus size={16} />
            )}
            {usuario ? "Guardar cambios" : "Crear usuario"}
          </button>
        </>
      }
    >
      <form id="usuario-form" onSubmit={submit} className="space-y-5">
        <section>
          <h3 className="mb-3 font-display text-sm font-semibold uppercase tracking-[0.14em] text-gold-light">
            Datos de la persona
          </h3>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="field-label" htmlFor="us-nombres">
                Nombres *
              </label>
              <input
                id="us-nombres"
                className="field-input"
                value={nombres}
                onChange={(e) => setNombres(e.target.value)}
                maxLength={100}
                required
                autoComplete="off"
              />
            </div>
            <div>
              <label className="field-label" htmlFor="us-papellido">
                Apellido paterno *
              </label>
              <input
                id="us-papellido"
                className="field-input"
                value={pApellido}
                onChange={(e) => setPApellido(e.target.value)}
                maxLength={50}
                required
                autoComplete="off"
              />
            </div>
            <div>
              <label className="field-label" htmlFor="us-sapellido">
                Apellido materno
              </label>
              <input
                id="us-sapellido"
                className="field-input"
                value={sApellido}
                onChange={(e) => setSApellido(e.target.value)}
                maxLength={50}
                autoComplete="off"
              />
            </div>
            <div>
              <label className="field-label" htmlFor="us-celular">
                Celular
              </label>
              <input
                id="us-celular"
                type="tel"
                inputMode="tel"
                className="field-input"
                value={celular}
                onChange={(e) => setCelular(e.target.value)}
                maxLength={30}
              />
            </div>
            <div className="sm:col-span-2">
              <label className="field-label" htmlFor="us-email">
                Correo electrónico *
              </label>
              <input
                id="us-email"
                type="email"
                inputMode="email"
                className="field-input"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="off"
                required
              />
              <p className="mt-1.5 text-xs text-muted">
                A este correo se enviará la invitación o los avisos de
                seguridad.
              </p>
            </div>
          </div>
        </section>

        <div className="gold-rule" />

        <section>
          <h3 className="mb-3 flex items-center gap-2 font-display text-sm font-semibold uppercase tracking-[0.14em] text-gold-light">
            <ShieldCheck size={15} /> Rol y acceso
          </h3>
          {roles.length === 0 ? (
            <p className="text-sm text-muted">No hay roles disponibles.</p>
          ) : (
            <div className="space-y-2" role="radiogroup" aria-label="Rol del usuario">
              {roles.map((r) => {
                const activo = idRol === r.id;
                return (
                  <label
                    key={r.id}
                    className={`flex cursor-pointer items-start gap-3 rounded-xl border px-3.5 py-3 transition ${
                      activo
                        ? "border-gold/55 bg-gold/[0.08]"
                        : "border-line bg-black/15 hover:border-line-strong"
                    }`}
                  >
                    <input
                      type="radio"
                      name="us-rol"
                      value={r.id}
                      checked={activo}
                      onChange={() => setIdRol(r.id)}
                      className="mt-1 h-4 w-4 accent-gold"
                    />
                    <span className="min-w-0">
                      <span className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-medium text-cream">
                          {r.nombre}
                        </span>
                        {usuario?.role.id === r.id ? (
                          <span className="badge badge-muted">Rol actual</span>
                        ) : null}
                      </span>
                      <span className="mt-0.5 block text-xs leading-relaxed text-muted">
                        {r.descripcion || descripcionRol(r.nombre)}
                      </span>
                    </span>
                  </label>
                );
              })}
            </div>
          )}
        </section>

        {esParticipante ? (
          <>
            <div className="gold-rule" />
            <section>
              <h3 className="mb-3 font-display text-sm font-semibold uppercase tracking-[0.14em] text-gold-light">
                Joven vinculado
              </h3>
              <label className="field-label" htmlFor="us-joven">
                Joven del campamento *
              </label>
              <select
                id="us-joven"
                className="field-select"
                value={idPersonaVinculada || ""}
                onChange={(e) => seleccionarJoven(Number(e.target.value))}
                disabled={cargandoJovenes}
                required
              >
                <option value="">
                  {cargandoJovenes
                    ? "Cargando jóvenes..."
                    : "Selecciona un joven"}
                </option>
                {jovenesDisponibles.map((j) => (
                  <option key={j.id_persona} value={j.id_persona}>
                    {j.nombre_completo}
                    {j.alias ? ` (${j.alias})` : ""}
                  </option>
                ))}
              </select>
              <p className="mt-1.5 text-xs leading-relaxed text-muted">
                El participante verá resaltado el grupo al que pertenezca este
                joven en el tablero de su campamento. Los datos de la persona
                se toman del joven seleccionado.
              </p>
            </section>
          </>
        ) : null}

        <div className="gold-rule" />

        <section>
          <label className="field-label" htmlFor="us-password">
            {usuario ? "Nueva contraseña (opcional)" : "Contraseña (opcional)"}
          </label>
          <input
            id="us-password"
            type="password"
            className="field-input"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="new-password"
            minLength={8}
            placeholder={
              usuario
                ? "Déjala vacía para conservar la contraseña actual"
                : "Déjala vacía para generar una contraseña temporal"
            }
          />
          <p className="mt-1.5 text-xs text-muted">
            Mínimo 8 caracteres.{" "}
            {usuario
              ? "Si la cambias, el usuario deberá usar la nueva contraseña."
              : "La contraseña temporal se mostrará una vez y se enviará por correo si el servidor de correo está configurado."}
          </p>

          {usuario ? (
            <label className="mt-4 flex items-center gap-2.5 text-sm text-cream/85">
              <input
                type="checkbox"
                checked={estado}
                onChange={(e) => setEstado(e.target.checked)}
                className="h-4 w-4 accent-gold"
              />
              Cuenta activa (puede iniciar sesión)
            </label>
          ) : null}
        </section>

        {error ? (
          <p
            role="alert"
            className="rounded-lg border border-red-400/35 bg-red-400/10 px-3 py-2.5 text-sm leading-relaxed text-red-200"
          >
            {error}
          </p>
        ) : null}
      </form>
    </Modal>
  );
}
