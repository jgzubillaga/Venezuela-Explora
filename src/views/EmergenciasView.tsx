import React, { useEffect, useMemo, useState } from 'react';
import {
  PhoneCall,
  MapPin,
  ShieldAlert,
  HeartPulse,
  Flame,
  Navigation,
  Star,
  AlertTriangle,
  ExternalLink,
  Loader2,
  LocateFixed,
  Car,
  Zap,
  CheckCircle2,
} from 'lucide-react';
import { PageHeader } from '../components/ui/DesignSystem';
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

        // Encontrar el estado más cercano según coordenadas oficiales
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
        return ShieldAlert;
      case 'medica':
        return HeartPulse;
      case 'rescate':
        return Flame;
      case 'vial':
        return Car;
      case 'servicios':
        return Zap;
      default:
        return PhoneCall;
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        titulo="Emergencias y Auxilio Rápido"
        descripcion="Líneas nacionales de llamada directa en un toque, centros médicos y organismos de rescate cercanos por estado."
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
            className={`min-h-[44px] px-3.5 py-2 rounded-xl border text-xs font-semibold transition flex items-center gap-2 whitespace-nowrap shrink-0 ${
              guardado
                ? 'bg-[#00277A] text-white border-[#00277A]'
                : 'bg-white text-slate-700 border-slate-200 hover:border-[#00277A] hover:text-[#00277A]'
            }`}
          >
            <Star className={`w-4 h-4 ${guardado ? 'fill-[#F8D800] text-[#F8D800]' : ''}`} />
            <span>{guardado ? 'Guardado en favoritos' : 'Guardar estado'}</span>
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
              className={`min-h-[84px] p-4 rounded-2xl border transition flex items-center justify-between gap-3 group ${
                esPrincipal
                  ? 'bg-[#C80010] text-white border-[#C80010] hover:bg-[#A6000D]'
                  : 'bg-white text-slate-900 border-slate-200 hover:border-[#00277A]'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${
                    esPrincipal ? 'bg-white/15 text-white' : 'bg-red-50 text-[#C80010]'
                  }`}
                >
                  <Icono className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div
                    className={`text-sm font-bold truncate ${
                      esPrincipal ? 'text-white' : 'text-slate-900'
                    }`}
                  >
                    {linea.nombre}
                  </div>
                  <div
                    className={`text-xs truncate ${
                      esPrincipal ? 'text-white/85' : 'text-slate-500'
                    }`}
                  >
                    {linea.disponibilidad}
                  </div>
                </div>
              </div>
              <div className="text-right shrink-0">
                <div
                  className={`font-mono tabular-nums text-base sm:text-lg font-bold ${
                    esPrincipal ? 'text-[#F8D800]' : 'text-[#00277A]'
                  }`}
                >
                  {linea.telefono}
                </div>
                <span
                  className={`text-[11px] font-medium ${
                    esPrincipal ? 'text-white/90' : 'text-[#0050B8]'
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
        <section className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="font-marmelad text-lg font-bold text-[#00277A]">
                Centros de salud y rescate cercanos
              </h2>
              <p className="text-xs text-slate-500">
                {ubicacionGps
                  ? `Resultados ordenados por distancia real desde tu GPS · Estado ${estadoActual.nombre}`
                  : `Hospitales, ambulatorios, bomberos y cuerpos de seguridad en ${estadoActual.nombre}`}
              </p>
            </div>

            <button
              type="button"
              onClick={handleDetectarUbicacion}
              disabled={buscandoGps}
              className="min-h-[44px] px-3.5 py-2 rounded-xl bg-[#00277A] hover:bg-[#001D5C] text-white text-xs font-semibold transition flex items-center justify-center gap-2 whitespace-nowrap shrink-0 disabled:opacity-60"
            >
              {buscandoGps ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <LocateFixed className="w-4 h-4 text-[#F8D800]" />
              )}
              <span>{ubicacionGps ? 'Actualizar GPS' : 'Detectar mi ubicación'}</span>
            </button>
          </div>

          {errorGps && (
            <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 text-amber-700" />
              <span>{errorGps}</span>
            </div>
          )}

          {/* Controles de filtrado */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="sel-estado-emerg" className="block text-xs font-semibold text-slate-700 mb-1">
                Entidad federal
              </label>
              <select
                id="sel-estado-emerg"
                value={estadoId}
                onChange={(e) => {
                  setEstadoId(e.target.value);
                  setUbicacionGps(null);
                }}
                className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs sm:text-sm text-slate-800 focus:border-[#00277A] focus:ring-2 focus:ring-[#00277A]/15"
              >
                {ESTADOS_VENEZUELA.map((est) => (
                  <option key={est.id} value={est.id}>
                    {est.nombre} (Capital: {est.capital})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <span className="block text-xs font-semibold text-slate-700 mb-1">Tipo de centro</span>
              <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-100 rounded-xl">
                <button
                  type="button"
                  onClick={() => setFiltroCentro('salud')}
                  className={`min-h-[38px] rounded-lg text-xs font-semibold transition flex items-center justify-center gap-1.5 ${
                    filtroCentro === 'salud'
                      ? 'bg-white text-[#00277A] shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <HeartPulse className="w-3.5 h-3.5" />
                  <span>Salud y hospitales</span>
                </button>
                <button
                  type="button"
                  onClick={() => setFiltroCentro('seguridad')}
                  className={`min-h-[38px] rounded-lg text-xs font-semibold transition flex items-center justify-center gap-1.5 ${
                    filtroCentro === 'seguridad'
                      ? 'bg-white text-[#00277A] shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <ShieldAlert className="w-3.5 h-3.5" />
                  <span>Bomberos y policía</span>
                </button>
              </div>
            </div>
          </div>

          {/* Ficha de referencia rápida del estado */}
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2 text-xs">
            <div className="font-semibold text-[#00277A]">
              Referencia de auxilio · Estado {estadoActual.nombre}
            </div>
            {referenciaEstatal ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-slate-700">
                <div>
                  <span className="text-slate-500 block">Red hospitalaria principal</span>
                  <span className="font-medium text-slate-900">{referenciaEstatal.centroPrincipal}</span>
                </div>
                <div>
                  <span className="text-slate-500 block">Bomberos y Protección Civil</span>
                  <span className="font-medium text-slate-900">{referenciaEstatal.comandoBomberos}</span>
                </div>
                <div className="sm:col-span-2">
                  <span className="text-slate-500 block">Corredor vial clave</span>
                  <span className="font-medium text-slate-900">{referenciaEstatal.troncalVialClave}</span>
                  <p className="text-[11px] text-slate-500 mt-0.5">{referenciaEstatal.notaLocal}</p>
                </div>
              </div>
            ) : (
              <p className="text-slate-600">
                Capital: <strong className="text-slate-900">{estadoActual.capital}</strong> · Marca{' '}
                <strong className="font-mono text-[#00277A]">911</strong> o{' '}
                <strong className="font-mono text-[#00277A]">171</strong> para despacho inmediato de ambulancias,
                bomberos y Protección Civil en los {estadoActual.total_municipios} municipios de {estadoActual.nombre}.
              </p>
            )}
          </div>

          {/* Lista de centros del Directorio Nacional */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs text-slate-500">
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
                  className="text-[#0050B8] font-semibold hover:underline"
                >
                  Ver todos en el Directorio
                </button>
              )}
            </div>

            {cargandoCentros ? (
              <div className="py-8 text-center text-xs text-slate-500 flex items-center justify-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin text-[#00277A]" />
                <span>Consultando establecimientos cercanos...</span>
              </div>
            ) : centros.length === 0 ? (
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600">
                No se encontraron registros con este filtro ahora mismo. Usa las líneas directas 911 o 0800-PCIVIL-1.
              </div>
            ) : (
              <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
                {centros.map((c) => {
                  const mapsUrl =
                    c.latitud && c.longitud
                      ? `https://www.google.com/maps/search/?api=1&query=${c.latitud},${c.longitud}`
                      : null;
                  return (
                    <div
                      key={c.id}
                      className="p-3 bg-white hover:bg-slate-50/70 transition flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="text-xs sm:text-sm font-semibold text-slate-900 truncate">
                          {c.nombre}
                        </div>
                        <div className="text-[11px] text-slate-500 flex flex-wrap items-center gap-1.5 mt-0.5">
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
                              <span className="font-mono tabular-nums text-[#00277A] font-semibold">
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
                            className="min-h-[38px] px-2.5 py-1.5 rounded-lg bg-emerald-50 text-emerald-800 hover:bg-emerald-100 text-xs font-semibold flex items-center gap-1"
                          >
                            <PhoneCall className="w-3.5 h-3.5" />
                            <span className="hidden sm:inline">Llamar</span>
                          </a>
                        )}
                        {mapsUrl && (
                          <a
                            href={mapsUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="min-h-[38px] px-2.5 py-1.5 rounded-lg border border-slate-200 text-slate-700 hover:border-[#00277A] hover:text-[#00277A] text-xs font-semibold flex items-center gap-1"
                          >
                            <Navigation className="w-3.5 h-3.5" />
                            <span>Cómo llegar</span>
                            <ExternalLink className="w-3 h-3 opacity-60" />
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
          <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-3">
            <h2 className="font-marmelad text-lg font-bold text-[#00277A]">
              Directorio nacional de líneas 24h
            </h2>
            <div className="divide-y divide-slate-100">
              {LINEAS_EMERGENCIA_NACIONALES.slice(3).map((linea) => {
                const Icono = iconoCategoria(linea.categoria);
                return (
                  <div key={linea.id} className="py-3 first:pt-1 last:pb-1 flex items-start justify-between gap-3">
                    <div className="flex items-start gap-2.5 min-w-0">
                      <div className="w-8 h-8 rounded-lg bg-slate-100 text-[#00277A] flex items-center justify-center shrink-0 mt-0.5">
                        <Icono className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs sm:text-sm font-semibold text-slate-900">
                          {linea.nombre}
                        </div>
                        <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">
                          {linea.descripcion}
                        </p>
                      </div>
                    </div>
                    <a
                      href={linea.telefonoHref}
                      className="min-h-[40px] px-3 py-1.5 rounded-xl bg-blue-50 text-[#00277A] hover:bg-[#00277A] hover:text-white text-xs font-mono font-bold tabular-nums transition whitespace-nowrap shrink-0 flex items-center"
                    >
                      {linea.telefono}
                    </a>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-3">
            <div className="flex items-center gap-2 text-[#00277A]">
              <MapPin className="w-4 h-4 shrink-0" />
              <h3 className="text-sm font-bold">Qué indicar al llamar al VEN-911</h3>
            </div>
            <ul className="space-y-2 text-xs text-slate-700">
              {PROTOCOLO_LLAMADA_911.map((paso, i) => (
                <li key={i} className="flex items-start gap-2 leading-relaxed">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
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
