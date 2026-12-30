import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  CircleAlert,
  CircleCheck,
  Loader2,
  Plus,
  Sparkles,
  Trash2,
  Users,
  Wand2,
  X,
} from "lucide-react";
import { Modal } from "../../../components/ui/Modal";
import { useToast } from "../../../components/ui/Toast";
import { getApiErrorMessage } from "../../../api/http";
import { campamentosService } from "../services/campamentosService";
import type {
  CrearGruposMasivoResponse,
  Grupo,
  JovenCampamento,
  ParticipanteSugerencia,
} from "../interfaces/campamento.interface";

const PALETA_GRUPOS = [
  "#e9c67c",
  "#7aa8ff",
  "#5fd38d",
  "#f2796b",
  "#c99cff",
  "#f2a65a",
  "#5ec8d8",
  "#e97ba8",
];

interface GrupoEditable {
  key: string;
  nombre: string;
  color_hex: string;
  ids_jovenes: number[];
}

interface GruposMasivoModalProps {
  open: boolean;
  campamentoId: number;
  nombreCampamento: string;
  jovenes: JovenCampamento[];
  gruposExistentes: Grupo[];
  onClose: () => void;
  onCreated: (respuesta: CrearGruposMasivoResponse) => void;
}

function colorValido(color?: string | null): string {
  return color && /^#[0-9a-fA-F]{6}$/.test(color) ? color : PALETA_GRUPOS[0];
}

function etiquetaGenero(genero: string): string {
  if (genero === "M") return "Masculino";
  if (genero === "F") return "Femenino";
  return genero || "Sin dato";
}

function metaParticipante(participante: ParticipanteSugerencia): string {
  return [
    participante.edad !== null ? `${participante.edad} años` : "Edad sin dato",
    participante.genero ? etiquetaGenero(participante.genero) : "Género sin dato",
  ].join(" · ");
}

export function GruposMasivoModal({
  open,
  campamentoId,
  nombreCampamento,
  jovenes,
  gruposExistentes,
  onClose,
  onCreated,
}: GruposMasivoModalProps) {
  const toast = useToast();
  const keyRef = useRef(0);
  const totalJovenes = jovenes.length;

  const [numeroGrupos, setNumeroGrupos] = useState(4);
  const [numeroParticipantes, setNumeroParticipantes] = useState(0);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [sugerenciaActiva, setSugerenciaActiva] = useState(false);
  const [fuente, setFuente] = useState<"ia" | "local" | null>(null);
  const [criterios, setCriterios] = useState("");
  const [totalSugerido, setTotalSugerido] = useState(0);
  const [candidatos, setCandidatos] = useState<ParticipanteSugerencia[]>([]);
  const [gruposEdit, setGruposEdit] = useState<GrupoEditable[]>([]);
  const [guardando, setGuardando] = useState(false);
  const [errorGuardar, setErrorGuardar] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    keyRef.current = 0;
    const gruposIniciales = Math.min(4, Math.max(1, Math.ceil(totalJovenes / 6)));
    setNumeroGrupos(gruposIniciales);
    setNumeroParticipantes(totalJovenes);
    setCargando(false);
    setError(null);
    setSugerenciaActiva(false);
    setFuente(null);
    setCriterios("");
    setTotalSugerido(0);
    setCandidatos([]);
    setGruposEdit([]);
    setGuardando(false);
    setErrorGuardar(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const candidatoPorId = useMemo(
    () => new Map(candidatos.map((c) => [c.id, c])),
    [candidatos],
  );

  const grupoDeJoven = useMemo(() => {
    const mapa = new Map<number, number>();
    gruposEdit.forEach((grupo, indice) => {
      grupo.ids_jovenes.forEach((idJoven) => mapa.set(idJoven, indice));
    });
    return mapa;
  }, [gruposEdit]);

  const sinAsignar = useMemo(
    () => candidatos.filter((c) => !grupoDeJoven.has(c.id)),
    [candidatos, grupoDeJoven],
  );

  const totalAsignados = useMemo(
    () => gruposEdit.reduce((acc, grupo) => acc + grupo.ids_jovenes.length, 0),
    [gruposEdit],
  );

  const generarSugerencia = async () => {
    setError(null);
    if (totalJovenes === 0) {
      setError("Este campamento no tiene jóvenes asociados. Asocia jóvenes antes de crear grupos.");
      return;
    }
    if (!Number.isInteger(numeroGrupos) || numeroGrupos < 1) {
      setError("Indica al menos un grupo para crear.");
      return;
    }
    if (numeroGrupos > 50) {
      setError("No se pueden crear más de 50 grupos a la vez.");
      return;
    }
    if (
      !Number.isInteger(numeroParticipantes) ||
      numeroParticipantes < 1 ||
      numeroParticipantes > totalJovenes
    ) {
      setError(
        `Selecciona entre 1 y ${totalJovenes} participante${totalJovenes === 1 ? "" : "s"}.`,
      );
      return;
    }
    if (numeroGrupos > numeroParticipantes) {
      setError(
        "La cantidad de grupos no puede superar la cantidad de participantes.",
      );
      return;
    }

    setCargando(true);
    try {
      const data = await campamentosService.sugerirGrupos(campamentoId, {
        numero_grupos: numeroGrupos,
        numero_participantes: numeroParticipantes,
      });
      setCandidatos(data.candidatos);
      setFuente(data.fuente);
      setCriterios(data.criterios);
      setTotalSugerido(data.total_participantes);
      setGruposEdit(
        data.grupos.map((grupo, indice) => {
          keyRef.current += 1;
          return {
            key: `grupo-${keyRef.current}`,
            nombre: grupo.nombre,
            color_hex: colorValido(
              grupo.color_hex ?? PALETA_GRUPOS[indice % PALETA_GRUPOS.length],
            ),
            ids_jovenes: [...grupo.ids_jovenes],
          };
        }),
      );
      setErrorGuardar(null);
      setSugerenciaActiva(true);
    } catch (err) {
      setError(
        getApiErrorMessage(err, "No se pudo generar la sugerencia de grupos."),
      );
    } finally {
      setCargando(false);
    }
  };

  const moverJoven = (idJoven: number, destino: number | null) => {
    setGruposEdit((prev) => {
      const actual = prev.findIndex((grupo) =>
        grupo.ids_jovenes.includes(idJoven),
      );
      if (actual === destino) return prev;
      return prev.map((grupo, indice) => {
        let ids = grupo.ids_jovenes;
        if (indice === actual || indice === destino) {
          ids = ids.filter((id) => id !== idJoven);
        }
        if (indice === destino) {
          ids = [...ids, idJoven];
        }
        return ids === grupo.ids_jovenes ? grupo : { ...grupo, ids_jovenes: ids };
      });
    });
  };

  const actualizarGrupo = (
    key: string,
    cambios: Partial<Pick<GrupoEditable, "nombre" | "color_hex">>,
  ) => {
    setGruposEdit((prev) =>
      prev.map((grupo) =>
        grupo.key === key ? { ...grupo, ...cambios } : grupo,
      ),
    );
  };

  const agregarGrupo = () => {
    setGruposEdit((prev) => {
      if (prev.length >= 50) {
        toast.error("No se pueden crear más de 50 grupos a la vez.");
        return prev;
      }
      const usados = new Set(
        prev.map((grupo) => grupo.nombre.trim().toLowerCase()),
      );
      let numero = prev.length + 1;
      let nombre = `Equipo ${numero}`;
      while (usados.has(nombre.toLowerCase())) {
        numero += 1;
        nombre = `Equipo ${numero}`;
      }
      keyRef.current += 1;
      return [
        ...prev,
        {
          key: `grupo-${keyRef.current}`,
          nombre,
          color_hex: PALETA_GRUPOS[prev.length % PALETA_GRUPOS.length],
          ids_jovenes: [],
        },
      ];
    });
  };

  const quitarGrupo = (key: string) => {
    setGruposEdit((prev) =>
      prev.length <= 1 ? prev : prev.filter((grupo) => grupo.key !== key),
    );
  };

  const confirmarCreacion = async () => {
    setErrorGuardar(null);
    if (gruposEdit.length === 0) {
      setErrorGuardar("Debes tener al menos un grupo para crear.");
      return;
    }
    for (let i = 0; i < gruposEdit.length; i += 1) {
      const nombre = gruposEdit[i].nombre.trim();
      if (nombre.length < 2) {
        setErrorGuardar(
          `El grupo #${i + 1} necesita un nombre de al menos 2 caracteres.`,
        );
        return;
      }
    }
    const vistos = new Map<string, number>();
    const existentes = new Set(
      gruposExistentes.map((grupo) => grupo.nombre.trim().toLowerCase()),
    );
    for (let i = 0; i < gruposEdit.length; i += 1) {
      const clave = gruposEdit[i].nombre.trim().toLowerCase();
      if (vistos.has(clave)) {
        setErrorGuardar(
          `El nombre «${gruposEdit[i].nombre.trim()}» está repetido en dos grupos.`,
        );
        return;
      }
      vistos.set(clave, i);
      if (existentes.has(clave)) {
        setErrorGuardar(
          `Ya existe un grupo llamado «${gruposEdit[i].nombre.trim()}» en este campamento. Cambia ese nombre.`,
        );
        return;
      }
    }

    setGuardando(true);
    try {
      const respuesta = await campamentosService.crearGruposMasivo(
        campamentoId,
        {
          grupos: gruposEdit.map((grupo) => ({
            nombre: grupo.nombre.trim(),
            color_hex: grupo.color_hex,
            ids_jovenes: grupo.ids_jovenes,
          })),
        },
      );
      onCreated(respuesta);
    } catch (err) {
      setErrorGuardar(
        getApiErrorMessage(err, "No se pudieron crear los grupos."),
      );
    } finally {
      setGuardando(false);
    }
  };

  const pedirCierre = () => {
    if (guardando || cargando) return;
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={pedirCierre}
      title="Creación masiva de grupos"
      description={`Distribuye a los jóvenes de «${nombreCampamento}» en varios grupos en una sola operación.`}
      size="xl"
      footer={
        sugerenciaActiva ? (
          <>
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => {
                setSugerenciaActiva(false);
                setError(null);
              }}
              disabled={guardando}
            >
              <ArrowLeft size={15} /> Volver a parámetros
            </button>
            <button
              type="button"
              className="btn btn-ghost"
              onClick={pedirCierre}
              disabled={guardando}
            >
              Cancelar
            </button>
            <button
              type="button"
              className="btn btn-gold"
              onClick={() => void confirmarCreacion()}
              disabled={guardando || gruposEdit.length === 0}
            >
              {guardando ? (
                <Loader2 size={15} className="animate-spin-slow" />
              ) : (
                <Sparkles size={15} />
              )}
              {guardando
                ? "Creando grupos..."
                : `Crear ${gruposEdit.length} grupo${gruposEdit.length === 1 ? "" : "s"} y asignar ${totalAsignados}`}
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              className="btn btn-ghost"
              onClick={pedirCierre}
              disabled={cargando}
            >
              Cancelar
            </button>
            <button
              type="button"
              className="btn btn-gold"
              onClick={() => void generarSugerencia()}
              disabled={cargando || totalJovenes === 0}
            >
              {cargando ? (
                <Loader2 size={15} className="animate-spin-slow" />
              ) : (
                <Wand2 size={15} />
              )}
              {cargando ? "Generando sugerencia..." : "Generar sugerencia con IA"}
            </button>
          </>
        )
      }
    >
      {!sugerenciaActiva ? (
        <div className="space-y-5">
          <div className="flex items-start gap-3 rounded-xl border border-gold/25 bg-gold/[0.07] p-3.5 sm:p-4">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-gold/30 bg-gold/10 text-gold">
              <Sparkles size={17} />
            </div>
            <p className="text-xs leading-relaxed text-cream/75 sm:text-sm">
              Indica cuántos grupos y cuántos participantes quieres incluir. La
              IA propondrá una distribución equilibrada por <strong className="font-medium text-cream">cantidad, edad y género</strong>.
              Antes de crear nada podrás cambiar nombres, colores y mover
              integrantes entre grupos.
            </p>
          </div>

          {totalJovenes === 0 ? (
            <div className="flex items-start gap-3 rounded-xl border border-amber-300/35 bg-amber-300/10 p-4 text-sm text-amber-100">
              <CircleAlert size={18} className="mt-0.5 shrink-0" />
              <p className="leading-relaxed">
                Este campamento todavía no tiene jóvenes asociados. Asocia
                jóvenes primero para poder formar grupos.
              </p>
            </div>
          ) : (
            <>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="field-label" htmlFor="masivo-numero-grupos">
                    Número de grupos
                  </label>
                  <input
                    id="masivo-numero-grupos"
                    type="number"
                    min={1}
                    max={50}
                    step={1}
                    inputMode="numeric"
                    className="field-input"
                    value={numeroGrupos}
                    onChange={(e) =>
                      setNumeroGrupos(
                        e.target.value === "" ? 0 : Number(e.target.value),
                      )
                    }
                    disabled={cargando}
                  />
                  <p className="mt-1.5 text-xs text-muted">
                    Mínimo 1, máximo 50 grupos. No hay límite de integrantes por
                    grupo.
                  </p>
                </div>
                <div>
                  <label className="field-label" htmlFor="masivo-numero-participantes">
                    Número de participantes
                  </label>
                  <input
                    id="masivo-numero-participantes"
                    type="number"
                    min={1}
                    max={totalJovenes}
                    step={1}
                    inputMode="numeric"
                    className="field-input"
                    value={numeroParticipantes}
                    onChange={(e) =>
                      setNumeroParticipantes(
                        e.target.value === "" ? 0 : Number(e.target.value),
                      )
                    }
                    disabled={cargando}
                  />
                  <p className="mt-1.5 text-xs text-muted">
                    Hay {totalJovenes} joven{totalJovenes === 1 ? "" : "es"}{" "}
                    asociado{totalJovenes === 1 ? "" : "s"} al campamento.
                    {numeroParticipantes < totalJovenes && numeroParticipantes > 0
                      ? " Se elegirá una muestra equilibrada por edad y género."
                      : " Se incluirán todos los jóvenes."}
                  </p>
                </div>
              </div>

              {cargando ? (
                <div className="flex items-start gap-3 rounded-xl border border-line bg-black/20 p-4">
                  <Loader2
                    size={18}
                    className="mt-0.5 shrink-0 animate-spin-slow text-gold"
                  />
                  <div>
                    <p className="text-sm font-medium text-cream">
                      La IA está equilibrando los grupos...
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-muted">
                      Está analizando la edad y el género de los participantes.
                      Esto puede tardar unos segundos; si la IA no responde, se
                      usará una distribución automática equilibrada.
                    </p>
                  </div>
                </div>
              ) : null}
            </>
          )}

          {error ? (
            <p
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-red-400/35 bg-red-400/10 px-3.5 py-3 text-sm leading-relaxed text-red-200"
            >
              <CircleAlert size={16} className="mt-0.5 shrink-0" />
              <span>{error}</span>
            </p>
          ) : null}
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className={`badge ${fuente === "ia" ? "badge-gold" : "badge-blue"}`}>
              {fuente === "ia" ? (
                <>
                  <Sparkles size={11} /> Sugerido por IA
                </>
              ) : (
                <>
                  <Wand2 size={11} /> Distribución automática
                </>
              )}
            </span>
            <span className="badge badge-muted">
              <Users size={11} /> {totalSugerido} participante
              {totalSugerido === 1 ? "" : "s"} considerados
            </span>
            <span className="badge badge-muted">
              {totalAsignados} asignado{totalAsignados === 1 ? "" : "s"}
            </span>
          </div>
          {criterios ? (
            <p className="rounded-xl border border-line/60 bg-black/15 px-3.5 py-2.5 text-xs leading-relaxed text-muted sm:text-sm">
              {criterios}
            </p>
          ) : null}

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-base font-semibold tracking-wide text-cream">
                Ajusta los grupos antes de crear
              </h3>
              <p className="mt-0.5 text-xs text-muted">
                Renombra, cambia el color o mueve integrantes. Nada se guarda
                hasta que confirmes.
              </p>
            </div>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={agregarGrupo}
              disabled={guardando || gruposEdit.length >= 50}
            >
              <Plus size={14} /> Agregar grupo
            </button>
          </div>

          <div className="grid gap-3 lg:grid-cols-2">
            {gruposEdit.map((grupo, indice) => (
              <article
                key={grupo.key}
                className="rounded-xl border border-line/70 bg-black/15 p-3.5"
                style={{ borderColor: `${grupo.color_hex}66` }}
              >
                <div className="flex items-start gap-2">
                  <label className="relative mt-0.5 h-9 w-9 shrink-0 cursor-pointer overflow-hidden rounded-lg border border-line-strong">
                    <span
                      className="pointer-events-none absolute inset-0"
                      style={{ backgroundColor: grupo.color_hex }}
                      aria-hidden="true"
                    />
                    <input
                      type="color"
                      value={grupo.color_hex}
                      onChange={(e) =>
                        actualizarGrupo(grupo.key, {
                          color_hex: e.target.value,
                        })
                      }
                      className="h-full w-full cursor-pointer opacity-0"
                      aria-label={`Color de ${grupo.nombre || `grupo ${indice + 1}`}`}
                      disabled={guardando}
                    />
                  </label>
                  <div className="min-w-0 flex-1">
                    <label
                      className="sr-only"
                      htmlFor={`masivo-grupo-nombre-${grupo.key}`}
                    >
                      Nombre del grupo {indice + 1}
                    </label>
                    <input
                      id={`masivo-grupo-nombre-${grupo.key}`}
                      type="text"
                      className="field-input !py-1.5 !text-sm"
                      value={grupo.nombre}
                      maxLength={120}
                      onChange={(e) =>
                        actualizarGrupo(grupo.key, { nombre: e.target.value })
                      }
                      placeholder={`Grupo ${indice + 1}`}
                      disabled={guardando}
                    />
                    <p className="mt-1 text-[0.68rem] text-cream/45">
                      {grupo.ids_jovenes.length} integrante
                      {grupo.ids_jovenes.length === 1 ? "" : "s"}
                    </p>
                  </div>
                  <button
                    type="button"
                    className="btn btn-ghost btn-icon btn-sm shrink-0 text-red-300 hover:text-red-200"
                    onClick={() => quitarGrupo(grupo.key)}
                    disabled={guardando || gruposEdit.length <= 1}
                    title="Quitar grupo"
                    aria-label={`Quitar grupo ${grupo.nombre || indice + 1}`}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>

                <div className="mt-3 border-t border-line/50 pt-3">
                  {grupo.ids_jovenes.length === 0 ? (
                    <p className="rounded-lg border border-dashed border-line/70 px-3 py-3 text-center text-xs text-muted">
                      Sin integrantes. Mueve jóvenes desde otro grupo o
                      asígnalos en la sección «Sin asignar».
                    </p>
                  ) : (
                    <ul className="space-y-1.5">
                      {grupo.ids_jovenes.map((idJoven) => {
                        const candidato = candidatoPorId.get(idJoven);
                        const nombre =
                          candidato?.nombre ?? `Joven #${idJoven}`;
                        return (
                          <li
                            key={idJoven}
                            className="flex items-center gap-2 rounded-lg border border-line/50 bg-black/20 px-2.5 py-1.5"
                          >
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-xs font-medium text-cream/90">
                                {nombre}
                              </p>
                              {candidato ? (
                                <p className="truncate text-[0.64rem] text-cream/45">
                                  {metaParticipante(candidato)}
                                </p>
                              ) : null}
                            </div>
                            <label className="sr-only" htmlFor={`mover-${grupo.key}-${idJoven}`}>
                              Mover a {nombre} de grupo
                            </label>
                            <select
                              id={`mover-${grupo.key}-${idJoven}`}
                              className="field-select !w-auto max-w-[8.5rem] !py-1 !text-[0.7rem]"
                              value={indice}
                              onChange={(e) =>
                                moverJoven(
                                  idJoven,
                                  e.target.value === ""
                                    ? null
                                    : Number(e.target.value),
                                )
                              }
                              disabled={guardando}
                            >
                              {gruposEdit.map((opcion, idx) => (
                                <option key={opcion.key} value={idx}>
                                  {opcion.nombre.trim() || `Grupo ${idx + 1}`}
                                </option>
                              ))}
                              <option value="">Sin asignar</option>
                            </select>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              </article>
            ))}
          </div>

          <section className="rounded-xl border border-line/70 bg-black/15 p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="flex items-center gap-2 font-display text-sm font-semibold tracking-wide text-cream">
                  <Users size={15} className="text-gold" /> Sin asignar (
                  {sinAsignar.length})
                </h3>
                <p className="mt-0.5 text-xs text-muted">
                  Jóvenes que aún no están en ningún grupo de esta creación.
                  Puedes asignarlos manualmente o dejarlos fuera.
                </p>
              </div>
            </div>
            {sinAsignar.length === 0 ? (
              <p className="mt-3 flex items-center gap-2 rounded-lg border border-emerald-300/25 bg-emerald-300/[0.07] px-3 py-2.5 text-xs text-emerald-100">
                <CircleCheck size={15} className="shrink-0" />
                Todos los jóvenes considerados ya están asignados a un grupo.
              </p>
            ) : (
              <ul className="mt-3 grid gap-1.5 sm:grid-cols-2">
                {sinAsignar.map((candidato) => (
                  <li
                    key={candidato.id}
                    className="flex items-center gap-2 rounded-lg border border-line/50 bg-black/20 px-2.5 py-1.5"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-medium text-cream/90">
                        {candidato.nombre}
                      </p>
                      <p className="truncate text-[0.64rem] text-cream/45">
                        {metaParticipante(candidato)}
                      </p>
                    </div>
                    <label className="sr-only" htmlFor={`asignar-${candidato.id}`}>
                      Asignar a {candidato.nombre} a un grupo
                    </label>
                    <select
                      id={`asignar-${candidato.id}`}
                      className="field-select !w-auto max-w-[8.5rem] !py-1 !text-[0.7rem]"
                      value=""
                      onChange={(e) => {
                        if (e.target.value === "") return;
                        moverJoven(candidato.id, Number(e.target.value));
                      }}
                      disabled={guardando}
                    >
                      <option value="">Asignar a...</option>
                      {gruposEdit.map((grupo, idx) => (
                        <option key={grupo.key} value={idx}>
                          {grupo.nombre.trim() || `Grupo ${idx + 1}`}
                        </option>
                      ))}
                    </select>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {errorGuardar ? (
            <p
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-red-400/35 bg-red-400/10 px-3.5 py-3 text-sm leading-relaxed text-red-200"
            >
              <CircleAlert size={16} className="mt-0.5 shrink-0" />
              <span>{errorGuardar}</span>
            </p>
          ) : null}

          <p className="text-[0.7rem] leading-relaxed text-cream/45">
            <X size={11} className="mr-1 inline align-[-2px]" />
            Los jóvenes que dejes sin asignar no se modificarán. Los grupos y
            asignaciones se crearán juntos en una sola operación.
          </p>
        </div>
      )}
    </Modal>
  );
}
