/**
 * Módulo 5: Ubicación y Coordenadas A MANO
 * - Radar GPS en vivo (Lat/Lng decimal, DMS sexagesimal, altitud, precisión, copiar y compartir)
 * - Calculadora de distancia geodésica Haversine y rumbo entre 2 coordenadas
 * - Accesos directos integrados a Territorio VE, Postales, Directorio, Emergencias 911 y Clima/Sismos
 */

import React, { useEffect, useMemo, useState } from 'react';
import {
  Building2,
  Compass,
  Copy,
  ExternalLink,
  Loader2,
  Mail,
  MapPin,
  Navigation,
  PhoneCall,
  Radar,
  Radio,
  Share2,
} from 'lucide-react';
import { VistaActiva } from '../../config/toolRegistry';
import { FeedbackNotice, PageHeader } from '../../components/ui/DesignSystem';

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
    { titulo: 'Mapa y 25 Entidades', desc: 'Estados y 336 capitales municipales', icono: Compass, vista: 'territorio' },
    { titulo: 'Códigos Postales', desc: 'Guía oficial IPOSTEL de 4 dígitos', icono: Mail, vista: 'territorio', query: 'tab=postal' },
    { titulo: 'Directorio de Servicios', desc: 'Hospitales, escuelas y organismos', icono: Building2, vista: 'directorio' },
    { titulo: 'Emergencias 911', desc: 'Líneas 24h y auxilio cercano', icono: PhoneCall, vista: 'emergencias' },
    { titulo: 'Clima y Sismos', desc: 'Pronóstico actual y USGS en vivo', icono: Radio, vista: 'live' },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        titulo="Ubicación y Coordenadas"
        descripcion="Obtén tus coordenadas GPS exactas en formato decimal y DMS, mide distancias geodésicas y accede al mapa territorial."
        herramientaId="ubi-gps"
      />

      {aviso && <FeedbackNotice tipo={aviso.tipo} texto={aviso.texto} onCerrar={() => setAviso(null)} />}

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'gps' as const, label: 'Radar GPS y DMS', icono: Radar },
          { id: 'distancia' as const, label: 'Distancia entre 2 Puntos', icono: MapPin },
        ].map((t) => {
          const Icono = t.icono;
          const activo = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`min-h-[44px] px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition flex items-center gap-2 border ${
                activo
                  ? 'bg-[#2563EB] dark:bg-[#3B82F6] text-white border-[#2563EB] dark:border-[#3B82F6]'
                  : 'bg-white dark:bg-[#1E293B] text-[#0F172A] dark:text-[#F8FAFC] border-[#E2E8F0] dark:border-[#334155] hover:border-[#2563EB]'
              }`}
            >
              <Icono className="w-4 h-4" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: GPS */}
      {tab === 'gps' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-7 bg-white dark:bg-[#1E293B] rounded-2xl border border-[#E2E8F0] dark:border-[#334155] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-black text-[#0F172A] dark:text-[#F8FAFC]">
                Coordenadas actuales o manuales
              </h3>
              <button
                type="button"
                onClick={obtenerGps}
                disabled={buscandoGps}
                className="min-h-[44px] px-4 rounded-xl bg-[#2563EB] dark:bg-[#3B82F6] text-white text-xs font-black flex items-center gap-2 hover:bg-[#1D4ED8] dark:hover:bg-[#2563EB] transition"
              >
                {buscandoGps ? <Loader2 className="w-4 h-4 animate-spin" /> : <Navigation className="w-4 h-4" />}
                <span>Obtener mi GPS</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="space-y-1">
                <span className="text-xs font-bold text-[#475569] dark:text-[#CBD5E1]">Latitud (Decimal)</span>
                <input
                  type="number"
                  step="any"
                  value={latStr}
                  onChange={(e) => setLatStr(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#F1F5F9] dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#334155] text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC] tabular-nums"
                />
              </label>
              <label className="space-y-1">
                <span className="text-xs font-bold text-[#475569] dark:text-[#CBD5E1]">Longitud (Decimal)</span>
                <input
                  type="number"
                  step="any"
                  value={lngStr}
                  onChange={(e) => setLngStr(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#F1F5F9] dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#334155] text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC] tabular-nums"
                />
              </label>
            </div>

            {coordsValidas && (
              <div className="p-4 rounded-2xl bg-[#0F172A] dark:bg-[#0B1120] text-[#F8FAFC] border border-[#1E293B] dark:border-[#334155] space-y-2.5 tabular-nums">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#60A5FA]">Formato Decimal</span>
                  <span className="text-base sm:text-lg font-black">
                    {latNum.toFixed(6)}, {lngNum.toFixed(6)}
                  </span>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/10">
                  <span className="text-xs font-bold text-[#60A5FA]">Sexagesimal (DMS)</span>
                  <span className="text-sm font-bold">
                    {convertirADms(latNum, true)} · {convertirADms(lngNum, false)}
                  </span>
                </div>
                {(precisionM !== null || altitudM !== null) && (
                  <div className="flex flex-wrap items-center gap-4 pt-2 border-t border-white/10 text-xs text-white/80">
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
                className="min-h-[42px] px-3.5 rounded-xl border border-[#E2E8F0] dark:border-[#334155] text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC] hover:border-[#2563EB] flex items-center gap-1.5"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>Copiar</span>
              </button>

              {coordsValidas && (
                <>
                  <a
                    href={`https://www.google.com/maps?q=${latNum},${lngNum}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[42px] px-3.5 rounded-xl bg-[#2563EB] dark:bg-[#3B82F6] text-white text-xs font-bold flex items-center gap-1.5"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Google Maps</span>
                  </a>
                  <a
                    href={`https://www.openstreetmap.org/?mlat=${latNum}&mlon=${lngNum}#map=15/${latNum}/${lngNum}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[42px] px-3.5 rounded-xl border border-[#E2E8F0] dark:border-[#334155] text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC] flex items-center gap-1.5"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>OpenStreetMap</span>
                  </a>
                  <a
                    href={`https://wa.me/?text=${encodeURIComponent(
                      `Mi ubicación (A MANO): https://www.google.com/maps?q=${latNum},${lngNum}`
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[42px] px-3.5 rounded-xl bg-[#2563EB] text-white text-xs font-bold flex items-center gap-1.5"
                  >
                    <Share2 className="w-3.5 h-3.5" />
                    <span>WhatsApp</span>
                  </a>
                </>
              )}
            </div>
          </div>

          <div className="lg:col-span-5 bg-white dark:bg-[#1E293B] rounded-2xl border border-[#E2E8F0] dark:border-[#334155] p-5 space-y-3">
            <h3 className="text-sm font-black text-[#0F172A] dark:text-[#F8FAFC]">
              Puntos rápidos de referencia
            </h3>
            <div className="divide-y divide-[#F1F5F9] dark:divide-[#334155]">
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
                  className="w-full py-2.5 flex items-center justify-between text-left hover:text-[#2563EB] dark:hover:text-[#60A5FA] transition"
                >
                  <span className="text-xs sm:text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                    {p.nombre}
                  </span>
                  <span className="text-[11px] text-[#475569] dark:text-[#CBD5E1] tabular-nums">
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
        <div className="bg-white dark:bg-[#1E293B] rounded-2xl border border-[#E2E8F0] dark:border-[#334155] p-5 space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-black text-[#0F172A] dark:text-[#F8FAFC]">Punto A (Origen)</h3>
                <button
                  type="button"
                  onClick={() => {
                    setLatA(latStr);
                    setLngA(lngStr);
                  }}
                  className="text-xs font-bold text-[#2563EB] dark:text-[#60A5FA] hover:underline"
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
                  className="min-h-[44px] px-3 rounded-xl bg-[#F1F5F9] dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#334155] text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC] tabular-nums"
                />
                <input
                  type="number"
                  step="any"
                  value={lngA}
                  onChange={(e) => setLngA(e.target.value)}
                  placeholder="Longitud A"
                  className="min-h-[44px] px-3 rounded-xl bg-[#F1F5F9] dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#334155] text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC] tabular-nums"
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
                className="w-full min-h-[40px] px-3 rounded-xl bg-[#F1F5F9] dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#334155] text-xs font-bold text-[#475569] dark:text-[#CBD5E1]"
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
              <h3 className="text-sm font-black text-[#0F172A] dark:text-[#F8FAFC]">Punto B (Destino)</h3>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  step="any"
                  value={latB}
                  onChange={(e) => setLatB(e.target.value)}
                  placeholder="Latitud B"
                  className="min-h-[44px] px-3 rounded-xl bg-[#F1F5F9] dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#334155] text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC] tabular-nums"
                />
                <input
                  type="number"
                  step="any"
                  value={lngB}
                  onChange={(e) => setLngB(e.target.value)}
                  placeholder="Longitud B"
                  className="min-h-[44px] px-3 rounded-xl bg-[#F1F5F9] dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#334155] text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC] tabular-nums"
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
                className="w-full min-h-[40px] px-3 rounded-xl bg-[#F1F5F9] dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#334155] text-xs font-bold text-[#475569] dark:text-[#CBD5E1]"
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
              <div className="p-4 rounded-xl bg-[#0F172A] dark:bg-[#0B1120] text-[#F8FAFC] border border-[#1E293B] dark:border-[#334155]">
                <div className="text-[11px] font-bold text-[#60A5FA]">Línea recta</div>
                <div className="text-2xl font-black mt-0.5">{resultadoDist.km.toFixed(2)} km</div>
              </div>
              <div className="p-4 rounded-xl bg-[#F1F5F9] dark:bg-[#0F172A]">
                <div className="text-[11px] font-bold text-[#475569] dark:text-[#CBD5E1]">Millas</div>
                <div className="text-xl font-black text-[#0F172A] dark:text-[#F8FAFC] mt-0.5">
                  {resultadoDist.millas.toFixed(2)} mi
                </div>
              </div>
              <div className="p-4 rounded-xl bg-[#F1F5F9] dark:bg-[#0F172A]">
                <div className="text-[11px] font-bold text-[#475569] dark:text-[#CBD5E1]">Millas náuticas</div>
                <div className="text-xl font-black text-[#0F172A] dark:text-[#F8FAFC] mt-0.5">
                  {resultadoDist.nauticas.toFixed(2)} nmi
                </div>
              </div>
              <div className="p-4 rounded-xl bg-[#2563EB] dark:bg-[#3B82F6] text-white">
                <div className="text-[11px] font-bold text-[#60A5FA]">Rumbo inicial</div>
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
        <h2 className="text-sm font-black text-[#0F172A] dark:text-[#F8FAFC]">
          Más herramientas de Ubicación y Territorio
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
          {accesosTerritoriales.map((acc) => {
            const Icono = acc.icono;
            return (
              <button
                key={acc.titulo}
                type="button"
                onClick={() => onCambiarVista(acc.vista, acc.query)}
                className="text-left p-3.5 rounded-2xl bg-white dark:bg-[#1E293B] border border-[#E2E8F0] dark:border-[#334155] hover:border-[#2563EB] dark:hover:border-[#60A5FA] transition flex items-start gap-3 group"
              >
                <div className="w-9 h-9 rounded-xl bg-[#F1F5F9] dark:bg-[#0F172A] text-[#2563EB] dark:text-[#60A5FA] flex items-center justify-center shrink-0">
                  <Icono className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-black text-[#0F172A] dark:text-[#F8FAFC] group-hover:text-[#2563EB] dark:group-hover:text-[#60A5FA] truncate">
                    {acc.titulo}
                  </div>
                  <div className="text-[11px] text-[#475569] dark:text-[#CBD5E1] line-clamp-2 mt-0.5">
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
