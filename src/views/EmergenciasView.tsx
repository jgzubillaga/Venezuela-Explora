import React, { useEffect, useMemo, useState } from 'react';
import {
  AMANO_BTN_PRIMARY,
  AMANO_BTN_SECONDARY,
  AMANO_CARD_CLASS,
  AMANO_INPUT_CLASS,
  AMANO_SUBCARD_CLASS,
  EmptyState,
  FeedbackNotice,
  PageHeader,
  SegmentedTabs,
  SkeletonCardGrid,
} from '../components/ui/DesignSystem';
import {
  IconAlerta,
  IconCargando,
  IconCheckCirculo,
  IconDestello,
  IconEmergencias,
  IconEnlaceExterno,
  IconEscudo,
  IconFavoritos,
  IconGps,
  IconTelefono,
  IconUbicacion,
  IconUbicacionActual,
  IconVehiculos,
} from '../components/brand/AManoIcons';
import { ESTADOS_VENEZUELA } from '../data/venezuelaData';
import {
  LINEAS_EMERGENCIA_NACIONALES,
  REFERENCIAS_EMERGENCIA_POR_ESTADO,
  PROTOCOLO_LLAMADA_911,
  LineaEmergencia,
} from '../data/emergenciasData';
import { useFavoritos } from '../hooks/useFavoritos';

interface EstablecimientoEmergencia {
  id: string;
  nombre: string;
  categoria_id: string;
  subcategoria_id?: string | null;
  ciudad_localidad?: string | null;
  direccion?: string | null;
  telefono?: string | null;
  latitud?: number | null;
  longitud?: number | null;
  distancia_km?: number;
}

interface EmergenciasViewProps {
  onAbrirDirectorio?: (query: string) => void;
}

function calcularDistanciaKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export const EmergenciasView: React.FC<EmergenciasViewProps> = ({ onAbrirDirectorio }) => {
  const [estadoId, setEstadoId] = useState<string>('distrito-capital');
  const [filtroCentro, setFiltroCentro] = useState<'salud' | 'seguridad'>('salud');
  const [ubicacionGps, setUbicacionGps] = useState<{ lat: number; lng: number } | null>(null);
  const [buscandoGps, setBuscandoGps] = useState(false);
  const [errorGps, setErrorGps] = useState<string | null>(null);
  const [centros, setCentros] = useState<EstablecimientoEmergencia[]>([]);
  const [cargandoCentros, setCargandoCentros] = useState(false);
  const [modoOfflineCentros, setModoOfflineCentros] = useState(false);

  const { estaGuardado, toggle } = useFavoritos();

  // Leer estado inicial desde hash si existe (#emergencias?estado=lara)
  useEffect(() => {
    const hash = window.location.hash;
    if (hash.startsWith('#emergencias?')) {
      const params = new URLSearchParams(hash.split('?')[1]);
      const est = params.get('estado');
      if (est && ESTADOS_VENEZUELA.some((e) => e.id === est)) {
        setEstadoId(est);
      }
    }
  }, []);

  const estadoActual = useMemo(
    () => ESTADOS_VENEZUELA.find((e) => e.id === estadoId) || ESTADOS_VENEZUELA[0],
    [estadoId]
  );

  const referenciaEstatal = REFERENCIAS_EMERGENCIA_POR_ESTADO[estadoActual.id];
  const favId = `emergencia-${estadoActual.id}`;
  const guardado = estaGuardado(favId);

  // Cargar establecimientos reales de salud o seguridad desde el Directorio Nacional
  useEffect(() => {
    let cancelado = false;
    const cacheKey = `vx_emergencias_centros_${estadoId}_${filtroCentro}`;

    const cargar = async () => {
      setCargandoCentros(true);
      setModoOfflineCentros(false);
      try {
        const url = ubicacionGps
          ? `/api/servicios/establecimientos/cercanos?lat=${ubicacionGps.lat}&lng=${ubicacionGps.lng}&radio_km=25&categoria=${filtroCentro}&limit=10`
          : `/api/servicios/establecimientos?estado=${encodeURIComponent(estadoId)}&categoria=${filtroCentro}&limit=10`;

        const resp = await fetch(url);
        if (!resp.ok) throw new Error('Sin conexión al directorio');
        const json = await resp.json();
        const lista: EstablecimientoEmergencia[] = Array.isArray(json.items)
          ? json.items
          : Array.isArray(json.resultados)
          ? json.resultados
          : Array.isArray(json.establecimientos)
          ? json.establecimientos
          : [];

        if (!cancelado) {
          setCentros(lista);
          try {
            window.localStorage.setItem(cacheKey, JSON.stringify(lista));
          } catch {
            // ignorar
          }
        }
      } catch {
        if (!cancelado) {
          try {
            const cached = window.localStorage.getItem(cacheKey);
            if (cached) {
              setCentros(JSON.parse(cached));
              setModoOfflineCentros(true);
            } else {
              setCentros([]);
            }
          } catch {
            setCentros([]);
          }
        }
      } finally {
        if (!cancelado) setCargandoCentros(false);
      }
    };

    cargar();
    return () => {
      cancelado = true;
    };
  }, [estadoId, filtroCentro, ubicacionGps]);

  const handleDetectarUbicacion = () => {
    if (!navigator.geolocation) {
      setErrorGps('Tu navegador no soporta geolocalización GPS.');
      return;
    }
    setBuscandoGps(true);
    setErrorGps(null);

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        setUbicacionGps({ lat: latitude, lng: longitude });

        let mejor = ESTADOS_VENEZUELA[0];
        let minDist = Infinity;
        for (const est of ESTADOS_VENEZUELA) {
          const d = calcularDistanciaKm(latitude, longitude, est.latitud, est.longitud);
          if (d < minDist) {
            minDist = d;
            mejor = est;
          }
        }
        setEstadoId(mejor.id);
        setBuscandoGps(false);
      },
      () => {
        setErrorGps('No se pudo obtener tu ubicación. Selecciona tu estado manualmente.');
        setBuscandoGps(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const iconoCategoria = (cat: LineaEmergencia['categoria']) => {
    switch (cat) {
      case 'integral':
        return IconEscudo;
      case 'medica':
        return IconEmergencias;
      case 'rescate':
        return IconAlerta;
      case 'vial':
        return IconVehiculos;
      case 'servicios':
        return IconDestello;
      default:
        return IconTelefono;
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        titulo="Emergencias y Auxilio Rápido"
        descripcion="Líneas nacionales de llamada directa en un toque, centros médicos y organismos de rescate cercanos por estado."
        herramientaId="ubi-emergencias"
        accion={
          <button
            type="button"
            onClick={() =>
              toggle({
                id: favId,
                tipo: 'emergencia',
                titulo: `Emergencias · ${estadoActual.nombre}`,
                subtitulo: `911, Bomberos y centros cercanos en ${estadoActual.capital}`,
                rutaHash: `#emergencias?estado=${estadoActual.id}`,
              })
            }
            className={`min-h-[40px] px-3.5 py-2 rounded-xl border text-xs font-bold transition flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
              guardado
                ? 'bg-[#F5C928]/16 border-[#F5C928]/45 text-[#102A43] dark:text-[#F5C928]'
                : 'bg-white dark:bg-[#14243A] text-[#334E68] dark:text-[#CBD5E1] border-[#E2E7EE] dark:border-[#233854] hover:border-[#1456A0] dark:hover:border-[#63A4FF]'
            }`}
          >
            <IconFavoritos className="w-4 h-4 shrink-0" filled={guardado} />
            <span>{guardado ? 'Estado guardado' : 'Guardar estado'}</span>
          </button>
        }
      />

      {/* Acceso inmediato 911 / 171 / Protección Civil */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-3" aria-label="Llamadas prioritarias">
        {LINEAS_EMERGENCIA_NACIONALES.slice(0, 3).map((linea, idx) => {
          const Icono = iconoCategoria(linea.categoria);
          const esPrincipal = idx === 0;
          return (
            <a
              key={linea.id}
              href={linea.telefonoHref}
              className={`min-h-[84px] p-4 rounded-2xl border transition flex items-center justify-between gap-3 group shadow-xs ${
                esPrincipal
                  ? 'bg-[#D7263D] dark:bg-[#E34A59] text-white border-[#B91C2E] dark:border-[#E34A59] hover:opacity-95'
                  : `${AMANO_CARD_CLASS} text-[#102A43] dark:text-[#F5F7FA] hover:border-[#D7263D] dark:hover:border-[#E34A59]`
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${
                    esPrincipal
                      ? 'bg-white/15 text-white'
                      : 'bg-[#D7263D]/10 dark:bg-[#E34A59]/20 text-[#B91C2E] dark:text-[#E34A59]'
                  }`}
                >
                  <Icono className={`w-5 h-5 ${esPrincipal ? 'amano-icon-on-accent' : ''}`} />
                </div>
                <div className="min-w-0">
                  <div
                    className={`text-sm font-black truncate ${
                      esPrincipal ? 'text-white' : 'text-[#102A43] dark:text-[#F5F7FA]'
                    }`}
                  >
                    {linea.nombre}
                  </div>
                  <div
                    className={`text-xs truncate ${
                      esPrincipal ? 'text-white/85' : 'text-[#627D98] dark:text-[#8EA4BE]'
                    }`}
                  >
                    {linea.disponibilidad}
                  </div>
                </div>
              </div>
              <div className="text-right shrink-0">
                <div
                  className={`tabular-nums text-base sm:text-lg font-black ${
                    esPrincipal ? 'text-[#F5C928]' : 'text-[#B91C2E] dark:text-[#E34A59]'
                  }`}
                >
                  {linea.telefono}
                </div>
                <span
                  className={`text-[11px] font-bold ${
                    esPrincipal ? 'text-white/95' : 'text-[#1456A0] dark:text-[#63A4FF]'
                  }`}
                >
                  Llamar ahora
                </span>
              </div>
            </a>
          );
        })}
      </section>

      {/* Selector de Estado + GPS + Centros Cercanos Reales */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className={`lg:col-span-7 ${AMANO_CARD_CLASS} p-4 sm:p-5 space-y-4`}>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-black text-[#102A43] dark:text-[#F5F7FA]">
                Centros de salud y rescate cercanos
              </h2>
              <p className="text-xs text-[#627D98] dark:text-[#8EA4BE]">
                {ubicacionGps
                  ? `Resultados ordenados por distancia real desde tu GPS · Estado ${estadoActual.nombre}`
                  : `Hospitales, ambulatorios, bomberos y cuerpos de seguridad en ${estadoActual.nombre}`}
              </p>
            </div>

            <button
              type="button"
              onClick={handleDetectarUbicacion}
              disabled={buscandoGps}
              className={`${AMANO_BTN_PRIMARY} whitespace-nowrap shrink-0`}
            >
              {buscandoGps ? (
                <IconCargando className="w-4 h-4 animate-spin amano-icon-on-accent" />
              ) : (
                <IconGps className="w-4 h-4 amano-icon-on-accent" />
              )}
              <span>{ubicacionGps ? 'Actualizar GPS' : 'Detectar mi ubicación'}</span>
            </button>
          </div>

          {errorGps && <FeedbackNotice tipo="alerta" texto={errorGps} onCerrar={() => setErrorGps(null)} />}

          {/* Controles de filtrado */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
            <div>
              <label
                htmlFor="sel-estado-emerg"
                className="block text-xs font-bold text-[#334E68] dark:text-[#CBD5E1] mb-1"
              >
                Entidad federal
              </label>
              <select
                id="sel-estado-emerg"
                value={estadoId}
                onChange={(e) => {
                  setEstadoId(e.target.value);
                  setUbicacionGps(null);
                }}
                className={AMANO_INPUT_CLASS}
              >
                {ESTADOS_VENEZUELA.map((est) => (
                  <option key={est.id} value={est.id}>
                    {est.nombre} (Capital: {est.capital})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <span className="block text-xs font-bold text-[#334E68] dark:text-[#CBD5E1] mb-1">
                Tipo de centro
              </span>
              <SegmentedTabs
                ariaLabel="Tipo de centro de emergencia"
                activeId={filtroCentro}
                onChange={setFiltroCentro}
                items={[
                  { id: 'salud', label: 'Salud y hospitales', icono: IconEmergencias },
                  { id: 'seguridad', label: 'Bomberos y policía', icono: IconEscudo },
                ]}
              />
            </div>
          </div>

          {/* Ficha de referencia rápida del estado */}
          <div className={`${AMANO_SUBCARD_CLASS} p-3.5 space-y-2 text-xs`}>
            <div className="font-black text-[#1456A0] dark:text-[#63A4FF]">
              Referencia de auxilio · Estado {estadoActual.nombre}
            </div>
            {referenciaEstatal ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[#334E68] dark:text-[#CBD5E1]">
                <div>
                  <span className="text-[#627D98] dark:text-[#8EA4BE] block">Red hospitalaria principal</span>
                  <span className="font-bold text-[#102A43] dark:text-[#F5F7FA]">
                    {referenciaEstatal.centroPrincipal}
                  </span>
                </div>
                <div>
                  <span className="text-[#627D98] dark:text-[#8EA4BE] block">Bomberos y Protección Civil</span>
                  <span className="font-bold text-[#102A43] dark:text-[#F5F7FA]">
                    {referenciaEstatal.comandoBomberos}
                  </span>
                </div>
                <div className="sm:col-span-2">
                  <span className="text-[#627D98] dark:text-[#8EA4BE] block">Corredor vial clave</span>
                  <span className="font-bold text-[#102A43] dark:text-[#F5F7FA]">
                    {referenciaEstatal.troncalVialClave}
                  </span>
                  <p className="text-[11px] text-[#627D98] dark:text-[#8EA4BE] mt-0.5">
                    {referenciaEstatal.notaLocal}
                  </p>
                </div>
              </div>
            ) : (
              <p className="text-[#334E68] dark:text-[#CBD5E1]">
                Capital: <strong className="text-[#102A43] dark:text-[#F5F7FA]">{estadoActual.capital}</strong> · Marca{' '}
                <strong className="tabular-nums text-[#B91C2E] dark:text-[#E34A59]">911</strong> o{' '}
                <strong className="tabular-nums text-[#B91C2E] dark:text-[#E34A59]">171</strong> para despacho inmediato de ambulancias,
                bomberos y Protección Civil en los {estadoActual.total_municipios} municipios de {estadoActual.nombre}.
              </p>
            )}
          </div>

          {/* Lista de centros del Directorio Nacional */}
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#627D98] dark:text-[#8EA4BE]">
              <span>
                {modoOfflineCentros
                  ? 'Mostrando copia guardada sin conexión'
                  : `Centros registrados (${centros.length})`}
              </span>
              {onAbrirDirectorio && (
                <button
                  type="button"
                  onClick={() =>
                    onAbrirDirectorio(`estado=${encodeURIComponent(estadoId)}&categoria=${filtroCentro}`)
                  }
                  className="text-[#1456A0] dark:text-[#63A4FF] font-bold hover:underline"
                >
                  Ver todos en el Directorio
                </button>
              )}
            </div>

            {cargandoCentros ? (
              <SkeletonCardGrid count={4} columns={2} />
            ) : centros.length === 0 ? (
              <EmptyState
                compacto
                icono={IconEmergencias}
                variante="buscar"
                titulo="Sin establecimientos con este filtro"
                descripcion="No se encontraron registros con este filtro ahora mismo. Usa las líneas directas 911 o 0800-PCIVIL-1."
              />
            ) : (
              <div className="divide-y divide-[#E2E7EE] dark:divide-[#233854] border border-[#E2E7EE] dark:border-[#233854] rounded-xl overflow-hidden">
                {centros.map((c) => {
                  const mapsUrl =
                    c.latitud && c.longitud
                      ? `https://www.google.com/maps/search/?api=1&query=${c.latitud},${c.longitud}`
                      : null;
                  return (
                    <div
                      key={c.id}
                      className="p-3 bg-white dark:bg-[#14243A] hover:bg-[#F1F3F6] dark:hover:bg-[#1B2F4A] transition flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="text-xs sm:text-sm font-bold text-[#102A43] dark:text-[#F5F7FA] truncate">
                          {c.nombre}
                        </div>
                        <div className="text-[11px] text-[#627D98] dark:text-[#8EA4BE] flex flex-wrap items-center gap-1.5 mt-0.5">
                          <span>{c.ciudad_localidad || estadoActual.capital}</span>
                          {c.subcategoria_id && (
                            <>
                              <span>·</span>
                              <span className="capitalize">{c.subcategoria_id.replace(/_/g, ' ')}</span>
                            </>
                          )}
                          {typeof c.distancia_km === 'number' && (
                            <>
                              <span>·</span>
                              <span className="tabular-nums text-[#1456A0] dark:text-[#63A4FF] font-bold">
                                {c.distancia_km.toFixed(1)} km
                              </span>
                            </>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {c.telefono && (
                          <a
                            href={`tel:${c.telefono.replace(/[^\d+]/g, '')}`}
                            className="min-h-[40px] px-2.5 py-1.5 rounded-lg bg-[#1456A0]/10 dark:bg-[#3979C9]/20 text-[#1456A0] dark:text-[#63A4FF] hover:opacity-85 text-xs font-bold flex items-center gap-1"
                          >
                            <IconTelefono className="w-3.5 h-3.5" />
                            <span className="hidden sm:inline">Llamar</span>
                          </a>
                        )}
                        {mapsUrl && (
                          <a
                            href={mapsUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className={`${AMANO_BTN_SECONDARY} !min-h-[40px] !px-2.5 !py-1.5 !text-xs`}
                          >
                            <IconUbicacionActual className="w-3.5 h-3.5" />
                            <span>Cómo llegar</span>
                            <IconEnlaceExterno className="w-3 h-3 opacity-60" />
                          </a>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        {/* Columna derecha: Todas las líneas nacionales + Protocolo 911 */}
        <aside className="lg:col-span-5 space-y-4">
          <div className={`${AMANO_CARD_CLASS} p-4 sm:p-5 space-y-3`}>
            <div className="flex items-center gap-2 text-[#102A43] dark:text-[#F5F7FA]">
              <IconEmergencias className="w-5 h-5 text-[#D7263D] dark:text-[#E34A59] shrink-0" />
              <h2 className="text-lg font-black">Directorio nacional de líneas 24h</h2>
            </div>
            <div className="divide-y divide-[#E2E7EE] dark:divide-[#233854]">
              {LINEAS_EMERGENCIA_NACIONALES.slice(3).map((linea) => {
                const Icono = iconoCategoria(linea.categoria);
                return (
                  <div key={linea.id} className="py-3 first:pt-1 last:pb-1 flex items-start justify-between gap-3">
                    <div className="flex items-start gap-2.5 min-w-0">
                      <div className="w-8 h-8 rounded-lg bg-[#F1F3F6] dark:bg-[#1B2F4A] text-[#1456A0] dark:text-[#63A4FF] flex items-center justify-center shrink-0 mt-0.5">
                        <Icono className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs sm:text-sm font-bold text-[#102A43] dark:text-[#F5F7FA]">
                          {linea.nombre}
                        </div>
                        <p className="text-[11px] text-[#627D98] dark:text-[#8EA4BE] mt-0.5 leading-snug">
                          {linea.descripcion}
                        </p>
                      </div>
                    </div>
                    <a
                      href={linea.telefonoHref}
                      className="min-h-[40px] px-3 py-1.5 rounded-xl bg-[#1456A0]/10 dark:bg-[#3979C9]/20 text-[#1456A0] dark:text-[#63A4FF] hover:bg-[#1456A0] hover:text-white dark:hover:bg-[#3979C9] dark:hover:text-white text-xs font-black tabular-nums transition whitespace-nowrap shrink-0 flex items-center"
                    >
                      {linea.telefono}
                    </a>
                  </div>
                );
              })}
            </div>
          </div>

          <div className={`${AMANO_CARD_CLASS} p-4 sm:p-5 space-y-3`}>
            <div className="flex items-center gap-2 text-[#102A43] dark:text-[#F5F7FA]">
              <IconUbicacion className="w-4 h-4 text-[#D7263D] dark:text-[#E34A59] shrink-0" />
              <h3 className="text-sm font-black">Qué indicar al llamar al VEN-911</h3>
            </div>
            <ul className="space-y-2 text-xs text-[#334E68] dark:text-[#CBD5E1]">
              {PROTOCOLO_LLAMADA_911.map((paso, i) => (
                <li key={i} className="flex items-start gap-2 leading-relaxed">
                  <IconCheckCirculo className="w-4 h-4 text-[#1456A0] dark:text-[#63A4FF] shrink-0 mt-0.5" />
                  <span>{paso}</span>
                </li>
              ))}
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
};
