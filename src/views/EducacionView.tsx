import React, { useMemo, useState } from 'react';
import {
  GraduationCap,
  Calculator,
  Search,
  ExternalLink,
  Plus,
  Trash2,
  RotateCcw,
  Star,
  CheckCircle2,
  MapPin,
} from 'lucide-react';
import { PageHeader } from '../components/ui/DesignSystem';
import {
  UNIVERSIDADES_VENEZUELA,
  PASOS_OPSU_INGRESO,
  UniversidadVE,
} from '../data/educacionData';
import { useFavoritos } from '../hooks/useFavoritos';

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

  const { estaGuardado, toggle: toggleFavorito } = useFavoritos();
  const favId = 'herr:educacion';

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

    // Nota necesaria para alcanzar la meta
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
        accion={
          <button
            type="button"
            onClick={() =>
              toggleFavorito({
                id: favId,
                tipo: 'herramienta',
                titulo: 'Universidades y Promedio VE',
                subtitulo: 'Directorio universitario, OPSU e índice académico',
                rutaHash: '#educacion',
              })
            }
            className={`min-h-[44px] px-3.5 py-2 rounded-xl border text-xs font-semibold transition inline-flex items-center gap-2 whitespace-nowrap shrink-0 ${
              estaGuardado(favId)
                ? 'bg-amber-50 border-amber-200 text-amber-800'
                : 'bg-white border-slate-200 text-slate-700 hover:border-[#00277A] hover:text-[#00277A]'
            }`}
          >
            <Star className={`w-4 h-4 ${estaGuardado(favId) ? 'fill-amber-500 text-amber-500' : ''}`} />
            <span>{estaGuardado(favId) ? 'Guardado' : 'Guardar acceso'}</span>
          </button>
        }
      />

      {/* Pestañas */}
      <div className="inline-flex flex-wrap p-1 bg-slate-200/70 rounded-xl gap-1">
        <button
          type="button"
          onClick={() => setTab('universidades')}
          className={`min-h-[44px] px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition inline-flex items-center gap-2 whitespace-nowrap ${
            tab === 'universidades' ? 'bg-white text-[#00277A] shadow-xs' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <GraduationCap className="w-4 h-4" />
          <span>Universidades ({UNIVERSIDADES_VENEZUELA.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setTab('promedio')}
          className={`min-h-[44px] px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition inline-flex items-center gap-2 whitespace-nowrap ${
            tab === 'promedio' ? 'bg-white text-[#00277A] shadow-xs' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Calculator className="w-4 h-4" />
          <span>Calculadora de Promedio / Índice</span>
        </button>
      </div>

      {tab === 'universidades' && (
        <div className="space-y-5">
          {/* Buscador y filtros */}
          <section className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-4">
            <div className="flex flex-col lg:flex-row gap-3 lg:items-center lg:justify-between">
              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={busqueda}
                  onChange={(e) => setBusqueda(e.target.value)}
                  placeholder="Buscar por siglas (UCV, ULA), estado o carrera (Medicina, Informática)..."
                  className="w-full min-h-[44px] pl-9 pr-3 rounded-xl border border-slate-300 text-sm"
                />
              </div>

              <div className="flex flex-wrap gap-1">
                {(['Todas', 'Pública Autónoma', 'Pública Experimental', 'Privada'] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setFiltroTipo(t)}
                    className={`min-h-[38px] px-3 rounded-lg text-xs font-semibold transition ${
                      filtroTipo === t
                        ? 'bg-[#00277A] text-white'
                        : 'bg-slate-100 text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {universidadesFiltradas.map((u) => (
                <article
                  key={u.id}
                  className="p-4 rounded-xl border border-slate-200 hover:border-[#00277A]/50 transition flex flex-col justify-between gap-3"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-baseline justify-between gap-2">
                      <h3 className="font-marmelad text-base font-bold text-[#00277A]">
                        {u.siglas} · {u.nombre}
                      </h3>
                    </div>
                    <p className="text-xs text-slate-500 flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span>
                        {u.estado} ({u.ciudad}) · <strong className="text-slate-700">{u.tipo}</strong>
                      </span>
                    </p>
                    <p className="text-xs text-slate-600">
                      <strong>Ingreso:</strong> {u.ingreso}
                    </p>
                    <p className="text-xs text-slate-500">
                      <strong>Áreas destacadas:</strong> {u.areasPrincipales.join(' · ')}
                    </p>
                  </div>

                  <div className="pt-2 border-t border-slate-100 flex justify-end">
                    <a
                      href={u.web}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-h-[38px] px-3 rounded-lg bg-slate-100 hover:bg-[#00277A] text-[#00277A] hover:text-white text-xs font-semibold inline-flex items-center gap-1.5 transition"
                    >
                      <span>Sitio oficial</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </article>
              ))}
            </div>
          </section>

          {/* Guía rápida OPSU SNI */}
          <section className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
            <h2 className="font-marmelad text-base font-bold text-[#00277A]">
              Pasos clave para el ingreso universitario (SNI – OPSU)
            </h2>
            <ol className="space-y-2">
              {PASOS_OPSU_INGRESO.map((paso, idx) => (
                <li key={idx} className="text-xs sm:text-sm text-slate-700 flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>
                    <strong className="text-[#00277A] tabular-nums">{idx + 1}.</strong> {paso}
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
          <section className="lg:col-span-8 bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-bold text-[#00277A]">Tus materias y unidades de crédito (UC)</h2>
                <p className="text-xs text-slate-500">Se guarda automáticamente en este dispositivo.</p>
              </div>

              <div className="inline-flex p-1 bg-slate-100 rounded-xl gap-1">
                {([20, 10, 5] as const).map((esc) => (
                  <button
                    key={esc}
                    type="button"
                    onClick={() => setEscalaMax(esc)}
                    className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold tabular-nums transition ${
                      escalaMax === esc ? 'bg-white text-[#00277A] shadow-2xs' : 'text-slate-600'
                    }`}
                  >
                    Escala 0–{esc}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              {materias.map((m, idx) => (
                <div
                  key={m.id}
                  className="grid grid-cols-12 gap-2 items-center"
                >
                  <input
                    type="text"
                    value={m.nombre}
                    onChange={(e) => actualizarMateria(m.id, 'nombre', e.target.value)}
                    placeholder={`Materia ${idx + 1}`}
                    className="col-span-6 sm:col-span-6 min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm"
                  />
                  <input
                    type="text"
                    inputMode="decimal"
                    value={m.nota}
                    onChange={(e) => actualizarMateria(m.id, 'nota', e.target.value)}
                    placeholder={`Nota (0–${escalaMax})`}
                    aria-label="Nota"
                    className="col-span-3 sm:col-span-3 min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm tabular-nums"
                  />
                  <input
                    type="text"
                    inputMode="decimal"
                    value={m.creditos}
                    onChange={(e) => actualizarMateria(m.id, 'creditos', e.target.value)}
                    placeholder="UC"
                    aria-label="Unidades de crédito"
                    className="col-span-2 sm:col-span-2 min-h-[44px] px-2.5 rounded-xl border border-slate-300 text-sm tabular-nums"
                  />
                  <button
                    type="button"
                    onClick={() => eliminarMateria(m.id)}
                    disabled={materias.length <= 1}
                    className="col-span-1 min-h-[44px] rounded-xl text-slate-400 hover:text-red-600 hover:bg-red-50 disabled:opacity-30 flex items-center justify-center transition"
                    aria-label="Eliminar materia"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={agregarMateria}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-[#00277A] hover:bg-[#001d5c] text-white text-xs font-semibold inline-flex items-center gap-2 transition"
              >
                <Plus className="w-4 h-4" />
                <span>Agregar materia</span>
              </button>

              <button
                type="button"
                onClick={() => persistirMaterias(MATERIAS_INICIALES)}
                className="min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 hover:border-slate-300 text-xs font-semibold text-slate-600 inline-flex items-center gap-1.5 transition"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Restablecer ejemplo</span>
              </button>
            </div>
          </section>

          {/* Resultados y simulador de meta */}
          <section className="lg:col-span-4 bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
            <div className="pb-3 border-b border-slate-100">
              <p className="text-xs text-slate-500">Índice / Promedio Ponderado</p>
              <div className="font-marmelad text-4xl font-bold text-[#00277A] mt-1 tabular-nums">
                {resumenAcademico.ponderado.toFixed(2)}
                <span className="text-base font-normal text-slate-400"> / {escalaMax}</span>
              </div>
              <p className="text-xs text-slate-500 mt-1 tabular-nums">
                {resumenAcademico.validas} materias · {resumenAcademico.totalCreditos} UC totales
              </p>
            </div>

            <div className="divide-y divide-slate-100 text-xs sm:text-sm">
              <div className="py-2 flex justify-between">
                <span className="text-slate-600">Promedio simple</span>
                <span className="font-bold text-slate-900 tabular-nums">
                  {resumenAcademico.simple.toFixed(2)} / {escalaMax}
                </span>
              </div>
              <div className="py-2 flex justify-between">
                <span className="text-slate-600">Equivalente escala 0–20</span>
                <span className="font-bold text-slate-900 tabular-nums">
                  {resumenAcademico.equiv20.toFixed(2)} pts
                </span>
              </div>
              <div className="py-2 flex justify-between">
                <span className="text-slate-600">Equivalente GPA (0–4.0)</span>
                <span className="font-bold text-slate-900 tabular-nums">
                  {resumenAcademico.equivGpa4.toFixed(2)}
                </span>
              </div>
            </div>

            {/* Simulador: ¿Qué nota necesito? */}
            <div className="pt-3 border-t border-slate-100 space-y-3">
              <h3 className="text-xs font-bold text-[#00277A]">¿Qué nota necesito en la próxima materia?</h3>
              <div className="grid grid-cols-2 gap-2">
                <label className="space-y-1 text-[11px] text-slate-600">
                  <span>Meta deseada</span>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={metaPromedio}
                    onChange={(e) => setMetaPromedio(e.target.value)}
                    className="w-full min-h-[40px] px-2.5 rounded-lg border border-slate-300 text-xs tabular-nums"
                  />
                </label>
                <label className="space-y-1 text-[11px] text-slate-600">
                  <span>UC de la materia</span>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={creditosProximos}
                    onChange={(e) => setCreditosProximos(e.target.value)}
                    className="w-full min-h-[40px] px-2.5 rounded-lg border border-slate-300 text-xs tabular-nums"
                  />
                </label>
              </div>

              {resumenAcademico.notaNecesaria !== null && (
                <div className="p-3 rounded-xl bg-slate-50 text-xs text-slate-700 tabular-nums">
                  {resumenAcademico.notaNecesaria > escalaMax ? (
                    <span>
                      Necesitarías <strong>{resumenAcademico.notaNecesaria.toFixed(2)}</strong> (supera la escala máxima de {escalaMax}; requerirás varias materias altas).
                    </span>
                  ) : resumenAcademico.notaNecesaria <= 0 ? (
                    <span>¡Ya superas esa meta incluso con nota mínima aprobatoria!</span>
                  ) : (
                    <span>
                      Necesitas sacar al menos <strong className="text-[#00277A] text-sm">{resumenAcademico.notaNecesaria.toFixed(2)} / {escalaMax}</strong> para alcanzar {metaPromedio}.
                    </span>
                  )}
                </div>
              )}
            </div>
          </section>
        </div>
      )}
    </div>
  );
};
