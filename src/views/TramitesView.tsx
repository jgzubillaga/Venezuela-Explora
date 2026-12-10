import React, { useEffect, useMemo, useState } from 'react';
import {
  AMANO_BTN_PRIMARY,
  AMANO_CARD_CLASS,
  AMANO_INPUT_CLASS,
  AMANO_SUBCARD_CLASS,
  EmptyState,
  FeedbackNotice,
  PageHeader,
  SegmentedTabs,
} from '../components/ui/DesignSystem';
import {
  IconBuscar,
  IconCasilla,
  IconCheckCirculo,
  IconDivisas,
  IconEnlaceExterno,
  IconFavoritos,
  IconReiniciar,
  IconReloj,
  IconTramites,
} from '../components/brand/AManoIcons';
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
      .catch(() => {});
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
      <section className={`${AMANO_CARD_CLASS} p-4`}>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <SegmentedTabs
            ariaLabel="Filtrar por organismo público"
            activeId={organismo}
            onChange={setOrganismo}
            items={organismos.map((org) => ({
              id: org,
              label: org === 'TODOS' ? 'Todos los entes' : org,
            }))}
          />

          <div className="relative w-full md:w-72 shrink-0">
            <IconBuscar className="w-4 h-4 text-[#5C6E5F] dark:text-[#A3B09A] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              placeholder="Buscar pasaporte, licencia, apostilla..."
              className={`${AMANO_INPUT_CLASS} !pl-9`}
            />
          </div>
        </div>
      </section>

      {/* Layout principal: lista izquierda + ficha interactiva derecha */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 space-y-2">
          {tramitesFiltrados.length === 0 ? (
            <EmptyState
              compacto
              icono={IconTramites}
              variante="buscar"
              titulo="Sin trámites con ese filtro"
              descripcion="Prueba otro organismo o limpia el campo de búsqueda."
              etiquetaAccion="Ver todos"
              onAccion={() => {
                setOrganismo('TODOS');
                setBusqueda('');
              }}
            />
          ) : (
            tramitesFiltrados.map((t) => {
              const activos = (checklists[t.id] || []).length;
              const seleccionado = t.id === tramiteActivo.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTramiteActivoId(t.id)}
                  className={`w-full p-4 rounded-2xl border text-left transition space-y-1.5 ${
                    seleccionado
                      ? 'bg-[#173F46] dark:bg-[#B7C77A] text-[#F5F1E5] dark:text-[#111B14] border-transparent shadow-xs'
                      : `${AMANO_CARD_CLASS} text-[#263B2B] dark:text-[#F5F1E5] hover:border-[#718653] dark:hover:border-[#B7C77A]`
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span
                      className={
                        seleccionado
                          ? 'text-[#B7C77A] dark:text-[#173F46] font-bold'
                          : 'text-[#173F46] dark:text-[#9FD0D6] font-bold'
                      }
                    >
                      {t.organismo} · {t.costoReferencialUsd ? `~USD ${t.costoReferencialUsd}` : 'Gratuito'}
                    </span>
                    <span
                      className={`tabular-nums font-bold ${
                        seleccionado ? 'opacity-85' : 'text-[#5C6E5F] dark:text-[#A3B09A]'
                      }`}
                    >
                      {activos}/{t.recaudos.length} listos
                    </span>
                  </div>
                  <div className="text-sm font-black leading-snug">{t.titulo}</div>
                  <p
                    className={`text-xs line-clamp-2 ${
                      seleccionado ? 'opacity-85' : 'text-[#5C6E5F] dark:text-[#A3B09A]'
                    }`}
                  >
                    {t.resumen}
                  </p>
                </button>
              );
            })
          )}
        </div>

        {/* Ficha detallada con checklist */}
        <article className={`lg:col-span-7 ${AMANO_CARD_CLASS} p-5 sm:p-6 space-y-5`}>
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 pb-4 border-b border-[#E2DDD0] dark:border-[#2F4736]">
            <div className="space-y-1">
              <div className="text-xs font-bold text-[#173F46] dark:text-[#9FD0D6]">
                {tramiteActivo.organismo} · {tramiteActivo.modalidad}
              </div>
              <h2 className="text-xl sm:text-2xl font-black text-[#263B2B] dark:text-[#F5F1E5]">
                {tramiteActivo.titulo}
              </h2>
              <p className="text-xs sm:text-sm text-[#3E5343] dark:text-[#D7D2C2]">
                {tramiteActivo.resumen}
              </p>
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
              className={`min-h-[42px] px-3.5 py-2 rounded-xl border text-xs font-bold transition flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                guardado
                  ? 'bg-[#B5821C]/15 border-[#B5821C]/40 text-[#8B600D] dark:text-[#E8C568]'
                  : 'bg-[#F5F1E5] dark:bg-[#111B14] text-[#3E5343] dark:text-[#D7D2C2] border-[#E2DDD0] dark:border-[#2F4736] hover:border-[#718653] dark:hover:border-[#B7C77A]'
              }`}
            >
              <IconFavoritos className="w-4 h-4 shrink-0" filled={guardado} />
              <span>{guardado ? 'Guardado' : 'Guardar trámite'}</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className={`${AMANO_SUBCARD_CLASS} p-3.5 space-y-1`}>
              <div className="flex items-center gap-1.5 text-[#5C6E5F] dark:text-[#A3B09A] font-bold">
                <IconReloj className="w-3.5 h-3.5 text-[#173F46] dark:text-[#9FD0D6]" />
                <span>Tiempo estimado</span>
              </div>
              <div className="font-bold text-[#263B2B] dark:text-[#F5F1E5]">
                {tramiteActivo.tiempoEstimado}
              </div>
            </div>

            <div className={`${AMANO_SUBCARD_CLASS} p-3.5 space-y-1`}>
              <div className="flex items-center gap-1.5 text-[#5C6E5F] dark:text-[#A3B09A] font-bold">
                <IconDivisas className="w-3.5 h-3.5 text-[#173F46] dark:text-[#9FD0D6]" />
                <span>Costo referencial</span>
              </div>
              {tramiteActivo.costoReferencialUsd ? (
                <div className="space-y-0.5">
                  <div className="font-black text-[#173F46] dark:text-[#B7C77A] tabular-nums">
                    USD {tramiteActivo.costoReferencialUsd.toFixed(2)}
                    {tasaUsdBcv
                      ? ` ≈ Bs. ${(tramiteActivo.costoReferencialUsd * tasaUsdBcv).toLocaleString('es-VE', {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })}`
                      : ''}
                  </div>
                  <div className="text-[11px] text-[#5C6E5F] dark:text-[#A3B09A]">
                    {tasaUsdBcv
                      ? `Calculado a tasa BCV Bs. ${tasaUsdBcv.toFixed(2)}${fechaTasa ? ` (${fechaTasa})` : ''}`
                      : tramiteActivo.notaCosto}
                  </div>
                </div>
              ) : (
                <div className="font-black text-[#556B3A] dark:text-[#B7C77A]">Gratuito en portal oficial</div>
              )}
            </div>
          </div>

          {/* Checklist interactivo de recaudos */}
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <IconTramites className="w-4 h-4 text-[#173F46] dark:text-[#B7C77A]" />
                <h3 className="text-sm font-black text-[#263B2B] dark:text-[#F5F1E5]">
                  Checklist de recaudos ({marcadosActuales.length} de {totalRecaudos})
                </h3>
              </div>

              {marcadosActuales.length > 0 && (
                <button
                  type="button"
                  onClick={() => reiniciarChecklist(tramiteActivo.id)}
                  className="text-xs text-[#5C6E5F] dark:text-[#A3B09A] hover:text-[#173F46] dark:hover:text-[#B7C77A] flex items-center gap-1 font-bold"
                >
                  <IconReiniciar className="w-3.5 h-3.5" />
                  <span>Reiniciar</span>
                </button>
              )}
            </div>

            <div className="w-full h-2 bg-[#F5F1E5] dark:bg-[#213326] rounded-full overflow-hidden">
              <div
                className="h-full bg-[#173F46] dark:bg-[#B7C77A] transition-all duration-200"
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
                        ? 'bg-[#718653]/14 dark:bg-[#718653]/25 border-[#718653]/35 text-[#3E5343] dark:text-[#D7D2C2]'
                        : 'bg-white dark:bg-[#1A291E] border-[#E2DDD0] dark:border-[#2F4736] hover:border-[#718653] dark:hover:border-[#B7C77A] text-[#263B2B] dark:text-[#F5F1E5]'
                    }`}
                  >
                    {marcado ? (
                      <IconCheckCirculo className="w-4 h-4 text-[#556B3A] dark:text-[#B7C77A] shrink-0 mt-0.5" />
                    ) : (
                      <IconCasilla className="w-4 h-4 text-[#5C6E5F] dark:text-[#A3B09A] shrink-0 mt-0.5" />
                    )}
                    <div className="min-w-0 flex-1 text-xs sm:text-sm">
                      <span className={marcado ? 'line-through opacity-75' : 'font-bold'}>
                        {rec.texto}
                      </span>
                      <span className="block text-[11px] text-[#5C6E5F] dark:text-[#A3B09A] mt-0.5">
                        {rec.obligatorio ? 'Requisito obligatorio' : 'Según el caso / complementario'}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Paso a paso */}
          <div className="space-y-2.5 pt-2 border-t border-[#E2DDD0] dark:border-[#2F4736]">
            <h3 className="text-sm font-black text-[#263B2B] dark:text-[#F5F1E5]">
              Paso a paso para realizarlo
            </h3>
            <ol className="space-y-2 text-xs sm:text-sm text-[#3E5343] dark:text-[#D7D2C2]">
              {tramiteActivo.pasos.map((paso, idx) => (
                <li key={idx} className="flex items-start gap-2.5 leading-relaxed">
                  <span className="w-5 h-5 rounded-md bg-[#173F46]/12 dark:bg-[#B7C77A]/20 text-[#173F46] dark:text-[#B7C77A] tabular-nums text-[11px] font-black flex items-center justify-center shrink-0 mt-0.5">
                    {idx + 1}
                  </span>
                  <span>{paso}</span>
                </li>
              ))}
            </ol>
          </div>

          <FeedbackNotice
            tipo="info"
            texto={`Recomendación práctica: ${tramiteActivo.consejoPractico}`}
          />

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <span className="text-[11px] text-[#5C6E5F] dark:text-[#A3B09A]">
              Tu checklist se guarda automáticamente en este dispositivo incluso sin internet.
            </span>
            <a
              href={tramiteActivo.portalOficial}
              target="_blank"
              rel="noopener noreferrer"
              className={`${AMANO_BTN_PRIMARY} whitespace-nowrap`}
            >
              <span>Abrir portal oficial {tramiteActivo.organismo}</span>
              <IconEnlaceExterno className="w-3.5 h-3.5 amano-icon-on-accent" />
            </a>
          </div>
        </article>
      </div>
    </div>
  );
};
