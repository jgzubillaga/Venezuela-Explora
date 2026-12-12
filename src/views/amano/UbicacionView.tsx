/**
 * Módulo 5: Ubicación y Coordenadas A MANO
 * - Radar GPS en vivo (Lat/Lng decimal, DMS sexagesimal, altitud, precisión, copiar y compartir)
 * - Calculadora de distancia geodésica Haversine y rumbo entre 2 coordenadas
 * - Accesos directos integrados a Territorio VE, Postales, Directorio, Emergencias 911 y Clima/Sismos
 */

import React, { useEffect, useMemo, useState } from 'react';
import { VistaActiva } from '../../config/toolRegistry';
import {
  AMANO_BTN_PRIMARY,
  AMANO_BTN_SECONDARY,
  AMANO_CARD_CLASS,
  AMANO_INPUT_CLASS,
  AMANO_SUBCARD_CLASS,
  FeedbackNotice,
  PageHeader,
  SegmentedTabs,
} from '../../components/ui/DesignSystem';
import {
  IconCargando,
  IconClimaSismos,
  IconCompartir,
  IconCopiar,
  IconEmergencias,
  IconEnlaceExterno,
  IconGps,
  IconMapa,
  IconPostales,
  IconServicios,
  IconUbicacion,
  IconUbicacionActual,
} from '../../components/brand/AManoIcons';

type TabUbicacion = 'gps' | 'distancia';

interface UbicacionViewProps {
  onCambiarVista: (vista: VistaActiva, paramsQuery?: string) => void;
}

interface PuntoRef {
  nombre: string;
  lat: number;
  lng: number;
}

const PUNTOS_REFERENCIA: PuntoRef[] = [
  { nombre: 'Caracas (Plaza Bolívar)', lat: 10.5061, lng: -66.9146 },
  { nombre: 'Maracaibo (Centro)', lat: 10.6427, lng: -71.6125 },
  { nombre: 'Valencia (Carabobo)', lat: 10.1800, lng: -67.9980 },
  { nombre: 'Barquisimeto (Lara)', lat: 10.0647, lng: -69.3570 },
  { nombre: 'Mérida (Teleférico)', lat: 8.5983, lng: -71.1450 },
  { nombre: 'Porlamar (Margarita)', lat: 10.9577, lng: -63.8491 },
  { nombre: 'Puerto Ordaz (Bolívar)', lat: 8.2969, lng: -62.7115 },
];

function leerTabInicial(): TabUbicacion {
  if (typeof window === 'undefined') return 'gps';
  const query = window.location.hash.split('?')[1] || '';
  return new URLSearchParams(query).get('tab') === 'distancia' ? 'distancia' : 'gps';
}

function convertirADms(valor: number, esLatitud: boolean): string {
  const hemisferio = esLatitud ? (valor >= 0 ? 'N' : 'S') : valor >= 0 ? 'E' : 'O';
  const abs = Math.abs(valor);
  const grados = Math.floor(abs);
  const minFloat = (abs - grados) * 60;
  const minutos = Math.floor(minFloat);
  const segundos = ((minFloat - minutos) * 60).toFixed(1);
  return `${grados}° ${minutos}' ${segundos}" ${hemisferio}`;
}

function calcularHaversineYAzimut(lat1: number, lng1: number, lat2: number, lng2: number) {
  const R = 6371; // km
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const toDeg = (rad: number) => (rad * 180) / Math.PI;

  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const km = R * c;

  const y = Math.sin(dLng) * Math.cos(toRad(lat2));
  const x =
    Math.cos(toRad(lat1)) * Math.sin(toRad(lat2)) -
    Math.sin(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.cos(dLng);
  const azimut = (toDeg(Math.atan2(y, x)) + 360) % 360;

  const rumbos = ['N', 'NE', 'E', 'SE', 'S', 'SO', 'O', 'NO'];
  const cardinal = rumbos[Math.round(azimut / 45) % 8];

  return {
    km,
    millas: km * 0.621371,
    nauticas: km * 0.539957,
    azimut,
    cardinal,
  };
}

export const UbicacionView: React.FC<UbicacionViewProps> = ({ onCambiarVista }) => {
  const [tab, setTab] = useState<TabUbicacion>(() => leerTabInicial());

  useEffect(() => {
    const onHash = () => setTab(leerTabInicial());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  // --- GPS EN VIVO ---
  const [latStr, setLatStr] = useState<string>('10.506100');
  const [lngStr, setLngStr] = useState<string>('-66.914600');
  const [precisionM, setPrecisionM] = useState<number | null>(null);
  const [altitudM, setAltitudM] = useState<number | null>(null);
  const [buscandoGps, setBuscandoGps] = useState<boolean>(false);
  const [aviso, setAviso] = useState<{ tipo: 'exito' | 'error' | 'info'; texto: string } | null>(null);

  const obtenerGps = () => {
    if (!navigator.geolocation) {
      setAviso({ tipo: 'error', texto: 'Tu navegador no soporta geolocalización GPS.' });
      return;
    }
    setBuscandoGps(true);
    setAviso(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLatStr(pos.coords.latitude.toFixed(6));
        setLngStr(pos.coords.longitude.toFixed(6));
        setPrecisionM(Math.round(pos.coords.accuracy));
        setAltitudM(pos.coords.altitude !== null ? Math.round(pos.coords.altitude) : null);
        setBuscandoGps(false);
        setAviso({ tipo: 'exito', texto: 'Coordenadas GPS actualizadas con precisión en vivo.' });
      },
      (err) => {
        setBuscandoGps(false);
        setAviso({
          tipo: 'error',
          texto:
            err.code === 1
              ? 'Permiso de ubicación denegado. Puedes activar el GPS o ingresar coordenadas manualmente.'
              : 'No se pudo fijar la señal GPS en este momento.',
        });
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  };

  const latNum = parseFloat(latStr);
  const lngNum = parseFloat(lngStr);
  const coordsValidas =
    Number.isFinite(latNum) &&
    Number.isFinite(lngNum) &&
    latNum >= -90 &&
    latNum <= 90 &&
    lngNum >= -180 &&
    lngNum <= 180;

  const copiarCoordenadas = async () => {
    if (!coordsValidas) return;
    const texto = `${latNum.toFixed(6)}, ${lngNum.toFixed(6)} (${convertirADms(latNum, true)} · ${convertirADms(lngNum, false)})`;
    try {
      await navigator.clipboard.writeText(texto);
      setAviso({ tipo: 'exito', texto: 'Coordenadas copiadas al portapapeles.' });
    } catch {
      setAviso({ tipo: 'error', texto: 'No se pudo copiar automáticamente.' });
    }
  };

  // --- DISTANCIA ENTRE 2 PUNTOS ---
  const [latA, setLatA] = useState<string>('10.5061');
  const [lngA, setLngA] = useState<string>('-66.9146');
  const [latB, setLatB] = useState<string>('10.6427');
  const [lngB, setLngB] = useState<string>('-71.6125');

  const resultadoDist = useMemo(() => {
    const a1 = parseFloat(latA);
    const o1 = parseFloat(lngA);
    const a2 = parseFloat(latB);
    const o2 = parseFloat(lngB);
    if (![a1, o1, a2, o2].every(Number.isFinite)) return null;
    return calcularHaversineYAzimut(a1, o1, a2, o2);
  }, [latA, lngA, latB, lngB]);

  const accesosTerritoriales: Array<{
    titulo: string;
    desc: string;
    icono: React.ComponentType<{ className?: string }>;
    vista: VistaActiva;
    query?: string;
  }> = [
    { titulo: 'Mapa y 25 Entidades', desc: 'Estados y 336 capitales municipales', icono: IconMapa, vista: 'territorio' },
    { titulo: 'Códigos Postales', desc: 'Guía oficial IPOSTEL de 4 dígitos', icono: IconPostales, vista: 'territorio', query: 'tab=postal' },
    { titulo: 'Directorio de Servicios', desc: 'Hospitales, escuelas y organismos', icono: IconServicios, vista: 'directorio' },
    { titulo: 'Emergencias 911', desc: 'Líneas 24h y auxilio cercano', icono: IconEmergencias, vista: 'emergencias' },
    { titulo: 'Clima y Sismos', desc: 'Pronóstico actual y USGS en vivo', icono: IconClimaSismos, vista: 'live' },
  ];

  return (
    <div className="space-y-3.5 sm:space-y-5">
      <PageHeader
        moduloId="ubicacion"
        titulo="Ubicación y Coordenadas"
        descripcion="Obtén tus coordenadas GPS exactas en formato decimal y DMS, mide distancias geodésicas y accede al mapa territorial."
        herramientaId="ubi-gps"
      />

      {aviso && <FeedbackNotice tipo={aviso.tipo} texto={aviso.texto} onCerrar={() => setAviso(null)} />}

      <SegmentedTabs
        items={[
          { id: 'gps', label: 'Radar GPS y DMS', icono: IconGps },
          { id: 'distancia', label: 'Distancia entre 2 Puntos', icono: IconUbicacion },
        ]}
        activeId={tab}
        onChange={setTab}
        ariaLabel="Herramientas de ubicación"
      />

      {/* TAB 1: GPS */}
      {tab === 'gps' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className={`lg:col-span-7 ${AMANO_CARD_CLASS} p-5 space-y-4`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-black text-[#102A43] dark:text-[#F5F7FA]">
                Coordenadas actuales o manuales
              </h3>
              <button
                type="button"
                onClick={obtenerGps}
                disabled={buscandoGps}
                className={AMANO_BTN_PRIMARY}
              >
                {buscandoGps ? (
                  <IconCargando className="w-4 h-4 animate-spin amano-icon-on-accent" />
                ) : (
                  <IconUbicacionActual className="w-4 h-4 amano-icon-on-accent" />
                )}
                <span>Obtener mi GPS</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="space-y-1">
                <span className="text-xs font-bold text-[#627D98] dark:text-[#8EA4BE]">Latitud (Decimal)</span>
                <input
                  type="number"
                  step="any"
                  value={latStr}
                  onChange={(e) => setLatStr(e.target.value)}
                  className={`${AMANO_INPUT_CLASS} font-bold tabular-nums`}
                />
              </label>
              <label className="space-y-1">
                <span className="text-xs font-bold text-[#627D98] dark:text-[#8EA4BE]">Longitud (Decimal)</span>
                <input
                  type="number"
                  step="any"
                  value={lngStr}
                  onChange={(e) => setLngStr(e.target.value)}
                  className={`${AMANO_INPUT_CLASS} font-bold tabular-nums`}
                />
              </label>
            </div>

            {coordsValidas && (
              <div className="p-4 rounded-2xl bg-[#102A43] dark:bg-[#0D1726] text-white border border-[#233854] space-y-2.5 tabular-nums">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#F5C928]">Formato Decimal</span>
                  <span className="text-base sm:text-lg font-black">
                    {latNum.toFixed(6)}, {lngNum.toFixed(6)}
                  </span>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/12">
                  <span className="text-xs font-bold text-[#F5C928]">Sexagesimal (DMS)</span>
                  <span className="text-sm font-bold">
                    {convertirADms(latNum, true)} · {convertirADms(lngNum, false)}
                  </span>
                </div>
                {(precisionM !== null || altitudM !== null) && (
                  <div className="flex flex-wrap items-center gap-4 pt-2 border-t border-white/12 text-xs text-[#CBD5E1]">
                    {precisionM !== null && <span>Precisión: ±{precisionM} m</span>}
                    {altitudM !== null && <span>Altitud: {altitudM} m s.n.m.</span>}
                  </div>
                )}
              </div>
            )}

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={copiarCoordenadas}
                disabled={!coordsValidas}
                className={AMANO_BTN_SECONDARY}
              >
                <IconCopiar className="w-3.5 h-3.5" />
                <span>Copiar</span>
              </button>

              {coordsValidas && (
                <>
                  <a
                    href={`https://www.google.com/maps?q=${latNum},${lngNum}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={AMANO_BTN_PRIMARY}
                  >
                    <IconEnlaceExterno className="w-3.5 h-3.5 amano-icon-on-accent" />
                    <span>Google Maps</span>
                  </a>
                  <a
                    href={`https://www.openstreetmap.org/?mlat=${latNum}&mlon=${lngNum}#map=15/${latNum}/${lngNum}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={AMANO_BTN_SECONDARY}
                  >
                    <IconEnlaceExterno className="w-3.5 h-3.5" />
                    <span>OpenStreetMap</span>
                  </a>
                  <a
                    href={`https://wa.me/?text=${encodeURIComponent(
                      `Mi ubicación (A MANO): https://www.google.com/maps?q=${latNum},${lngNum}`
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[44px] px-4 py-2 rounded-xl bg-[#102A43] dark:bg-[#1B2F4A] hover:opacity-92 text-white text-xs font-black flex items-center gap-1.5 transition"
                  >
                    <IconCompartir className="w-3.5 h-3.5 amano-icon-on-accent" />
                    <span>WhatsApp</span>
                  </a>
                </>
              )}
            </div>
          </div>

          <div className={`lg:col-span-5 ${AMANO_CARD_CLASS} p-5 space-y-3`}>
            <h3 className="text-sm font-black text-[#102A43] dark:text-[#F5F7FA]">
              Puntos rápidos de referencia
            </h3>
            <div className="divide-y divide-[#E2E7EE] dark:divide-[#233854]">
              {PUNTOS_REFERENCIA.map((p) => (
                <button
                  key={p.nombre}
                  type="button"
                  onClick={() => {
                    setLatStr(p.lat.toFixed(6));
                    setLngStr(p.lng.toFixed(6));
                    setPrecisionM(null);
                    setAltitudM(null);
                  }}
                  className="w-full py-2.5 flex items-center justify-between text-left group transition"
                >
                  <span className="text-xs sm:text-sm font-bold text-[#102A43] dark:text-[#F5F7FA] group-hover:text-[#1456A0] dark:group-hover:text-[#63A4FF]">
                    {p.nombre}
                  </span>
                  <span className="text-[11px] text-[#627D98] dark:text-[#8EA4BE] tabular-nums">
                    {p.lat.toFixed(2)}, {p.lng.toFixed(2)}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: DISTANCIA ENTRE 2 PUNTOS */}
      {tab === 'distancia' && (
        <div className={`${AMANO_CARD_CLASS} p-5 space-y-5`}>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-black text-[#102A43] dark:text-[#F5F7FA]">Punto A (Origen)</h3>
                <button
                  type="button"
                  onClick={() => {
                    setLatA(latStr);
                    setLngA(lngStr);
                  }}
                  className="text-xs font-bold text-[#1456A0] dark:text-[#63A4FF] hover:underline"
                >
                  Usar mi GPS actual
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  step="any"
                  value={latA}
                  onChange={(e) => setLatA(e.target.value)}
                  placeholder="Latitud A"
                  className={`${AMANO_INPUT_CLASS} font-bold tabular-nums`}
                />
                <input
                  type="number"
                  step="any"
                  value={lngA}
                  onChange={(e) => setLngA(e.target.value)}
                  placeholder="Longitud A"
                  className={`${AMANO_INPUT_CLASS} font-bold tabular-nums`}
                />
              </div>
              <select
                onChange={(e) => {
                  const found = PUNTOS_REFERENCIA.find((p) => p.nombre === e.target.value);
                  if (found) {
                    setLatA(String(found.lat));
                    setLngA(String(found.lng));
                  }
                }}
                defaultValue=""
                className="w-full min-h-[40px] px-3 rounded-xl bg-[#F1F3F6] dark:bg-[#0D1726] border border-[#E2E7EE] dark:border-[#233854] text-xs font-bold text-[#334E68] dark:text-[#CBD5E1]"
              >
                <option value="">Elegir ciudad de referencia...</option>
                {PUNTOS_REFERENCIA.map((p) => (
                  <option key={p.nombre} value={p.nombre}>
                    {p.nombre}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2.5">
              <h3 className="text-sm font-black text-[#102A43] dark:text-[#F5F7FA]">Punto B (Destino)</h3>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  step="any"
                  value={latB}
                  onChange={(e) => setLatB(e.target.value)}
                  placeholder="Latitud B"
                  className={`${AMANO_INPUT_CLASS} font-bold tabular-nums`}
                />
                <input
                  type="number"
                  step="any"
                  value={lngB}
                  onChange={(e) => setLngB(e.target.value)}
                  placeholder="Longitud B"
                  className={`${AMANO_INPUT_CLASS} font-bold tabular-nums`}
                />
              </div>
              <select
                onChange={(e) => {
                  const found = PUNTOS_REFERENCIA.find((p) => p.nombre === e.target.value);
                  if (found) {
                    setLatB(String(found.lat));
                    setLngB(String(found.lng));
                  }
                }}
                defaultValue=""
                className="w-full min-h-[40px] px-3 rounded-xl bg-[#F1F3F6] dark:bg-[#0D1726] border border-[#E2E7EE] dark:border-[#233854] text-xs font-bold text-[#334E68] dark:text-[#CBD5E1]"
              >
                <option value="">Elegir ciudad de referencia...</option>
                {PUNTOS_REFERENCIA.map((p) => (
                  <option key={p.nombre} value={p.nombre}>
                    {p.nombre}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {resultadoDist && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 tabular-nums">
              <div className="p-4 rounded-xl bg-[#102A43] dark:bg-[#0D1726] text-white border border-[#233854]">
                <div className="text-[11px] font-bold text-[#F5C928]">Línea recta</div>
                <div className="text-2xl font-black mt-0.5">{resultadoDist.km.toFixed(2)} km</div>
              </div>
              <div className={`p-4 ${AMANO_SUBCARD_CLASS}`}>
                <div className="text-[11px] font-bold text-[#627D98] dark:text-[#8EA4BE]">Millas</div>
                <div className="text-xl font-black text-[#102A43] dark:text-[#F5F7FA] mt-0.5">
                  {resultadoDist.millas.toFixed(2)} mi
                </div>
              </div>
              <div className={`p-4 ${AMANO_SUBCARD_CLASS}`}>
                <div className="text-[11px] font-bold text-[#627D98] dark:text-[#8EA4BE]">Millas náuticas</div>
                <div className="text-xl font-black text-[#102A43] dark:text-[#F5F7FA] mt-0.5">
                  {resultadoDist.nauticas.toFixed(2)} nmi
                </div>
              </div>
              <div className="p-4 rounded-xl bg-[#1456A0] dark:bg-[#3979C9] text-white">
                <div className="text-[11px] font-bold text-[#F5C928]">Rumbo inicial</div>
                <div className="text-xl font-black mt-0.5">
                  {Math.round(resultadoDist.azimut)}° {resultadoDist.cardinal}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Herramientas territoriales integradas del módulo Ubicación */}
      <section className="space-y-2.5 pt-2">
        <h2 className="text-sm font-black text-[#102A43] dark:text-[#F5F7FA]">
          Más herramientas de Ubicación y Territorio
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
          {accesosTerritoriales.map((acc) => {
            const Icono = acc.icono;
            const esEmergencia = acc.vista === 'emergencias';
            return (
              <button
                key={acc.titulo}
                type="button"
                onClick={() => onCambiarVista(acc.vista, acc.query)}
                className={`text-left p-3.5 ${AMANO_CARD_CLASS} ${
                  esEmergencia
                    ? 'hover:border-[#D7263D] dark:hover:border-[#E34A59]'
                    : 'hover:border-[#1456A0] dark:hover:border-[#3979C9]'
                } transition flex items-start gap-3 group`}
              >
                <Icono
                  className={`w-5 h-5 shrink-0 mt-0.5 transition-transform duration-150 group-hover:scale-105 ${
                    esEmergencia
                      ? 'text-[#D7263D] dark:text-[#E34A59]'
                      : 'text-[#1456A0] dark:text-[#63A4FF]'
                  }`}
                />
                <div className="min-w-0">
                  <div
                    className={`text-xs font-black truncate ${
                      esEmergencia
                        ? 'text-[#D7263D] dark:text-[#E34A59]'
                        : 'text-[#102A43] dark:text-[#F5F7FA] group-hover:text-[#1456A0] dark:group-hover:text-[#63A4FF]'
                    }`}
                  >
                    {acc.titulo}
                  </div>
                  <div className="text-[11px] text-[#627D98] dark:text-[#8EA4BE] line-clamp-2 mt-0.5">
                    {acc.desc}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
};
