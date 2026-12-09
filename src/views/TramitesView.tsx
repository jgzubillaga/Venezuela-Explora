import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckSquare,
  Square,
  ExternalLink,
  Search,
  Star,
  RotateCcw,
  FileCheck2,
  Clock,
  DollarSign,
  Info,
} from 'lucide-react';
import { PageHeader } from '../components/ui/DesignSystem';
import { TRAMITES_VENEZUELA, TramiteVenezolano } from '../data/tramitesData';
import {
  obtenerChecklistsTramites,
  guardarChecklistsTramites,
  obtenerTasasOffline,
  guardarTasasOffline,
} from '../services/favoritosService';
import { useFavoritos } from '../hooks/useFavoritos';

type FiltroOrganismo = 'TODOS' | TramiteVenezolano['organismo'];

export const TramitesView: React.FC = () => {
  const [organismo, setOrganismo] = useState<FiltroOrganismo>('TODOS');
  const [busqueda, setBusqueda] = useState('');
  const [tramiteActivoId, setTramiteActivoId] = useState<string>(TRAMITES_VENEZUELA[0].id);
  const [checklists, setChecklists] = useState<Record<string, string[]>>(() =>
    obtenerChecklistsTramites()
  );
  const [tasaUsdBcv, setTasaUsdBcv] = useState<number | null>(() => {
    const cached = obtenerTasasOffline();
    return cached?.usdBcv ?? null;
  });
  const [fechaTasa, setFechaTasa] = useState<string>(() => {
    const cached = obtenerTasasOffline();
    return cached?.fechaActualizacion || '';
  });

  const { estaGuardado, toggle } = useFavoritos();

  // Sincronizar trámite seleccionado desde el hash (#tramites?id=saime-pasaporte)
  useEffect(() => {
    const hash = window.location.hash;
    if (hash.startsWith('#tramites?')) {
      const params = new URLSearchParams(hash.split('?')[1]);
      const id = params.get('id');
      if (id && TRAMITES_VENEZUELA.some((t) => t.id === id)) {
        setTramiteActivoId(id);
      }
    }
  }, []);

  // Obtener tasa BCV en vivo para convertir costos referenciales a Bs.
  useEffect(() => {
    let cancelado = false;
    fetch('/api/servicios/bcv')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (cancelado || !data) return;
        const usd = Number(data?.tasas?.USD || data?.usd || 0);
        const eur = Number(data?.tasas?.EUR || data?.eur || 0);
        if (usd > 0) {
          setTasaUsdBcv(usd);
          const fecha = data.fecha_efectiva || new Date().toLocaleDateString('es-VE');
          setFechaTasa(fecha);
          const prev = obtenerTasasOffline();
          guardarTasasOffline({
            usdBcv: usd,
            eurBcv: eur > 0 ? eur : prev?.eurBcv || usd * 1.08,
            usdtP2p: prev?.usdtP2p || usd,
            fechaActualizacion: fecha,
            fuenteBcv: data.fuente || 'BCV Oficial',
          });
        }
      })
      .catch(() => {
        // Conserva tasa en caché si no hay conexión
      });
    return () => {
      cancelado = true;
    };
  }, []);

  const tramitesFiltrados = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    return TRAMITES_VENEZUELA.filter((t) => {
      if (organismo !== 'TODOS' && t.organismo !== organismo) return false;
      if (!q) return true;
      return (
        t.titulo.toLowerCase().includes(q) ||
        t.organismo.toLowerCase().includes(q) ||
        t.resumen.toLowerCase().includes(q) ||
        t.recaudos.some((r) => r.texto.toLowerCase().includes(q))
      );
    });
  }, [organismo, busqueda]);

  const tramiteActivo = useMemo(
    () =>
      tramitesFiltrados.find((t) => t.id === tramiteActivoId) ||
      tramitesFiltrados[0] ||
      TRAMITES_VENEZUELA[0],
    [tramitesFiltrados, tramiteActivoId]
  );

  const marcadosActuales = checklists[tramiteActivo.id] || [];
  const totalRecaudos = tramiteActivo.recaudos.length;
  const porcentajeListo = Math.round((marcadosActuales.length / Math.max(1, totalRecaudos)) * 100);

  const alternarRecaudo = (tramiteId: string, recaudoId: string) => {
    setChecklists((prev) => {
      const lista = prev[tramiteId] || [];
      const siguiente = lista.includes(recaudoId)
        ? lista.filter((x) => x !== recaudoId)
        : [...lista, recaudoId];
      const nuevo = { ...prev, [tramiteId]: siguiente };
      guardarChecklistsTramites(nuevo);
      return nuevo;
    });
  };

  const reiniciarChecklist = (tramiteId: string) => {
    setChecklists((prev) => {
      const nuevo = { ...prev, [tramiteId]: [] };
      guardarChecklistsTramites(nuevo);
      return nuevo;
    });
  };

  const organismos: FiltroOrganismo[] = ['TODOS', 'SAIME', 'INTT', 'MPPRE', 'SAREN', 'IVSS'];
  const favId = `tramite-${tramiteActivo.id}`;
  const guardado = estaGuardado(favId);

  return (
    <div className="space-y-6">
      <PageHeader
        titulo="Guía de Trámites Venezolanos"
        descripcion="Recaudos verificados, checklist interactivo guardado en tu dispositivo, costos estimados en Bs. a tasa BCV y enlaces a portales oficiales."
        herramientaId="org-tramites"
      />

      {/* Filtros y buscador */}
      <section className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {organismos.map((org) => (
              <button
                key={org}
                type="button"
                onClick={() => setOrganismo(org)}
                className={`min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-semibold transition whitespace-nowrap ${
                  organismo === org
                    ? 'bg-[#00277A] text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {org === 'TODOS' ? 'Todos los entes' : org}
              </button>
            ))}
          </div>

          <div className="relative w-full md:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              placeholder="Buscar pasaporte, licencia, apostilla..."
              className="w-full min-h-[42px] pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-xs sm:text-sm text-slate-800 placeholder:text-slate-400 focus:border-[#00277A] focus:ring-2 focus:ring-[#00277A]/15"
            />
          </div>
        </div>
      </section>

      {/* Layout principal: lista izquierda + ficha interactiva derecha */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 space-y-2">
          {tramitesFiltrados.map((t) => {
            const activos = (checklists[t.id] || []).length;
            const seleccionado = t.id === tramiteActivo.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTramiteActivoId(t.id)}
                className={`w-full p-4 rounded-2xl border text-left transition space-y-1.5 ${
                  seleccionado
                    ? 'bg-[#00277A] text-white border-[#00277A]'
                    : 'bg-white text-slate-900 border-slate-200 hover:border-[#00277A]'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span className={seleccionado ? 'text-[#F8D800] font-semibold' : 'text-[#0050B8] font-semibold'}>
                    {t.organismo} · {t.costoReferencialUsd ? `~USD ${t.costoReferencialUsd}` : 'Gratuito'}
                  </span>
                  <span className={`font-mono tabular-nums ${seleccionado ? 'text-white/85' : 'text-slate-500'}`}>
                    {activos}/{t.recaudos.length} listos
                  </span>
                </div>
                <div className="text-sm font-bold leading-snug">{t.titulo}</div>
                <p className={`text-xs line-clamp-2 ${seleccionado ? 'text-white/80' : 'text-slate-500'}`}>
                  {t.resumen}
                </p>
              </button>
            );
          })}
        </div>

        {/* Ficha detallada con checklist */}
        <article className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 pb-4 border-b border-slate-100">
            <div className="space-y-1">
              <div className="text-xs font-semibold text-[#0050B8]">
                {tramiteActivo.organismo} · {tramiteActivo.modalidad}
              </div>
              <h2 className="font-marmelad text-xl sm:text-2xl font-bold text-[#00277A]">
                {tramiteActivo.titulo}
              </h2>
              <p className="text-xs sm:text-sm text-slate-600">{tramiteActivo.resumen}</p>
            </div>

            <button
              type="button"
              onClick={() =>
                toggle({
                  id: favId,
                  tipo: 'tramite',
                  titulo: tramiteActivo.titulo,
                  subtitulo: `${tramiteActivo.organismo} · ${marcadosActuales.length}/${totalRecaudos} recaudos`,
                  rutaHash: `#tramites?id=${tramiteActivo.id}`,
                })
              }
              className={`min-h-[42px] px-3.5 py-2 rounded-xl border text-xs font-semibold transition flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                guardado
                  ? 'bg-[#00277A] text-white border-[#00277A]'
                  : 'bg-white text-slate-700 border-slate-200 hover:border-[#00277A]'
              }`}
            >
              <Star className={`w-4 h-4 ${guardado ? 'fill-[#F8D800] text-[#F8D800]' : ''}`} />
              <span>{guardado ? 'Guardado' : 'Guardar'}</span>
            </button>
          </div>

          {/* Resumen de tiempo y arancel convertido a Bs. BCV */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1">
              <div className="flex items-center gap-1.5 text-slate-500 font-medium">
                <Clock className="w-3.5 h-3.5 text-[#00277A]" />
                <span>Tiempo estimado</span>
              </div>
              <div className="font-semibold text-slate-900">{tramiteActivo.tiempoEstimado}</div>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1">
              <div className="flex items-center gap-1.5 text-slate-500 font-medium">
                <DollarSign className="w-3.5 h-3.5 text-[#00277A]" />
                <span>Costo referencial</span>
              </div>
              {tramiteActivo.costoReferencialUsd ? (
                <div className="space-y-0.5">
                  <div className="font-bold text-[#00277A] font-mono tabular-nums">
                    USD {tramiteActivo.costoReferencialUsd.toFixed(2)}
                    {tasaUsdBcv
                      ? ` ≈ Bs. ${(tramiteActivo.costoReferencialUsd * tasaUsdBcv).toLocaleString('es-VE', {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })}`
                      : ''}
                  </div>
                  <div className="text-[11px] text-slate-500">
                    {tasaUsdBcv
                      ? `Calculado a tasa BCV Bs. ${tasaUsdBcv.toFixed(2)}${fechaTasa ? ` (${fechaTasa})` : ''}`
                      : tramiteActivo.notaCosto}
                  </div>
                </div>
              ) : (
                <div className="font-bold text-emerald-700">Gratuito en portal oficial</div>
              )}
            </div>
          </div>

          {/* Checklist interactivo de recaudos */}
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <FileCheck2 className="w-4 h-4 text-[#00277A]" />
                <h3 className="text-sm font-bold text-slate-900">
                  Checklist de recaudos ({marcadosActuales.length} de {totalRecaudos})
                </h3>
              </div>

              {marcadosActuales.length > 0 && (
                <button
                  type="button"
                  onClick={() => reiniciarChecklist(tramiteActivo.id)}
                  className="text-xs text-slate-500 hover:text-[#00277A] flex items-center gap-1 font-medium"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reiniciar</span>
                </button>
              )}
            </div>

            <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-[#00277A] transition-all duration-200"
                style={{ width: `${porcentajeListo}%` }}
              />
            </div>

            <div className="space-y-2">
              {tramiteActivo.recaudos.map((rec) => {
                const marcado = marcadosActuales.includes(rec.id);
                return (
                  <button
                    key={rec.id}
                    type="button"
                    onClick={() => alternarRecaudo(tramiteActivo.id, rec.id)}
                    className={`w-full min-h-[46px] p-3 rounded-xl border text-left transition flex items-start gap-3 ${
                      marcado
                        ? 'bg-emerald-50/70 border-emerald-200 text-slate-700'
                        : 'bg-white border-slate-200 hover:border-[#00277A] text-slate-800'
                    }`}
                  >
                    {marcado ? (
                      <CheckSquare className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                    ) : (
                      <Square className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                    )}
                    <div className="min-w-0 flex-1 text-xs sm:text-sm">
                      <span className={marcado ? 'line-through text-slate-500' : 'font-medium'}>
                        {rec.texto}
                      </span>
                      <span className="block text-[11px] text-slate-500 mt-0.5">
                        {rec.obligatorio ? 'Requisito obligatorio' : 'Según el caso / complementario'}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Paso a paso */}
          <div className="space-y-2.5 pt-2 border-t border-slate-100">
            <h3 className="text-sm font-bold text-slate-900">Paso a paso para realizarlo</h3>
            <ol className="space-y-2 text-xs sm:text-sm text-slate-700">
              {tramiteActivo.pasos.map((paso, idx) => (
                <li key={idx} className="flex items-start gap-2.5 leading-relaxed">
                  <span className="w-5 h-5 rounded-md bg-blue-50 text-[#00277A] font-mono tabular-nums text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                    {idx + 1}
                  </span>
                  <span>{paso}</span>
                </li>
              ))}
            </ol>
          </div>

          {/* Consejo y botón al portal oficial */}
          <div className="p-3.5 rounded-xl bg-blue-50/60 border border-blue-100 text-xs text-slate-700 flex items-start gap-2.5">
            <Info className="w-4 h-4 text-[#00277A] shrink-0 mt-0.5" />
            <div>
              <span className="font-semibold text-[#00277A]">Recomendación práctica: </span>
              {tramiteActivo.consejoPractico}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <span className="text-[11px] text-slate-500">
              Tu checklist se guarda automáticamente en este dispositivo incluso sin internet.
            </span>
            <a
              href={tramiteActivo.portalOficial}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[44px] px-4 py-2.5 rounded-xl bg-[#00277A] hover:bg-[#001D5C] text-white text-xs font-semibold transition inline-flex items-center gap-2 whitespace-nowrap"
            >
              <span>Abrir portal oficial {tramiteActivo.organismo}</span>
              <ExternalLink className="w-3.5 h-3.5 text-[#F8D800]" />
            </a>
          </div>
        </article>
      </div>
    </div>
  );
};
