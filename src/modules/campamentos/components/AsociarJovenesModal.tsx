import { useCallback, useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import { Loader2, Search, UserPlus, X } from "lucide-react";
import { Modal } from "../../../components/ui/Modal";
import { Spinner } from "../../../components/ui/Spinner";
import { useToast } from "../../../components/ui/Toast";
import { getApiErrorMessage } from "../../../api/http";
import { iniciales } from "../../../utils/format";
import { campamentosService } from "../services/campamentosService";
import type { JovenDisponible } from "../interfaces/campamento.interface";

interface AsociarJovenesModalProps {
  open: boolean;
  campamentoId: number | null;
  nombreCampamento: string;
  yaAsociados: number[];
  onClose: () => void;
  onSaved: () => void;
}

function coincide(joven: JovenDisponible, texto: string): boolean {
  const q = texto
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
  if (!q) return true;
  const bloque = [joven.nombre_completo, joven.alias ?? "", joven.celular ?? ""]
    .join(" ")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
  return bloque.includes(q);
}

export function AsociarJovenesModal({
  open,
  campamentoId,
  nombreCampamento,
  yaAsociados,
  onClose,
  onSaved,
}: AsociarJovenesModalProps) {
  const toast = useToast();
  const [disponibles, setDisponibles] = useState<JovenDisponible[]>([]);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busqueda, setBusqueda] = useState("");
  const [seleccion, setSeleccion] = useState<number[]>([]);
  const [guardando, setGuardando] = useState(false);

  const asociados = useMemo(() => new Set(yaAsociados), [yaAsociados]);

  const cargar = useCallback(async () => {
    setCargando(true);
    setError(null);
    try {
      const data = await campamentosService.jovenesDisponibles();
      setDisponibles(data);
    } catch (err) {
      setError(
        getApiErrorMessage(err, "No se pudo cargar la lista de jóvenes."),
      );
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    setBusqueda("");
    setSeleccion([]);
    void cargar();
  }, [open, cargar]);

  const filtrados = useMemo(
    () => disponibles.filter((j) => coincide(j, busqueda)),
    [disponibles, busqueda],
  );

  const seleccionables = useMemo(
    () => filtrados.filter((j) => !asociados.has(j.id)),
    [filtrados, asociados],
  );

  const toggle = (id: number) => {
    setSeleccion((prev) =>
      prev.includes(id) ? prev.filter((n) => n !== id) : [...prev, id],
    );
  };

  const todosSeleccionados =
    seleccionables.length > 0 &&
    seleccionables.every((j) => seleccion.includes(j.id));

  const alternarTodos = () => {
    if (todosSeleccionados) {
      const ids = new Set(seleccionables.map((j) => j.id));
      setSeleccion((prev) => prev.filter((id) => !ids.has(id)));
    } else {
      setSeleccion((prev) => [
        ...new Set([...prev, ...seleccionables.map((j) => j.id)]),
      ]);
    }
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!campamentoId || seleccion.length === 0) return;
    setGuardando(true);
    setError(null);
    try {
      const data = await campamentosService.asociarJovenes(
        campamentoId,
        seleccion,
      );
      toast.success(data.message || "Jóvenes asociados correctamente.");
      onSaved();
      onClose();
    } catch (err) {
      setError(getApiErrorMessage(err, "No se pudieron asociar los jóvenes."));
    } finally {
      setGuardando(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={() => {
        if (!guardando) onClose();
      }}
      title="Añadir jóvenes al campamento"
      description={`Selecciona quiénes participarán en «${nombreCampamento}».`}
      size="md"
      footer={
        <>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={onClose}
            disabled={guardando}
          >
            Cancelar
          </button>
          <button
            type="submit"
            form="asociar-jovenes-form"
            className="btn btn-gold"
            disabled={guardando || seleccion.length === 0}
          >
            {guardando ? (
              <Loader2 size={16} className="animate-spin-slow" />
            ) : (
              <UserPlus size={16} />
            )}
            Asociar{" "}
            {seleccion.length > 0 ? `(${seleccion.length})` : "jóvenes"}
          </button>
        </>
      }
    >
      <form id="asociar-jovenes-form" onSubmit={submit} className="space-y-4">
        <div className="relative">
          <Search
            size={15}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-cream/35"
          />
          <input
            id="asociar-buscar"
            type="search"
            className="field-input pl-9 pr-9"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            placeholder="Buscar por nombre, alias o celular..."
            autoComplete="off"
          />
          {busqueda ? (
            <button
              type="button"
              onClick={() => setBusqueda("")}
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1 text-cream/40 transition hover:bg-white/5 hover:text-cream"
              aria-label="Limpiar búsqueda"
            >
              <X size={14} />
            </button>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
          <span>
            {seleccionables.length} disponible
            {seleccionables.length === 1 ? "" : "s"} · {asociados.size} ya
            asociado{asociados.size === 1 ? "" : "s"}
          </span>
          {seleccionables.length > 0 ? (
            <button
              type="button"
              className="font-medium text-gold underline-offset-4 transition hover:underline"
              onClick={alternarTodos}
            >
              {todosSeleccionados ? "Limpiar selección" : "Seleccionar todos"}
            </button>
          ) : null}
        </div>

        {cargando ? (
          <div className="flex items-center justify-center gap-2 rounded-xl border border-line/70 bg-black/15 px-4 py-10 text-sm text-muted">
            <Spinner size={18} className="text-gold" /> Cargando jóvenes...
          </div>
        ) : error ? (
          <div className="space-y-3 rounded-xl border border-red-400/35 bg-red-400/10 px-4 py-4 text-center text-sm text-red-200">
            <p>{error}</p>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => void cargar()}
            >
              Reintentar
            </button>
          </div>
        ) : disponibles.length === 0 ? (
          <p className="rounded-xl border border-dashed border-line px-4 py-8 text-center text-sm leading-relaxed text-muted">
            No hay jóvenes activos registrados. Crea jóvenes en la sección
            «Jóvenes» para poder asociarlos a un campamento.
          </p>
        ) : filtrados.length === 0 ? (
          <p className="rounded-xl border border-dashed border-line px-4 py-8 text-center text-sm text-muted">
            Ningún joven coincide con «{busqueda.trim()}».
          </p>
        ) : (
          <ul className="max-h-72 space-y-1.5 overflow-y-auto rounded-xl border border-line/60 bg-black/15 p-1.5">
            {filtrados.map((j) => {
              const yaEsta = asociados.has(j.id);
              const marcado = seleccion.includes(j.id);
              return (
                <li key={j.id}>
                  <label
                    className={`flex items-center gap-3 rounded-lg border px-3 py-2.5 transition ${
                      yaEsta
                        ? "cursor-not-allowed border-transparent opacity-60"
                        : marcado
                          ? "cursor-pointer border-gold/45 bg-gold/[0.08]"
                          : "cursor-pointer border-transparent hover:border-line hover:bg-black/10"
                    }`}
                  >
                    <input
                      type="checkbox"
                      className="h-4 w-4 shrink-0 accent-gold"
                      checked={yaEsta || marcado}
                      disabled={yaEsta}
                      onChange={() => toggle(j.id)}
                      aria-label={`Seleccionar a ${j.nombre_completo}`}
                    />
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-gold/30 bg-gold/10 font-display text-[0.68rem] font-semibold text-gold-light">
                      {iniciales(j.nombre_completo)}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-cream">
                        {j.nombre_completo}
                      </span>
                      <span className="mt-0.5 block truncate text-xs text-muted">
                        {[j.alias ? `“${j.alias}”` : null, j.celular]
                          .filter(Boolean)
                          .join(" · ") || "Sin alias ni celular"}
                      </span>
                    </span>
                    {yaEsta ? (
                      <span className="badge badge-muted shrink-0">
                        Ya asociado
                      </span>
                    ) : null}
                  </label>
                </li>
              );
            })}
          </ul>
        )}
      </form>
    </Modal>
  );
}
