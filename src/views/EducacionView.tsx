import React, { useMemo, useState } from 'react';
import {
  AMANO_BTN_PRIMARY,
  AMANO_BTN_SECONDARY,
  AMANO_CARD_CLASS,
  AMANO_INPUT_CLASS,
  AMANO_SUBCARD_CLASS,
  EmptyState,
  MetricHighlightCard,
  PageHeader,
  SegmentedTabs,
} from '../components/ui/DesignSystem';
import {
  IconBuscar,
  IconCalculadora,
  IconCheckCirculo,
  IconEliminar,
  IconEnlaceExterno,
  IconMas,
  IconReiniciar,
  IconUbicacion,
  IconUniversidades,
} from '../components/brand/AManoIcons';
import {
  UNIVERSIDADES_VENEZUELA,
  PASOS_OPSU_INGRESO,
  UniversidadVE,
} from '../data/educacionData';

interface MateriaNota {
  id: string;
  nombre: string;
  nota: string;
  creditos: string;
}

const KEY_MATERIAS = 'vx_educacion_materias_v1';

const MATERIAS_INICIALES: MateriaNota[] = [
  { id: 'm1', nombre: 'Matemática I', nota: '16', creditos: '4' },
  { id: 'm2', nombre: 'Lenguaje y Comunicación', nota: '18', creditos: '3' },
  { id: 'm3', nombre: 'Introducción a la Especialidad', nota: '17', creditos: '3' },
];

function leerMaterias(): MateriaNota[] {
  try {
    const raw = window.localStorage.getItem(KEY_MATERIAS);
    if (!raw) return MATERIAS_INICIALES;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : MATERIAS_INICIALES;
  } catch {
    return MATERIAS_INICIALES;
  }
}

export const EducacionView: React.FC = () => {
  const [tab, setTab] = useState<'universidades' | 'promedio'>('universidades');
  const [busqueda, setBusqueda] = useState('');
  const [filtroTipo, setFiltroTipo] = useState<'Todas' | UniversidadVE['tipo']>('Todas');

  // Calculadora de promedio ponderado
  const [escalaMax, setEscalaMax] = useState<20 | 10 | 5>(20);
  const [materias, setMaterias] = useState<MateriaNota[]>(() => leerMaterias());
  const [metaPromedio, setMetaPromedio] = useState('16');
  const [creditosProximos, setCreditosProximos] = useState('4');

  const persistirMaterias = (lista: MateriaNota[]) => {
    setMaterias(lista);
    try {
      window.localStorage.setItem(KEY_MATERIAS, JSON.stringify(lista));
    } catch {
      // ignorar
    }
  };

  const agregarMateria = () => {
    persistirMaterias([
      ...materias,
      { id: `m-${Date.now()}`, nombre: '', nota: '', creditos: '3' },
    ]);
  };

  const actualizarMateria = (id: string, campo: keyof MateriaNota, valor: string) => {
    persistirMaterias(materias.map((m) => (m.id === id ? { ...m, [campo]: valor } : m)));
  };

  const eliminarMateria = (id: string) => {
    if (materias.length <= 1) return;
    persistirMaterias(materias.filter((m) => m.id !== id));
  };

  const universidadesFiltradas = useMemo(() => {
    const q = busqueda.toLowerCase().trim();
    return UNIVERSIDADES_VENEZUELA.filter((u) => {
      if (filtroTipo !== 'Todas' && u.tipo !== filtroTipo) return false;
      if (!q) return true;
      return (
        u.siglas.toLowerCase().includes(q) ||
        u.nombre.toLowerCase().includes(q) ||
        u.estado.toLowerCase().includes(q) ||
        u.ciudad.toLowerCase().includes(q) ||
        u.areasPrincipales.some((a) => a.toLowerCase().includes(q))
      );
    });
  }, [busqueda, filtroTipo]);

  const resumenAcademico = useMemo(() => {
    let sumaPonderada = 0;
    let totalCreditos = 0;
    let sumaSimple = 0;
    let validas = 0;

    materias.forEach((m) => {
      const n = parseFloat(m.nota.replace(',', '.'));
      const c = parseFloat(m.creditos.replace(',', '.'));
      if (!Number.isNaN(n) && n >= 0 && n <= escalaMax && !Number.isNaN(c) && c > 0) {
        sumaPonderada += n * c;
        totalCreditos += c;
        sumaSimple += n;
        validas += 1;
      }
    });

    const ponderado = totalCreditos > 0 ? sumaPonderada / totalCreditos : 0;
    const simple = validas > 0 ? sumaSimple / validas : 0;
    const porcentaje = escalaMax > 0 ? (ponderado / escalaMax) * 100 : 0;
    const equiv20 = (porcentaje / 100) * 20;
    const equivGpa4 = (porcentaje / 100) * 4;

    const meta = parseFloat(metaPromedio.replace(',', '.')) || 0;
    const ucProx = parseFloat(creditosProximos.replace(',', '.')) || 0;
    let notaNecesaria: number | null = null;
    if (meta > 0 && ucProx > 0 && totalCreditos > 0) {
      notaNecesaria = (meta * (totalCreditos + ucProx) - sumaPonderada) / ucProx;
    }

    return {
      ponderado,
      simple,
      totalCreditos,
      validas,
      equiv20,
      equivGpa4,
      notaNecesaria,
    };
  }, [materias, escalaMax, metaPromedio, creditosProximos]);

  return (
    <div className="space-y-5 max-w-6xl mx-auto">
      <PageHeader
        titulo="Educación: Universidades y Calculadora de Promedio"
        descripcion="Explora universidades públicas y privadas de Venezuela por estado o carrera, revisa los pasos del ingreso OPSU y calcula tu índice académico ponderado."
        herramientaId="org-educacion"
        estadisticas={[
          { valor: UNIVERSIDADES_VENEZUELA.length, etiqueta: 'universidades', acento: true },
          { valor: PASOS_OPSU_INGRESO.length, etiqueta: 'pasos SNI-OPSU' },
          { valor: '0–20 / 0–10 / 0–5', etiqueta: 'escalas de índice' },
        ]}
      />

      <SegmentedTabs
        ariaLabel="Secciones de educación"
        activeId={tab}
        onChange={setTab}
        items={[
          {
            id: 'universidades',
            label: 'Universidades',
            icono: IconUniversidades,
            badge: UNIVERSIDADES_VENEZUELA.length,
          },
          { id: 'promedio', label: 'Calculadora de Promedio / Índice', icono: IconCalculadora },
        ]}
      />

      {tab === 'universidades' && (
        <div className="space-y-5">
          {/* Buscador y filtros */}
          <section className={`${AMANO_CARD_CLASS} p-4 sm:p-5 space-y-4`}>
            <div className="flex flex-col lg:flex-row gap-3 lg:items-center lg:justify-between">
              <div className="relative flex-1 max-w-md">
                <IconBuscar className="w-4 h-4 text-[#5C6E5F] dark:text-[#A3B09A] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={busqueda}
                  onChange={(e) => setBusqueda(e.target.value)}
                  placeholder="Buscar por siglas (UCV, ULA), estado o carrera (Medicina, Informática)..."
                  className={`${AMANO_INPUT_CLASS} pl-10`}
                />
              </div>

              <SegmentedTabs
                ariaLabel="Filtrar tipo de universidad"
                activeId={filtroTipo}
                onChange={setFiltroTipo}
                items={[
                  { id: 'Todas', label: 'Todas' },
                  { id: 'Pública Autónoma', label: 'Pública Autónoma' },
                  { id: 'Pública Experimental', label: 'Pública Experimental' },
                  { id: 'Privada', label: 'Privada' },
                ]}
              />
            </div>

            {universidadesFiltradas.length === 0 ? (
              <EmptyState
                compacto
                titulo="No se encontraron universidades"
                descripcion="Intenta con otras siglas, carrera o cambia el tipo de institución."
                etiquetaAccion="Limpiar filtros"
                onAccion={() => {
                  setBusqueda('');
                  setFiltroTipo('Todas');
                }}
              />
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {universidadesFiltradas.map((u) => (
                  <article
                    key={u.id}
                    className={`${AMANO_SUBCARD_CLASS} p-4 hover:border-[#718653] dark:hover:border-[#B7C77A] transition flex flex-col justify-between gap-3`}
                  >
                    <div className="space-y-1.5">
                      <h3 className="text-base font-black text-[#173F46] dark:text-[#9FD0D6] leading-snug">
                        {u.siglas} · {u.nombre}
                      </h3>
                      <p className="text-xs text-[#5C6E5F] dark:text-[#A3B09A] flex items-center gap-1.5">
                        <IconUbicacion className="w-3.5 h-3.5 shrink-0 text-[#718653] dark:text-[#B7C77A]" />
                        <span>
                          {u.estado} ({u.ciudad}) ·{' '}
                          <strong className="text-[#263B2B] dark:text-[#F5F1E5]">{u.tipo}</strong>
                        </span>
                      </p>
                      <p className="text-xs text-[#3E5343] dark:text-[#D7D2C2]">
                        <strong>Ingreso:</strong> {u.ingreso}
                      </p>
                      <p className="text-xs text-[#5C6E5F] dark:text-[#A3B09A]">
                        <strong>Áreas destacadas:</strong> {u.areasPrincipales.join(' · ')}
                      </p>
                    </div>

                    <div className="pt-2 border-t border-[#E2DDD0]/70 dark:border-[#2F4736] flex justify-end">
                      <a
                        href={u.web}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`${AMANO_BTN_SECONDARY} min-h-[38px] px-3 py-1.5 text-xs`}
                      >
                        <span>Sitio oficial</span>
                        <IconEnlaceExterno className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>

          {/* Guía rápida OPSU SNI */}
          <section className={`${AMANO_CARD_CLASS} p-5 space-y-3`}>
            <h2 className="text-base font-black text-[#263B2B] dark:text-[#F5F1E5]">
              Pasos clave para el ingreso universitario (SNI – OPSU)
            </h2>
            <ol className="space-y-2">
              {PASOS_OPSU_INGRESO.map((paso, idx) => (
                <li
                  key={idx}
                  className="text-xs sm:text-sm text-[#3E5343] dark:text-[#D7D2C2] flex items-start gap-2.5"
                >
                  <IconCheckCirculo className="w-4 h-4 text-[#556B3A] dark:text-[#B7C77A] shrink-0 mt-0.5" />
                  <span>
                    <strong className="text-[#173F46] dark:text-[#B7C77A] tabular-nums">
                      {idx + 1}.
                    </strong>{' '}
                    {paso}
                  </span>
                </li>
              ))}
            </ol>
          </section>
        </div>
      )}

      {tab === 'promedio' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Tabla editable de materias */}
          <section className={`lg:col-span-8 ${AMANO_CARD_CLASS} p-4 sm:p-5 space-y-4`}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-black text-[#263B2B] dark:text-[#F5F1E5]">
                  Tus materias y unidades de crédito (UC)
                </h2>
                <p className="text-xs text-[#5C6E5F] dark:text-[#A3B09A]">
                  Se guarda automáticamente en este dispositivo.
                </p>
              </div>

              <div className="inline-flex p-1 bg-[#F5F1E5] dark:bg-[#213326] rounded-xl gap-1">
                {([20, 10, 5] as const).map((esc) => (
                  <button
                    key={esc}
                    type="button"
                    onClick={() => setEscalaMax(esc)}
                    className={`min-h-[36px] px-3 rounded-lg text-xs font-bold tabular-nums transition ${
                      escalaMax === esc
                        ? 'bg-[#173F46] dark:bg-[#B7C77A] text-[#F5F1E5] dark:text-[#111B14] shadow-xs'
                        : 'text-[#3E5343] dark:text-[#D7D2C2]'
                    }`}
                  >
                    Escala 0–{esc}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              {materias.map((m, idx) => (
                <div key={m.id} className="grid grid-cols-12 gap-2 items-center">
                  <input
                    type="text"
                    value={m.nombre}
                    onChange={(e) => actualizarMateria(m.id, 'nombre', e.target.value)}
                    placeholder={`Materia ${idx + 1}`}
                    className={`col-span-6 ${AMANO_INPUT_CLASS}`}
                  />
                  <input
                    type="text"
                    inputMode="decimal"
                    value={m.nota}
                    onChange={(e) => actualizarMateria(m.id, 'nota', e.target.value)}
                    placeholder={`Nota (0–${escalaMax})`}
                    aria-label="Nota"
                    className={`col-span-3 ${AMANO_INPUT_CLASS} tabular-nums`}
                  />
                  <input
                    type="text"
                    inputMode="decimal"
                    value={m.creditos}
                    onChange={(e) => actualizarMateria(m.id, 'creditos', e.target.value)}
                    placeholder="UC"
                    aria-label="Unidades de crédito"
                    className={`col-span-2 ${AMANO_INPUT_CLASS} px-2.5 tabular-nums`}
                  />
                  <button
                    type="button"
                    onClick={() => eliminarMateria(m.id)}
                    disabled={materias.length <= 1}
                    className="col-span-1 min-h-[44px] rounded-xl text-[#5C6E5F] dark:text-[#A3B09A] hover:text-[#9E3B33] dark:hover:text-[#EB8B83] hover:bg-[#9E3B33]/10 disabled:opacity-30 flex items-center justify-center transition"
                    aria-label="Eliminar materia"
                  >
                    <IconEliminar className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#E2DDD0]/70 dark:border-[#2F4736]">
              <button type="button" onClick={agregarMateria} className={AMANO_BTN_PRIMARY}>
                <IconMas className="w-4 h-4 amano-icon-on-accent" />
                <span>Agregar materia</span>
              </button>

              <button
                type="button"
                onClick={() => persistirMaterias(MATERIAS_INICIALES)}
                className={AMANO_BTN_SECONDARY}
              >
                <IconReiniciar className="w-3.5 h-3.5" />
                <span>Restablecer ejemplo</span>
              </button>
            </div>
          </section>

          {/* Resultados y simulador de meta */}
          <section className="lg:col-span-4 space-y-4">
            <MetricHighlightCard
              tono="petroleo"
              etiqueta="Índice / Promedio Ponderado"
              valor={
                <span className="text-4xl font-black text-[#F5F1E5] tabular-nums">
                  {resumenAcademico.ponderado.toFixed(2)}
                  <span className="text-base font-normal text-[#D7D2C2]"> / {escalaMax}</span>
                </span>
              }
              detalle={
                <span className="tabular-nums text-[#D7D2C2]">
                  {resumenAcademico.validas} materias · {resumenAcademico.totalCreditos} UC totales
                </span>
              }
            />

            <div className={`${AMANO_CARD_CLASS} p-5 space-y-4`}>
              <div className="divide-y divide-[#E2DDD0]/70 dark:divide-[#2F4736] text-xs sm:text-sm">
                <div className="py-2 flex justify-between">
                  <span className="text-[#3E5343] dark:text-[#D7D2C2]">Promedio simple</span>
                  <span className="font-black text-[#263B2B] dark:text-[#F5F1E5] tabular-nums">
                    {resumenAcademico.simple.toFixed(2)} / {escalaMax}
                  </span>
                </div>
                <div className="py-2 flex justify-between">
                  <span className="text-[#3E5343] dark:text-[#D7D2C2]">Equivalente escala 0–20</span>
                  <span className="font-black text-[#263B2B] dark:text-[#F5F1E5] tabular-nums">
                    {resumenAcademico.equiv20.toFixed(2)} pts
                  </span>
                </div>
                <div className="py-2 flex justify-between">
                  <span className="text-[#3E5343] dark:text-[#D7D2C2]">Equivalente GPA (0–4.0)</span>
                  <span className="font-black text-[#263B2B] dark:text-[#F5F1E5] tabular-nums">
                    {resumenAcademico.equivGpa4.toFixed(2)}
                  </span>
                </div>
              </div>

              {/* Simulador: ¿Qué nota necesito? */}
              <div className="pt-3 border-t border-[#E2DDD0]/70 dark:border-[#2F4736] space-y-3">
                <h3 className="text-xs font-black text-[#173F46] dark:text-[#B7C77A]">
                  ¿Qué nota necesito en la próxima materia?
                </h3>
                <div className="grid grid-cols-2 gap-2">
                  <label className="space-y-1 text-[11px] font-bold text-[#5C6E5F] dark:text-[#A3B09A]">
                    <span>Meta deseada</span>
                    <input
                      type="text"
                      inputMode="decimal"
                      value={metaPromedio}
                      onChange={(e) => setMetaPromedio(e.target.value)}
                      className="w-full min-h-[40px] px-2.5 rounded-lg border border-[#E2DDD0] dark:border-[#2F4736] bg-[#F5F1E5] dark:bg-[#111B14] text-xs font-bold text-[#263B2B] dark:text-[#F5F1E5] tabular-nums"
                    />
                  </label>
                  <label className="space-y-1 text-[11px] font-bold text-[#5C6E5F] dark:text-[#A3B09A]">
                    <span>UC de la materia</span>
                    <input
                      type="text"
                      inputMode="decimal"
                      value={creditosProximos}
                      onChange={(e) => setCreditosProximos(e.target.value)}
                      className="w-full min-h-[40px] px-2.5 rounded-lg border border-[#E2DDD0] dark:border-[#2F4736] bg-[#F5F1E5] dark:bg-[#111B14] text-xs font-bold text-[#263B2B] dark:text-[#F5F1E5] tabular-nums"
                    />
                  </label>
                </div>

                {resumenAcademico.notaNecesaria !== null && (
                  <div
                    className={`${AMANO_SUBCARD_CLASS} p-3 text-xs text-[#3E5343] dark:text-[#D7D2C2] tabular-nums`}
                  >
                    {resumenAcademico.notaNecesaria > escalaMax ? (
                      <span>
                        Necesitarías <strong>{resumenAcademico.notaNecesaria.toFixed(2)}</strong>{' '}
                        (supera la escala máxima de {escalaMax}; requerirás varias materias altas).
                      </span>
                    ) : resumenAcademico.notaNecesaria <= 0 ? (
                      <span>¡Ya superas esa meta incluso con nota mínima aprobatoria!</span>
                    ) : (
                      <span>
                        Necesitas sacar al menos{' '}
                        <strong className="text-[#173F46] dark:text-[#B7C77A] text-sm">
                          {resumenAcademico.notaNecesaria.toFixed(2)} / {escalaMax}
                        </strong>{' '}
                        para alcanzar {metaPromedio}.
                      </span>
                    )}
                  </div>
                )}
              </div>
            </div>
          </section>
        </div>
      )}
    </div>
  );
};
