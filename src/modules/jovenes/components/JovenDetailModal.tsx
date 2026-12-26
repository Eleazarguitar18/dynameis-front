import type { ReactNode } from "react";
import {
  CalendarDays,
  CreditCard,
  HeartHandshake,
  Home,
  Pencil,
  Phone,
  Sparkles,
  UserRound,
  Users,
} from "lucide-react";
import { Modal } from "../../../components/ui/Modal";
import type { Joven } from "../interfaces/joven.interface";
import { fechaNacimientoCorta, formatFecha } from "../../../utils/format";

interface JovenDetailModalProps {
  open: boolean;
  joven: Joven | null;
  canWrite: boolean;
  onClose: () => void;
  onEdit: (joven: Joven) => void;
}

function Dato({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof UserRound;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-start gap-2.5 rounded-xl border border-line/70 bg-black/15 px-3 py-2.5">
      <Icon size={15} className="mt-0.5 shrink-0 text-gold/75" />
      <div className="min-w-0">
        <p className="text-[0.62rem] font-semibold uppercase tracking-[0.14em] text-cream/45">
          {label}
        </p>
        <p className="mt-0.5 break-words text-sm text-cream/90">{value || "—"}</p>
      </div>
    </div>
  );
}

function Bloque({
  titulo,
  icon: Icon,
  children,
}: {
  titulo: string;
  icon: typeof UserRound;
  children: ReactNode;
}) {
  return (
    <section>
      <h3 className="mb-2.5 flex items-center gap-2 font-display text-sm font-semibold uppercase tracking-[0.14em] text-gold-light">
        <Icon size={15} /> {titulo}
      </h3>
      {children}
    </section>
  );
}

export function JovenDetailModal({
  open,
  joven,
  canWrite,
  onClose,
  onEdit,
}: JovenDetailModalProps) {
  if (!joven) return null;
  const p = joven.persona;
  const d = joven.direccion;
  const ie = joven.info_espiritual;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={joven.nombre_completo}
      description={
        joven.alias ? `Alias: ${joven.alias}` : "Ficha del joven registrado"
      }
      size="lg"
      footer={
        <>
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            Cerrar
          </button>
          {canWrite ? (
            <button
              type="button"
              className="btn btn-gold"
              onClick={() => {
                onClose();
                onEdit(joven);
              }}
            >
              <Pencil size={15} /> Editar ficha
            </button>
          ) : null}
        </>
      }
    >
      <div className="space-y-6">
        <div className="flex flex-wrap items-center gap-2">
          <span className="badge badge-gold">
            {joven.edad !== null ? `${joven.edad} años` : "Edad sin registrar"}
          </span>
          <span
            className={`badge ${
              joven.recibe_comunicados ? "badge-green" : "badge-muted"
            }`}
          >
            {joven.recibe_comunicados
              ? "Recibe comunicados"
              : "No recibe comunicados"}
          </span>
          <span className="badge badge-muted">
            Registrado {formatFecha(joven.created_at)}
          </span>
        </div>

        <Bloque titulo="Datos personales" icon={UserRound}>
          <div className="grid gap-2.5 sm:grid-cols-2">
            <Dato icon={UserRound} label="Nombres" value={p.nombres} />
            <Dato
              icon={Users}
              label="Apellidos"
              value={[p.p_apellido, p.s_apellido].filter(Boolean).join(" ")}
            />
            <Dato
              icon={CalendarDays}
              label="Fecha de nacimiento"
              value={fechaNacimientoCorta(p.fecha_nacimiento)}
            />
            <Dato icon={CreditCard} label="CI" value={p.ci ?? ""} />
            <Dato icon={Phone} label="Celular" value={p.celular ?? ""} />
            <Dato
              icon={UserRound}
              label="Género"
              value={
                p.genero === "M"
                  ? "Masculino"
                  : p.genero === "F"
                    ? "Femenino"
                    : p.genero || ""
              }
            />
          </div>
        </Bloque>

        <Bloque titulo="Dirección" icon={Home}>
          {d && (d.zona || d.calle || d.numero || d.referencia) ? (
            <div className="grid gap-2.5 sm:grid-cols-2">
              <Dato icon={Home} label="Zona" value={d.zona ?? ""} />
              <Dato icon={Home} label="Calle" value={d.calle ?? ""} />
              <Dato icon={Home} label="Número" value={d.numero ?? ""} />
              <Dato icon={Home} label="Referencia" value={d.referencia ?? ""} />
            </div>
          ) : (
            <p className="rounded-xl border border-dashed border-line px-3 py-3 text-sm text-muted">
              Sin dirección registrada.
            </p>
          )}
        </Bloque>

        <Bloque titulo="Contactos de emergencia" icon={HeartHandshake}>
          {joven.contactos.length ? (
            <ul className="space-y-2">
              {joven.contactos.map((c) => (
                <li
                  key={c.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line/70 bg-black/15 px-3 py-2.5"
                >
                  <div className="min-w-0">
                    <p className="text-sm text-cream/90">
                      {c.nombre || "Sin nombre"}
                    </p>
                    <p className="text-xs text-muted">
                      {[c.tipo, c.parentesco].filter(Boolean).join(" · ")}
                    </p>
                  </div>
                  <span className="text-sm text-gold-light">
                    {c.telefono || "Sin teléfono"}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="rounded-xl border border-dashed border-line px-3 py-3 text-sm text-muted">
              Sin contactos registrados.
            </p>
          )}
        </Bloque>

        <Bloque titulo="Información espiritual" icon={Sparkles}>
          {ie &&
          (ie.fecha_conversion ||
            ie.fecha_bautizo ||
            ie.recibio_discipulado !== null ||
            ie.quien_discipulado ||
            ie.como_llego_iglesia) ? (
            <div className="grid gap-2.5 sm:grid-cols-2">
              <Dato
                icon={CalendarDays}
                label="Conversión"
                value={fechaNacimientoCorta(ie.fecha_conversion)}
              />
              <Dato
                icon={CalendarDays}
                label="Bautizo"
                value={fechaNacimientoCorta(ie.fecha_bautizo)}
              />
              <Dato
                icon={Sparkles}
                label="¿Recibió discipulado?"
                value={
                  ie.recibio_discipulado === true
                    ? "Sí"
                    : ie.recibio_discipulado === false
                      ? "No"
                      : ""
                }
              />
              <Dato
                icon={Users}
                label="Quién lo discipuló"
                value={ie.quien_discipulado ?? ""}
              />
              <div className="sm:col-span-2">
                <Dato
                  icon={Sparkles}
                  label="Cómo llegó a la iglesia"
                  value={ie.como_llego_iglesia ?? ""}
                />
              </div>
            </div>
          ) : (
            <p className="rounded-xl border border-dashed border-line px-3 py-3 text-sm text-muted">
              Sin información espiritual registrada.
            </p>
          )}
        </Bloque>
      </div>
    </Modal>
  );
}
