import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  AlertCircle,
  Calendar,
  Car,
  CloudSun,
  Coins,
  ExternalLink,
  Fuel,
  Globe,
  Leaf,
  Loader2,
  MapPin,
  Pause,
  Play,
  Radio,
  RefreshCw,
  Search,
  ShieldAlert,
  Square,
  Volume2,
  Wind,
} from 'lucide-react';
import { PageHeader } from '../components/ui/DesignSystem';

type TabLive = 'clima' | 'vehiculos' | 'cultura' | 'panorama';

interface EstadoCoord {
  id: string;
  nombre: string;
  capital: string;
  lat: number;
  lon: number;
}

interface ClimaSismosResp {
  estados: EstadoCoord[];
  clima: {
    estado: EstadoCoord;
    elevacionMetros: number | null;
    actual: {
      temperatura: number | null;
      sensacionTermica: number | null;
      humedad: number | null;
      precipitacionMm: number;
      vientoKmh: number | null;
      descripcion: string;
      horaObservacion: string | null;
    };
    pronostico: Array<{
      fecha: string;
      descripcion: string;
      tempMax: number | null;
      tempMin: number | null;
      probLluvia: number | null;
      indiceUvMax: number | null;
      amanecer: string | null;
      atardecer: string | null;
    }>;
    fuenteClima: string;
    fuenteAltitud: string;
  } | null;
  sismos: Array<{
    id: string;
    magnitud: number | null;
    lugar: string;
    fechaIso: string | null;
    profundidadKm: number | null;
    tsunami: boolean;
    urlOficial: string | null;
  }>;
  fuenteSismos: string;
  actualizadoEn: string;
}

interface VinResp {
  vin: string;
  vehiculo: {
    marca: string;
    modelo: string;
    anio: string;
    fabricante: string;
    tipoVehiculo: string;
    carroceria: string;
    puertas: string | null;
    cilindros: string | null;
    cilindradaLitros: string | null;
    combustible: string;
    traccion: string;
    transmision: string;
    paisPlanta: string;
    ciudadPlanta: string | null;
    bolsasAire: string | null;
    abs: string | null;
  };
  recalls: Array<{
    campana: string;
    componente: string;
    resumen: string;
    consecuencia: string;
    remedio: string;
    fechaReporte: string;
  }>;
  fuente: string;
}

interface MenuItem {
  text: string;
  value: string;
}

interface FuelDetailResp {
  id: string;
  anio: number;
  marca: string;
  modelo: string;
  clase: string;
  combustible: string;
  transmision: string;
  traccion: string;
  cilindros: number | null;
  motorLitros: number | null;
  rendimiento: {
    mpgCiudad: number;
    mpgAutopista: number;
    mpgCombinado: number;
    kmLCiudad: number;
    kmLAutopista: number;
    kmLCombinado: number;
    litrosPor100Km: number | null;
  };
  co2GramosPorKm: number | null;
  fuente: string;
}

interface EstacionRadio {
  id: string;
  nombre: string;
  streamUrl: string;
  web: string | null;
  estado: string;
  etiquetas: string[];
  codec: string;
  bitrate: number;
  votos: number;
}

interface EspecieInat {
  id: number;
  nombreComun: string;
  nombreCientifico: string;
  grupo: string;
  observaciones: number;
  fotoUrl: string | null;
  atribucionFoto: string | null;
  wikipediaUrl: string | null;
  amenazada: boolean;
  endemica: boolean;
}

interface PanoramaResp {
  anioFeriados: number;
  divisasFecha: string | null;
  divisas: Array<{
    codigo: string;
    nombre: string;
    simbolo: string;
    porUnUsd: number;
  }>;
  cripto: Array<{
    simbolo: string;
    nombre: string;
    precioUsd: number;
    cambio24h: number | null;
  }>;
  feriados: Array<{
    fecha: string;
    nombreLocal: string;
    nombreEn: string;
    fijo: boolean;
  }>;
  indicadoresBancoMundial: Array<{
    id: string;
    etiqueta: string;
    valorFormateado: string;
    anio: string;
  }>;
  fuentes: {
    divisas: string;
    cripto: string;
    feriados: string;
    macro: string;
  };
  actualizadoEn: string;
}

const VINS_EJEMPLO = [
  { vin: '1HGCM82633A004352', etiqueta: 'Honda Accord (2003)' },
  { vin: '5YFBURHE5HP684031', etiqueta: 'Toyota Corolla (2017)' },
  { vin: '1FTFW1E50KFA00001', etiqueta: 'Ford F-150 (2019)' },
] as const;

const GRUPOS_BIODIVERSIDAD = [
  { id: 'all', etiqueta: 'Todas' },
  { id: 'Aves', etiqueta: 'Aves' },
  { id: 'Mammalia', etiqueta: 'Mamíferos' },
  { id: 'Plantae', etiqueta: 'Flora' },
  { id: 'Reptilia', etiqueta: 'Reptiles' },
  { id: 'Amphibia', etiqueta: 'Anfibios' },
  { id: 'Insecta', etiqueta: 'Insectos' },
] as const;

const ANIOS_FUEL = Array.from({ length: 2026 - 2005 + 1 }, (_, i) => 2026 - i);

function formatearHoraCorta(iso: string | null): string {
  if (!iso) return '—';
  const partes = iso.split('T');
  return partes[1] ? partes[1].slice(0, 5) : iso;
}

function formatearFechaVe(iso: string | null): string {
  if (!iso) return '—';
  try {
    const fecha = iso.length === 10 ? new Date(`${iso}T12:00:00`) : new Date(iso);
    return fecha.toLocaleDateString('es-VE', {
      day: '2-digit',
      month: 'short',
      year: iso.length === 10 ? undefined : 'numeric',
    });
  } catch {
    return iso;
  }
}

function formatearFechaHoraVe(iso: string | null): string {
  if (!iso) return '—';
  try {
    return new Date(iso).toLocaleString('es-VE', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

function formatearNumeroVe(n: number, decimales = 2): string {
  return n.toLocaleString('es-VE', {
    minimumFractionDigits: decimales,
    maximumFractionDigits: decimales,
  });
}

export const DatosEnVivoView: React.FC = () => {
  const [tab, setTab] = useState<TabLive>('clima');

  // Sincronización con hash (?tab=clima|vehiculos|cultura|panorama)
  useEffect(() => {
    const leerHash = () => {
      const hash = window.location.hash;
      if (hash.startsWith('#live')) {
        const query = hash.split('?')[1];
        if (query) {
          const t = new URLSearchParams(query).get('tab');
          if (t === 'clima' || t === 'vehiculos' || t === 'cultura' || t === 'panorama') {
            setTab(t);
          }
        }
      }
    };
    leerHash();
    window.addEventListener('hashchange', leerHash);
    return () => window.removeEventListener('hashchange', leerHash);
  }, []);

  // ==========================================================================
  // TAB 1: CLIMA + ALTITUD + SISMOS
  // ==========================================================================
  const [estadoId, setEstadoId] = useState('distrito-capital');
  const [climaData, setClimaData] = useState<ClimaSismosResp | null>(null);
  const [cargandoClima, setCargandoClima] = useState(false);
  const [errorClima, setErrorClima] = useState<string | null>(null);

  const cargarClimaYSismos = async (idEstado: string) => {
    setCargandoClima(true);
    setErrorClima(null);
    try {
      const resp = await fetch(`/api/public-apis/clima-sismos?estado=${encodeURIComponent(idEstado)}`);
      const json = await resp.json();
      if (!resp.ok) throw new Error(json.error || 'Error cargando clima');
      setClimaData(json);
    } catch (err: any) {
      setErrorClima(err?.message || 'No se pudo consultar el clima y sismos en vivo.');
    } finally {
      setCargandoClima(false);
    }
  };

  useEffect(() => {
    if (tab === 'clima') {
      cargarClimaYSismos(estadoId);
    }
  }, [tab, estadoId]);

  // ==========================================================================
  // TAB 2: VEHÍCULOS (NHTSA VIN + RECALLS + FUELECONOMY EPA + COSTO GASOLINA)
  // ==========================================================================
  const [vinInput, setVinInput] = useState('');
  const [cargandoVin, setCargandoVin] = useState(false);
  const [errorVin, setErrorVin] = useState<string | null>(null);
  const [vinResult, setVinResult] = useState<VinResp | null>(null);

  const [fuelYear, setFuelYear] = useState<number>(2022);
  const [fuelMakes, setFuelMakes] = useState<MenuItem[]>([]);
  const [fuelMake, setFuelMake] = useState<string>('Toyota');
  const [fuelModels, setFuelModels] = useState<MenuItem[]>([]);
  const [fuelModel, setFuelModel] = useState<string>('');
  const [fuelOptions, setFuelOptions] = useState<MenuItem[]>([]);
  const [fuelVehicleId, setFuelVehicleId] = useState<string>('');
  const [fuelDetail, setFuelDetail] = useState<FuelDetailResp | null>(null);
  const [cargandoFuel, setCargandoFuel] = useState(false);
  const [distanciaKm, setDistanciaKm] = useState<number>(350);
  const [tasaBcv, setTasaBcv] = useState<number | null>(null);

  useEffect(() => {
    if (tab !== 'vehiculos') return;
    fetch('/api/servicios/bcv')
      .then((r) => r.json())
      .then((d) => {
        const usd = Number(d?.tasaOficialUsd || d?.usd || d?.datos?.usd);
        if (Number.isFinite(usd) && usd > 0) setTasaBcv(usd);
      })
      .catch(() => {});
  }, [tab]);

  useEffect(() => {
    if (tab !== 'vehiculos') return;
    setCargandoFuel(true);
    setFuelModels([]);
    setFuelOptions([]);
    setFuelModel('');
    setFuelVehicleId('');
    setFuelDetail(null);

    fetch(`/api/public-apis/vehiculos/combustible/marcas?year=${fuelYear}`)
      .then((r) => r.json())
      .then((d) => {
        const lista: MenuItem[] = d?.marcas || [];
        setFuelMakes(lista);
        if (lista.length > 0) {
          const preferida = lista.find((m) => m.value === 'Toyota') || lista[0];
          setFuelMake(preferida.value);
        }
      })
      .catch(() => setFuelMakes([]))
      .finally(() => setCargandoFuel(false));
  }, [tab, fuelYear]);

  useEffect(() => {
    if (tab !== 'vehiculos' || !fuelMake) return;
    setFuelModels([]);
    setFuelOptions([]);
    setFuelModel('');
    setFuelVehicleId('');
    setFuelDetail(null);

    fetch(
      `/api/public-apis/vehiculos/combustible/modelos?year=${fuelYear}&make=${encodeURIComponent(fuelMake)}`
    )
      .then((r) => r.json())
      .then((d) => {
        const lista: MenuItem[] = d?.modelos || [];
        setFuelModels(lista);
        if (lista.length > 0) {
          const preferido = lista.find((m) => m.value.toLowerCase().includes('corolla')) || lista[0];
          setFuelModel(preferido.value);
        }
      })
      .catch(() => setFuelModels([]));
  }, [tab, fuelYear, fuelMake]);

  useEffect(() => {
    if (tab !== 'vehiculos' || !fuelMake || !fuelModel) return;
    setFuelOptions([]);
    setFuelVehicleId('');
    setFuelDetail(null);

    fetch(
      `/api/public-apis/vehiculos/combustible/opciones?year=${fuelYear}&make=${encodeURIComponent(
        fuelMake
      )}&model=${encodeURIComponent(fuelModel)}`
    )
      .then((r) => r.json())
      .then((d) => {
        const lista: MenuItem[] = d?.opciones || [];
        setFuelOptions(lista);
        if (lista.length > 0) {
          setFuelVehicleId(lista[0].value);
        }
      })
      .catch(() => setFuelOptions([]));
  }, [tab, fuelYear, fuelMake, fuelModel]);

  useEffect(() => {
    if (tab !== 'vehiculos' || !fuelVehicleId) return;
    setCargandoFuel(true);
    fetch(`/api/public-apis/vehiculos/combustible/detalle/${encodeURIComponent(fuelVehicleId)}`)
      .then((r) => r.json())
      .then((d) => {
        if (d?.rendimiento) setFuelDetail(d);
      })
      .catch(() => {})
      .finally(() => setCargandoFuel(false));
  }, [tab, fuelVehicleId]);

  const consultarVin = async (vinObjetivo?: string) => {
    const objetivo = (vinObjetivo ?? vinInput).trim().toUpperCase();
    if (!objetivo) return;
    if (vinObjetivo) setVinInput(vinObjetivo);

    setCargandoVin(true);
    setErrorVin(null);
    setVinResult(null);

    try {
      const resp = await fetch(`/api/public-apis/vehiculos/vin/${encodeURIComponent(objetivo)}`);
      const json = await resp.json();
      if (!resp.ok) throw new Error(json.error || 'No se pudo decodificar el VIN.');
      setVinResult(json);
    } catch (err: any) {
      setErrorVin(err?.message || 'Error consultando NHTSA.');
    } finally {
      setCargandoVin(false);
    }
  };

  // ==========================================================================
  // TAB 3: RADIO VENEZUELA EN VIVO + BIODIVERSIDAD (iNaturalist)
  // ==========================================================================
  const [radioQuery, setRadioQuery] = useState('');
  const [estaciones, setEstaciones] = useState<EstacionRadio[]>([]);
  const [cargandoRadio, setCargandoRadio] = useState(false);
  const [errorRadio, setErrorRadio] = useState<string | null>(null);
  const [estacionActiva, setEstacionActiva] = useState<EstacionRadio | null>(null);
  const [reproduciendo, setReproduciendo] = useState(false);
  const [errorAudio, setErrorAudio] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const [grupoBio, setGrupoBio] = useState('all');
  const [especies, setEspecies] = useState<EspecieInat[]>([]);
  const [totalEspeciesVe, setTotalEspeciesVe] = useState<number>(0);
  const [cargandoBio, setCargandoBio] = useState(false);
  const [errorBio, setErrorBio] = useState<string | null>(null);
  const [fotosRotas, setFotosRotas] = useState<Record<number, boolean>>({});

  useEffect(() => {
    if (tab !== 'cultura' || estaciones.length > 0) return;
    setCargandoRadio(true);
    setErrorRadio(null);
    fetch('/api/public-apis/radio')
      .then((r) => r.json())
      .then((d) => {
        if (d.error) throw new Error(d.error);
        setEstaciones(d.estaciones || []);
      })
      .catch((err) => setErrorRadio(err?.message || 'No se pudieron cargar emisoras.'))
      .finally(() => setCargandoRadio(false));
  }, [tab, estaciones.length]);

  useEffect(() => {
    if (tab !== 'cultura') return;
    setCargandoBio(true);
    setErrorBio(null);
    fetch(`/api/public-apis/biodiversidad?grupo=${encodeURIComponent(grupoBio)}`)
      .then((r) => r.json())
      .then((d) => {
        if (d.error) throw new Error(d.error);
        setEspecies(d.especies || []);
        setTotalEspeciesVe(d.totalEspeciesRegistradas || 0);
      })
      .catch((err) => setErrorBio(err?.message || 'No se pudo cargar biodiversidad.'))
      .finally(() => setCargandoBio(false));
  }, [tab, grupoBio]);

  const estacionesFiltradas = useMemo(() => {
    const q = radioQuery.trim().toLowerCase();
    if (!q) return estaciones.slice(0, 18);
    return estaciones
      .filter(
        (e) =>
          e.nombre.toLowerCase().includes(q) ||
          e.estado.toLowerCase().includes(q) ||
          e.etiquetas.some((t) => t.toLowerCase().includes(q))
      )
      .slice(0, 24);
  }, [estaciones, radioQuery]);

  const reproducirEstacion = (est: EstacionRadio) => {
    setErrorAudio(null);
    if (estacionActiva?.id === est.id && reproduciendo) {
      audioRef.current?.pause();
      setReproduciendo(false);
      return;
    }

    setEstacionActiva(est);
    setTimeout(() => {
      if (!audioRef.current) return;
      audioRef.current.src = est.streamUrl;
      audioRef.current
        .play()
        .then(() => setReproduciendo(true))
        .catch(() => {
          setReproduciendo(false);
          setErrorAudio(
            'El navegador bloqueó o la señal de esta emisora no responde en este instante. Prueba otra estación.'
          );
        });
    }, 30);
  };

  const detenerRadio = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.src = '';
    }
    setReproduciendo(false);
    setEstacionActiva(null);
    setErrorAudio(null);
  };

  // ==========================================================================
  // TAB 4: DIVISAS, CRIPTO, FERIADOS Y BANCO MUNDIAL
  // ==========================================================================
  const [panorama, setPanorama] = useState<PanoramaResp | null>(null);
  const [cargandoPanorama, setCargandoPanorama] = useState(false);
  const [errorPanorama, setErrorPanorama] = useState<string | null>(null);
  const [montoUsd, setMontoUsd] = useState<number>(100);

  const cargarPanorama = async () => {
    setCargandoPanorama(true);
    setErrorPanorama(null);
    try {
      const resp = await fetch('/api/public-apis/panorama');
      const json = await resp.json();
      if (!resp.ok) throw new Error(json.error || 'No se pudo cargar el panorama.');
      setPanorama(json);
    } catch (err: any) {
      setErrorPanorama(err?.message || 'Error consultando fuentes públicas.');
    } finally {
      setCargandoPanorama(false);
    }
  };

  useEffect(() => {
    if (tab === 'panorama' && !panorama) {
      cargarPanorama();
    }
  }, [tab, panorama]);

  const hoyIso = new Date().toISOString().slice(0, 10);

  return (
    <div className="space-y-6">
      <PageHeader
        titulo="Datos en Vivo — APIs Públicas para Venezuela"
        descripcion="Clima y sismos en tiempo real, consulta vehicular NHTSA y consumo EPA, emisoras de radio venezolanas, biodiversidad, divisas regionales, cripto y feriados oficiales."
        herramientaId="ubi-live"
      />

      {/* Barra de pestañas sobria y de una sola línea */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 border-b border-slate-200">
        {[
          { id: 'clima' as const, label: 'Clima y Sismos', icon: CloudSun },
          { id: 'vehiculos' as const, label: 'Vehículos y Gasolina', icon: Car },
          { id: 'cultura' as const, label: 'Radio VE y Fauna', icon: Radio },
          { id: 'panorama' as const, label: 'Divisas, Cripto y Feriados', icon: Coins },
        ].map((item) => {
          const Icon = item.icon;
          const activo = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`min-h-[44px] px-4 py-2 rounded-lg text-xs font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0 transition ${
                activo
                  ? 'bg-[#00277A] text-white'
                  : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* Reproductor de audio oculto persistente mientras se navega entre pestañas */}
      <audio
        ref={audioRef}
        onPause={() => setReproduciendo(false)}
        onPlay={() => setReproduciendo(true)}
        onError={() => {
          setReproduciendo(false);
          setErrorAudio('Señal temporalmente no disponible para esta emisora.');
        }}
      />

      {/* ==================================================================== */}
      {/* TAB 1: CLIMA + ALTITUD + SISMOS                                      */}
      {/* ==================================================================== */}
      {tab === 'clima' && (
        <div className="space-y-6">
          <section className="bg-white rounded-xl border border-slate-200 p-5 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Pronóstico Meteorológico y Altitud SRTM
                </h2>
                <p className="text-xs text-slate-500">
                  Open-Meteo · Open Topo Data · 24 entidades federales
                </p>
              </div>
              <div className="flex items-center gap-2">
                <select
                  aria-label="Seleccionar estado de Venezuela"
                  value={estadoId}
                  onChange={(e) => setEstadoId(e.target.value)}
                  className="min-h-[44px] px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#00277A]"
                >
                  {(climaData?.estados || [{ id: 'distrito-capital', nombre: 'Distrito Capital', capital: 'Caracas' }]).map(
                    (e) => (
                      <option key={e.id} value={e.id}>
                        {e.nombre} ({e.capital})
                      </option>
                    )
                  )}
                </select>
                <button
                  type="button"
                  onClick={() => cargarClimaYSismos(estadoId)}
                  disabled={cargandoClima}
                  className="min-h-[44px] px-3.5 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-[#00277A] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
                >
                  <RefreshCw className={`w-4 h-4 ${cargandoClima ? 'animate-spin' : ''}`} />
                  <span>Actualizar</span>
                </button>
              </div>
            </div>

            {errorClima && (
              <div className="p-4 rounded-lg border border-rose-200 bg-rose-50 text-rose-900 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{errorClima}</span>
              </div>
            )}

            {cargandoClima && !climaData?.clima ? (
              <div className="py-10 flex items-center justify-center gap-2 text-xs text-slate-500">
                <Loader2 className="w-4 h-4 animate-spin text-[#00277A]" />
                <span>Consultando estación meteorológica y altitud...</span>
              </div>
            ) : climaData?.clima ? (
              <div className="space-y-5">
                {/* KPI Strip en una fila */}
                <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 pt-1">
                  <div className="p-4 rounded-lg bg-[#00277A] text-white">
                    <div className="text-xs text-blue-100">
                      {climaData.clima.estado.capital}
                    </div>
                    <div className="text-3xl font-bold font-mono tabular-nums mt-1">
                      {climaData.clima.actual.temperatura !== null
                        ? `${Math.round(climaData.clima.actual.temperatura)}°C`
                        : '—'}
                    </div>
                    <div className="text-xs text-blue-100 mt-1">
                      {climaData.clima.actual.descripcion}
                    </div>
                  </div>

                  <div className="p-4 rounded-lg border border-slate-200 bg-slate-50/60">
                    <div className="text-xs text-slate-500">Sensación térmica</div>
                    <div className="text-xl font-bold font-mono tabular-nums text-slate-900 mt-1">
                      {climaData.clima.actual.sensacionTermica !== null
                        ? `${Math.round(climaData.clima.actual.sensacionTermica)}°C`
                        : '—'}
                    </div>
                    <div className="text-xs text-slate-500 mt-1">
                      Humedad {climaData.clima.actual.humedad ?? '—'}%
                    </div>
                  </div>

                  <div className="p-4 rounded-lg border border-slate-200 bg-slate-50/60">
                    <div className="text-xs text-slate-500">Viento actual</div>
                    <div className="text-xl font-bold font-mono tabular-nums text-slate-900 mt-1 flex items-center gap-1.5">
                      <Wind className="w-4 h-4 text-[#00277A]" />
                      <span>
                        {climaData.clima.actual.vientoKmh !== null
                          ? `${climaData.clima.actual.vientoKmh} km/h`
                          : '—'}
                      </span>
                    </div>
                    <div className="text-xs text-slate-500 mt-1">
                      Lluvia {climaData.clima.actual.precipitacionMm} mm
                    </div>
                  </div>

                  <div className="p-4 rounded-lg border border-slate-200 bg-slate-50/60">
                    <div className="text-xs text-slate-500">Altitud (SRTM)</div>
                    <div className="text-xl font-bold font-mono tabular-nums text-slate-900 mt-1">
                      {climaData.clima.elevacionMetros !== null
                        ? `${climaData.clima.elevacionMetros.toLocaleString('es-VE')} m`
                        : '—'}
                    </div>
                    <div className="text-xs text-slate-500 mt-1">sobre el nivel del mar</div>
                  </div>

                  <div className="p-4 rounded-lg border border-slate-200 bg-slate-50/60 col-span-2 lg:col-span-1">
                    <div className="text-xs text-slate-500">Ciclo solar hoy</div>
                    <div className="text-sm font-bold font-mono tabular-nums text-slate-900 mt-1.5">
                      Sol: {formatearHoraCorta(climaData.clima.pronostico[0]?.amanecer || null)}
                    </div>
                    <div className="text-sm font-bold font-mono tabular-nums text-slate-700 mt-0.5">
                      Ocaso: {formatearHoraCorta(climaData.clima.pronostico[0]?.atardecer || null)}
                    </div>
                  </div>
                </div>

                {/* Tabla de pronóstico 5 días */}
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 text-slate-500 font-semibold">
                        <th className="py-2.5 pr-4">Fecha</th>
                        <th className="py-2.5 pr-4">Condición</th>
                        <th className="py-2.5 pr-4 text-right">Mín / Máx</th>
                        <th className="py-2.5 pr-4 text-right">Prob. lluvia</th>
                        <th className="py-2.5 text-right">Índice UV máx.</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {climaData.clima.pronostico.map((dia) => (
                        <tr key={dia.fecha} className="hover:bg-slate-50/70">
                          <td className="py-2.5 pr-4 font-semibold text-slate-900 whitespace-nowrap">
                            {formatearFechaVe(dia.fecha)}
                          </td>
                          <td className="py-2.5 pr-4 text-slate-700">{dia.descripcion}</td>
                          <td className="py-2.5 pr-4 text-right font-mono tabular-nums text-slate-900">
                            {dia.tempMin !== null ? Math.round(dia.tempMin) : '—'}° /{' '}
                            <strong>{dia.tempMax !== null ? Math.round(dia.tempMax) : '—'}°C</strong>
                          </td>
                          <td className="py-2.5 pr-4 text-right font-mono tabular-nums text-slate-700">
                            {dia.probLluvia !== null ? `${dia.probLluvia}%` : '—'}
                          </td>
                          <td className="py-2.5 text-right font-mono tabular-nums text-slate-700">
                            {dia.indiceUvMax !== null ? dia.indiceUvMax.toFixed(1) : '—'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ) : null}
          </section>

          {/* Monitor Sísmico USGS */}
          <section className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <div>
                <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <Activity className="w-4 h-4 text-[#00277A]" />
                  <span>Actividad Sísmica Reciente — Venezuela y Caribe</span>
                </h2>
                <p className="text-xs text-slate-500">
                  Fuente en vivo: {climaData?.fuenteSismos || 'USGS Earthquake Hazards Program'} · Cuadrante 0.5°N–15.5°N, 74°O–59°O
                </p>
              </div>
            </div>

            {climaData && climaData.sismos.length === 0 ? (
              <p className="text-xs text-slate-500 py-4">
                No se registran sismos recientes reportados por USGS en el cuadrante nacional.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500 font-semibold">
                      <th className="py-2.5 pr-3">Magnitud</th>
                      <th className="py-2.5 pr-3">Ubicación reportada</th>
                      <th className="py-2.5 pr-3 text-right">Profundidad</th>
                      <th className="py-2.5 pr-3 text-right">Fecha y hora (VE)</th>
                      <th className="py-2.5 text-right">Detalle</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {(climaData?.sismos || []).map((s) => {
                      const esFuerte = (s.magnitud || 0) >= 4.5;
                      return (
                        <tr key={s.id} className="hover:bg-slate-50/70">
                          <td className="py-2.5 pr-3 font-mono tabular-nums whitespace-nowrap">
                            <span
                              className={`font-bold ${
                                esFuerte ? 'text-rose-700' : 'text-[#00277A]'
                              }`}
                            >
                              M {s.magnitud !== null ? s.magnitud.toFixed(1) : '—'}
                            </span>
                            {esFuerte && (
                              <span className="ml-1.5 text-[11px] font-sans font-semibold text-rose-700">
                                Moderado/Alto
                              </span>
                            )}
                          </td>
                          <td className="py-2.5 pr-3 text-slate-800">{s.lugar}</td>
                          <td className="py-2.5 pr-3 text-right font-mono tabular-nums text-slate-600 whitespace-nowrap">
                            {s.profundidadKm !== null ? `${s.profundidadKm} km` : '—'}
                          </td>
                          <td className="py-2.5 pr-3 text-right font-mono tabular-nums text-slate-600 whitespace-nowrap">
                            {formatearFechaHoraVe(s.fechaIso)}
                          </td>
                          <td className="py-2.5 text-right whitespace-nowrap">
                            {s.urlOficial ? (
                              <a
                                href={s.urlOficial}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 font-semibold text-[#00277A] hover:underline"
                              >
                                <span>USGS</span>
                                <ExternalLink className="w-3 h-3" />
                              </a>
                            ) : (
                              '—'
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      )}

      {/* ==================================================================== */}
      {/* TAB 2: CONSULTA VEHICULAR (NHTSA VIN + RECALLS + FUELECONOMY EPA)    */}
      {/* ==================================================================== */}
      {tab === 'vehiculos' && (
        <div className="space-y-6">
          {/* Bloque A: Decodificador VIN + Recalls NHTSA */}
          <section className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
            <div className="border-b border-slate-100 pb-3">
              <h2 className="text-base font-bold text-slate-900">
                Decodificador de VIN (Serial de Carrocería) y Alertas de Seguridad
              </h2>
              <p className="text-xs text-slate-500">
                NHTSA vPIC y Recalls API · Verifica especificaciones de fábrica y llamados a revisión antes de comprar un vehículo usado o importado.
              </p>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                consultarVin();
              }}
              className="flex flex-col sm:flex-row gap-2.5"
            >
              <input
                type="text"
                value={vinInput}
                onChange={(e) => setVinInput(e.target.value.toUpperCase())}
                maxLength={17}
                autoCapitalize="characters"
                spellCheck={false}
                placeholder="Introduce los 17 caracteres del VIN (ej. 5YFBURHE5HP684031)"
                className="flex-1 min-h-[44px] px-4 py-2.5 rounded-lg border border-slate-300 text-sm font-mono tabular-nums tracking-wider uppercase focus:outline-none focus:ring-2 focus:ring-[#00277A]"
              />
              <button
                type="submit"
                disabled={cargandoVin || vinInput.trim().length < 17}
                className="min-h-[44px] px-5 py-2.5 rounded-lg bg-[#00277A] text-white text-xs font-semibold hover:bg-[#001D5C] transition inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 disabled:bg-slate-200 disabled:text-slate-500"
              >
                {cargandoVin ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Search className="w-4 h-4" />
                )}
                <span>Decodificar VIN</span>
              </button>
            </form>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="text-slate-500">Probar ejemplos reales:</span>
              {VINS_EJEMPLO.map((ej) => (
                <button
                  key={ej.vin}
                  type="button"
                  onClick={() => consultarVin(ej.vin)}
                  className="min-h-[36px] px-3 py-1 rounded-md border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-medium text-slate-700 transition"
                >
                  {ej.etiqueta}
                </button>
              ))}
            </div>

            {errorVin && (
              <div className="p-3.5 rounded-lg border border-rose-200 bg-rose-50 text-rose-900 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{errorVin}</span>
              </div>
            )}

            {vinResult && (
              <div className="space-y-4 pt-2 border-t border-slate-100">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <div>
                    <h3 className="text-lg font-bold text-[#00277A]">
                      {vinResult.vehiculo.anio} {vinResult.vehiculo.marca} {vinResult.vehiculo.modelo}
                    </h3>
                    <p className="text-xs text-slate-500">
                      {vinResult.vehiculo.fabricante} · {vinResult.vehiculo.carroceria}
                    </p>
                  </div>
                  <span className="font-mono tabular-nums text-xs font-semibold text-slate-700">
                    VIN: {vinResult.vin}
                  </span>
                </div>

                <dl className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs border-y border-slate-100 py-3">
                  <div>
                    <dt className="text-slate-500">Motor / Cilindros</dt>
                    <dd className="font-semibold text-slate-900 font-mono tabular-nums mt-0.5">
                      {vinResult.vehiculo.cilindradaLitros ? `${vinResult.vehiculo.cilindradaLitros} L` : '—'}
                      {vinResult.vehiculo.cilindros ? ` · ${vinResult.vehiculo.cilindros} cil.` : ''}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Combustible</dt>
                    <dd className="font-semibold text-slate-900 mt-0.5">
                      {vinResult.vehiculo.combustible}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Tracción / Caja</dt>
                    <dd className="font-semibold text-slate-900 mt-0.5">
                      {vinResult.vehiculo.traccion} · {vinResult.vehiculo.transmision}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Planta de ensamblaje</dt>
                    <dd className="font-semibold text-slate-900 mt-0.5">
                      {[vinResult.vehiculo.ciudadPlanta, vinResult.vehiculo.paisPlanta]
                        .filter(Boolean)
                        .join(', ')}
                    </dd>
                  </div>
                </dl>

                {/* Recalls */}
                <div className="space-y-2">
                  <h4 className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                    <ShieldAlert className="w-4 h-4 text-[#00277A]" />
                    <span>
                      Llamados a revisión de seguridad NHTSA ({vinResult.recalls.length})
                    </span>
                  </h4>
                  {vinResult.recalls.length === 0 ? (
                    <p className="text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg p-3">
                      No se encontraron campañas de recall registradas en NHTSA para este año, marca y modelo.
                    </p>
                  ) : (
                    <div className="divide-y divide-slate-200 border border-slate-200 rounded-lg overflow-hidden">
                      {vinResult.recalls.slice(0, 6).map((rec, idx) => (
                        <div key={`${rec.campana}-${idx}`} className="p-3.5 text-xs space-y-1 bg-white">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="font-bold text-slate-900">{rec.componente}</span>
                            <span className="font-mono tabular-nums text-slate-500">
                              Campaña {rec.campana} · {rec.fechaReporte}
                            </span>
                          </div>
                          <p className="text-slate-700 leading-relaxed">{rec.resumen}</p>
                          {rec.remedio && (
                            <p className="text-slate-600">
                              <strong>Remedio:</strong> {rec.remedio}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </section>

          {/* Bloque B: Rendimiento de Combustible EPA + Costo en Venezuela */}
          <section className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
            <div className="border-b border-slate-100 pb-3">
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Fuel className="w-4 h-4 text-[#00277A]" />
                <span>Rendimiento de Combustible y Costo de Viaje en Venezuela</span>
              </h2>
              <p className="text-xs text-slate-500">
                FuelEconomy.gov (EPA) · Conversión automática a km/L y cálculo de gasolina internacional ($0,50/L) con tasa BCV.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Año</label>
                <select
                  value={fuelYear}
                  onChange={(e) => setFuelYear(Number(e.target.value))}
                  className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm font-mono tabular-nums"
                >
                  {ANIOS_FUEL.map((a) => (
                    <option key={a} value={a}>
                      {a}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Marca</label>
                <select
                  value={fuelMake}
                  onChange={(e) => setFuelMake(e.target.value)}
                  className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
                >
                  {fuelMakes.map((m) => (
                    <option key={m.value} value={m.value}>
                      {m.text}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Modelo</label>
                <select
                  value={fuelModel}
                  onChange={(e) => setFuelModel(e.target.value)}
                  className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
                >
                  {fuelModels.map((m) => (
                    <option key={m.value} value={m.value}>
                      {m.text}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Versión</label>
                <select
                  value={fuelVehicleId}
                  onChange={(e) => setFuelVehicleId(e.target.value)}
                  className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
                >
                  {fuelOptions.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.text}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {cargandoFuel && !fuelDetail ? (
              <div className="py-6 flex items-center gap-2 text-xs text-slate-500">
                <Loader2 className="w-4 h-4 animate-spin text-[#00277A]" />
                <span>Consultando ficha de consumo EPA...</span>
              </div>
            ) : fuelDetail ? (
              <div className="space-y-4 pt-2 border-t border-slate-100">
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                  <div className="p-3.5 rounded-lg border border-slate-200 bg-slate-50/60">
                    <div className="text-xs text-slate-500">Combinado</div>
                    <div className="text-xl font-bold font-mono tabular-nums text-[#00277A] mt-0.5">
                      {formatearNumeroVe(fuelDetail.rendimiento.kmLCombinado, 1)} km/L
                    </div>
                    <div className="text-[11px] text-slate-500 font-mono tabular-nums">
                      {fuelDetail.rendimiento.litrosPor100Km ?? '—'} L / 100 km
                    </div>
                  </div>
                  <div className="p-3.5 rounded-lg border border-slate-200 bg-slate-50/60">
                    <div className="text-xs text-slate-500">Ciudad</div>
                    <div className="text-xl font-bold font-mono tabular-nums text-slate-900 mt-0.5">
                      {formatearNumeroVe(fuelDetail.rendimiento.kmLCiudad, 1)} km/L
                    </div>
                    <div className="text-[11px] text-slate-500 font-mono tabular-nums">
                      {fuelDetail.rendimiento.mpgCiudad} MPG
                    </div>
                  </div>
                  <div className="p-3.5 rounded-lg border border-slate-200 bg-slate-50/60">
                    <div className="text-xs text-slate-500">Autopista</div>
                    <div className="text-xl font-bold font-mono tabular-nums text-slate-900 mt-0.5">
                      {formatearNumeroVe(fuelDetail.rendimiento.kmLAutopista, 1)} km/L
                    </div>
                    <div className="text-[11px] text-slate-500 font-mono tabular-nums">
                      {fuelDetail.rendimiento.mpgAutopista} MPG
                    </div>
                  </div>
                  <div className="p-3.5 rounded-lg border border-slate-200 bg-slate-50/60">
                    <div className="text-xs text-slate-500">Especificación</div>
                    <div className="text-sm font-bold text-slate-900 mt-1 truncate">
                      {fuelDetail.transmision}
                    </div>
                    <div className="text-[11px] text-slate-500 truncate">
                      {fuelDetail.traccion} · {fuelDetail.combustible}
                    </div>
                  </div>
                </div>

                {/* Simulador de distancia y gasto en gasolina en Venezuela */}
                {fuelDetail.rendimiento.kmLCombinado > 0 && (
                  <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="space-y-1">
                      <label
                        htmlFor="distancia-viaje-km"
                        className="text-xs font-semibold text-slate-800 block"
                      >
                        Simular distancia de viaje (km) — ej. Caracas–Barquisimeto: 350 km
                      </label>
                      <input
                        id="distancia-viaje-km"
                        type="number"
                        min={10}
                        max={5000}
                        value={distanciaKm}
                        onChange={(e) => setDistanciaKm(Math.max(1, Number(e.target.value) || 0))}
                        className="w-40 min-h-[40px] px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-sm font-mono tabular-nums"
                      />
                    </div>

                    {(() => {
                      const litros = distanciaKm / fuelDetail.rendimiento.kmLCombinado;
                      const costoUsd = litros * 0.5; // Tarifa internacional en Venezuela: $0,50/L
                      const costoBs = tasaBcv ? costoUsd * tasaBcv : null;
                      return (
                        <div className="grid grid-cols-3 gap-4 text-right">
                          <div>
                            <div className="text-[11px] text-slate-500">Gasolina est.</div>
                            <div className="text-base font-bold font-mono tabular-nums text-slate-900">
                              {formatearNumeroVe(litros, 1)} L
                            </div>
                          </div>
                          <div>
                            <div className="text-[11px] text-slate-500">Tarifa $0,50/L</div>
                            <div className="text-base font-bold font-mono tabular-nums text-[#00277A]">
                              US$ {formatearNumeroVe(costoUsd, 2)}
                            </div>
                          </div>
                          <div>
                            <div className="text-[11px] text-slate-500">
                              Equiv. Bs. {tasaBcv ? '(BCV)' : ''}
                            </div>
                            <div className="text-base font-bold font-mono tabular-nums text-slate-900">
                              {costoBs !== null ? `Bs. ${formatearNumeroVe(costoBs, 2)}` : '—'}
                            </div>
                          </div>
                        </div>
                      );
                    })()}
                  </div>
                )}
              </div>
            ) : null}
          </section>
        </div>
      )}

      {/* ==================================================================== */}
      {/* TAB 3: RADIO VENEZUELA EN VIVO + BIODIVERSIDAD (iNaturalist)         */}
      {/* ==================================================================== */}
      {tab === 'cultura' && (
        <div className="space-y-6">
          {/* Emisoras de Radio Venezolanas */}
          <section className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
              <div>
                <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <Radio className="w-4 h-4 text-[#00277A]" />
                  <span>Emisoras de Radio Venezolanas en Vivo</span>
                </h2>
                <p className="text-xs text-slate-500">
                  Radio Browser · Transmisiones abiertas de estaciones en Venezuela
                </p>
              </div>
              <input
                type="search"
                value={radioQuery}
                onChange={(e) => setRadioQuery(e.target.value)}
                placeholder="Buscar por nombre, ciudad o género..."
                className="w-full sm:w-64 min-h-[44px] px-3.5 py-2 rounded-lg border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-[#00277A]"
              />
            </div>

            {/* Barra de reproducción activa */}
            {estacionActiva && (
              <div className="p-3.5 rounded-lg bg-[#00277A] text-white flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <Volume2 className="w-5 h-5 text-blue-200 shrink-0" />
                  <div className="min-w-0">
                    <div className="text-sm font-bold truncate">{estacionActiva.nombre}</div>
                    <div className="text-xs text-blue-100 truncate">
                      {estacionActiva.estado} · {estacionActiva.codec}
                      {estacionActiva.bitrate ? ` · ${estacionActiva.bitrate} kbps` : ''}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => reproducirEstacion(estacionActiva)}
                    className="min-h-[40px] px-3.5 py-1.5 rounded-lg bg-white text-[#00277A] text-xs font-semibold inline-flex items-center gap-1.5"
                  >
                    {reproduciendo ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                    <span>{reproduciendo ? 'Pausar' : 'Reproducir'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={detenerRadio}
                    className="min-h-[40px] px-3 py-1.5 rounded-lg border border-white/30 text-white hover:bg-white/10 text-xs font-semibold inline-flex items-center gap-1"
                  >
                    <Square className="w-3.5 h-3.5" />
                    <span>Detener</span>
                  </button>
                </div>
              </div>
            )}

            {errorAudio && (
              <div className="p-3 rounded-lg border border-amber-200 bg-amber-50 text-amber-900 text-xs">
                {errorAudio}
              </div>
            )}

            {errorRadio && (
              <div className="p-3 rounded-lg border border-rose-200 bg-rose-50 text-rose-900 text-xs">
                {errorRadio}
              </div>
            )}

            {cargandoRadio ? (
              <div className="py-8 flex items-center justify-center gap-2 text-xs text-slate-500">
                <Loader2 className="w-4 h-4 animate-spin text-[#00277A]" />
                <span>Cargando directorio de emisoras venezolanas...</span>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {estacionesFiltradas.map((est) => {
                  const activa = estacionActiva?.id === est.id && reproduciendo;
                  return (
                    <button
                      key={est.id}
                      type="button"
                      onClick={() => reproducirEstacion(est)}
                      className={`min-h-[56px] p-3 rounded-lg border text-left transition flex items-center justify-between gap-3 ${
                        activa
                          ? 'border-[#00277A] bg-blue-50/50'
                          : 'border-slate-200 bg-white hover:bg-slate-50'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-slate-900 truncate">{est.nombre}</div>
                        <div className="text-[11px] text-slate-500 truncate mt-0.5">
                          {est.estado}
                          {est.etiquetas.length > 0 ? ` · ${est.etiquetas.slice(0, 2).join(', ')}` : ''}
                        </div>
                      </div>
                      <span className="w-9 h-9 rounded-lg bg-[#00277A] text-white flex items-center justify-center shrink-0">
                        {activa ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </section>

          {/* Biodiversidad de Venezuela (iNaturalist) */}
          <section className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-slate-100 pb-3">
              <div>
                <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <Leaf className="w-4 h-4 text-[#00277A]" />
                  <span>Biodiversidad Documentada de Venezuela</span>
                </h2>
                <p className="text-xs text-slate-500">
                  iNaturalist · {totalEspeciesVe > 0 ? `${totalEspeciesVe.toLocaleString('es-VE')} especies registradas en territorio nacional` : 'Observaciones verificadas de ciencia ciudadana'}
                </p>
              </div>
              <div className="flex items-center gap-1 overflow-x-auto pb-1">
                {GRUPOS_BIODIVERSIDAD.map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => setGrupoBio(g.id)}
                    className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition ${
                      grupoBio === g.id
                        ? 'bg-[#00277A] text-white'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {g.etiqueta}
                  </button>
                ))}
              </div>
            </div>

            {errorBio && (
              <div className="p-3 rounded-lg border border-rose-200 bg-rose-50 text-rose-900 text-xs">
                {errorBio}
              </div>
            )}

            {cargandoBio ? (
              <div className="py-8 flex items-center justify-center gap-2 text-xs text-slate-500">
                <Loader2 className="w-4 h-4 animate-spin text-[#00277A]" />
                <span>Consultando especies observadas en Venezuela...</span>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {especies.map((sp) => {
                  const sinFoto = !sp.fotoUrl || fotosRotas[sp.id];
                  return (
                    <article
                      key={sp.id}
                      className="rounded-lg border border-slate-200 overflow-hidden bg-white flex flex-col"
                    >
                      <div className="h-36 bg-slate-100 overflow-hidden relative">
                        {sinFoto ? (
                          <div className="w-full h-full flex flex-col items-center justify-center text-slate-400 gap-1">
                            <Leaf className="w-6 h-6" />
                            <span className="text-[11px]">{sp.grupo}</span>
                          </div>
                        ) : (
                          <img
                            src={sp.fotoUrl || ''}
                            alt={sp.nombreComun}
                            referrerPolicy="no-referrer"
                            loading="lazy"
                            onError={() =>
                              setFotosRotas((prev) => ({ ...prev, [sp.id]: true }))
                            }
                            className="w-full h-full object-cover"
                          />
                        )}
                      </div>
                      <div className="p-3.5 flex-1 flex flex-col justify-between gap-2">
                        <div>
                          <h3 className="text-sm font-bold text-slate-900 leading-snug">
                            {sp.nombreComun}
                          </h3>
                          <p className="text-xs italic text-slate-500 mt-0.5">
                            {sp.nombreCientifico}
                          </p>
                        </div>
                        <div className="flex items-center justify-between gap-2 text-xs pt-2 border-t border-slate-100">
                          <span className="font-mono tabular-nums text-slate-700">
                            {sp.observaciones.toLocaleString('es-VE')} registros
                          </span>
                          {sp.wikipediaUrl && (
                            <a
                              href={sp.wikipediaUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 font-semibold text-[#00277A] hover:underline"
                            >
                              <span>Ficha</span>
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          )}
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}

      {/* ==================================================================== */}
      {/* TAB 4: DIVISAS, CRIPTO, FERIADOS Y BANCO MUNDIAL                     */}
      {/* ==================================================================== */}
      {tab === 'panorama' && (
        <div className="space-y-6">
          {errorPanorama && (
            <div className="p-4 rounded-lg border border-rose-200 bg-rose-50 text-rose-900 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorPanorama}</span>
            </div>
          )}

          {cargandoPanorama && !panorama ? (
            <div className="bg-white rounded-xl border border-slate-200 py-12 flex items-center justify-center gap-2 text-xs text-slate-500">
              <Loader2 className="w-4 h-4 animate-spin text-[#00277A]" />
              <span>Cargando divisas, criptoactivos, feriados y datos del Banco Mundial...</span>
            </div>
          ) : panorama ? (
            <>
              {/* Indicadores Banco Mundial */}
              {panorama.indicadoresBancoMundial.length > 0 && (
                <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {panorama.indicadoresBancoMundial.map((ind) => (
                    <div
                      key={ind.id}
                      className="bg-white rounded-xl border border-slate-200 p-4 space-y-1"
                    >
                      <div className="text-xs text-slate-500">{ind.etiqueta}</div>
                      <div className="text-2xl font-bold font-mono tabular-nums text-[#00277A]">
                        {ind.valorFormateado}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        Banco Mundial · Serie {ind.anio}
                      </div>
                    </div>
                  ))}
                </section>
              )}

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
                {/* Matriz de Divisas Regionales para Remesas */}
                <section className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                    <div>
                      <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                        <Globe className="w-4 h-4 text-[#00277A]" />
                        <span>Divisas Regionales y Remesas</span>
                      </h2>
                      <p className="text-xs text-slate-500">
                        {panorama.fuentes.divisas}
                        {panorama.divisasFecha ? ` · Corte ${panorama.divisasFecha}` : ''}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <label htmlFor="monto-usd-fx" className="text-xs font-semibold text-slate-600">
                        US$
                      </label>
                      <input
                        id="monto-usd-fx"
                        type="number"
                        min={1}
                        value={montoUsd}
                        onChange={(e) => setMontoUsd(Math.max(1, Number(e.target.value) || 0))}
                        className="w-24 min-h-[38px] px-2.5 py-1 rounded-lg border border-slate-300 text-xs font-mono tabular-nums text-right"
                      />
                    </div>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="border-b border-slate-200 text-slate-500 font-semibold">
                          <th className="py-2 pr-3">Moneda</th>
                          <th className="py-2 pr-3 text-right">1 US$</th>
                          <th className="py-2 text-right">{montoUsd} US$</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {panorama.divisas.map((d) => (
                          <tr key={d.codigo} className="hover:bg-slate-50/70">
                            <td className="py-2.5 pr-3">
                              <span className="font-bold text-slate-900">{d.codigo}</span>
                              <span className="text-slate-500 ml-1.5">{d.nombre}</span>
                            </td>
                            <td className="py-2.5 pr-3 text-right font-mono tabular-nums text-slate-700">
                              {formatearNumeroVe(d.porUnUsd, 2)}
                            </td>
                            <td className="py-2.5 text-right font-mono tabular-nums font-bold text-[#00277A]">
                              {d.simbolo} {formatearNumeroVe(d.porUnUsd * montoUsd, 2)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>

                {/* Criptoactivos + Feriados Nacionales */}
                <div className="space-y-6">
                  <section className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
                    <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                      <div>
                        <h2 className="text-base font-bold text-slate-900">
                          Criptoactivos de Referencia (USD)
                        </h2>
                        <p className="text-xs text-slate-500">{panorama.fuentes.cripto}</p>
                      </div>
                      <button
                        type="button"
                        onClick={cargarPanorama}
                        className="min-h-[38px] px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-[#00277A] hover:bg-slate-50 inline-flex items-center gap-1.5"
                      >
                        <RefreshCw className={`w-3.5 h-3.5 ${cargandoPanorama ? 'animate-spin' : ''}`} />
                        <span>Refrescar</span>
                      </button>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="border-b border-slate-200 text-slate-500 font-semibold">
                            <th className="py-2 pr-3">Activo</th>
                            <th className="py-2 pr-3 text-right">Precio (US$)</th>
                            <th className="py-2 text-right">Var. 24h</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {panorama.cripto.map((c) => {
                            const positivo = (c.cambio24h || 0) >= 0;
                            return (
                              <tr key={c.simbolo} className="hover:bg-slate-50/70">
                                <td className="py-2.5 pr-3">
                                  <span className="font-bold text-slate-900">{c.simbolo}</span>
                                  <span className="text-slate-500 ml-1.5">{c.nombre}</span>
                                </td>
                                <td className="py-2.5 pr-3 text-right font-mono tabular-nums font-bold text-slate-900">
                                  US$ {formatearNumeroVe(c.precioUsd, c.precioUsd < 5 ? 4 : 2)}
                                </td>
                                <td
                                  className={`py-2.5 text-right font-mono tabular-nums font-semibold ${
                                    positivo ? 'text-emerald-700' : 'text-rose-700'
                                  }`}
                                >
                                  {c.cambio24h !== null
                                    ? `${positivo ? '▲ +' : '▼ '}${c.cambio24h.toFixed(2)}%`
                                    : '—'}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </section>

                  <section className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
                    <div className="border-b border-slate-100 pb-3">
                      <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                        <Calendar className="w-4 h-4 text-[#00277A]" />
                        <span>Feriados Oficiales de Venezuela ({panorama.anioFeriados})</span>
                      </h2>
                      <p className="text-xs text-slate-500">{panorama.fuentes.feriados}</p>
                    </div>

                    <ul className="divide-y divide-slate-100 text-xs max-h-72 overflow-y-auto">
                      {panorama.feriados.map((f) => {
                        const proximo = f.fecha >= hoyIso;
                        return (
                          <li
                            key={`${f.fecha}-${f.nombreLocal}`}
                            className="py-2.5 flex items-center justify-between gap-3"
                          >
                            <div className="min-w-0">
                              <span
                                className={`font-semibold ${
                                  proximo ? 'text-slate-900' : 'text-slate-400'
                                }`}
                              >
                                {f.nombreLocal}
                              </span>
                            </div>
                            <span
                              className={`font-mono tabular-nums whitespace-nowrap ${
                                proximo ? 'font-bold text-[#00277A]' : 'text-slate-400'
                              }`}
                            >
                              {formatearFechaVe(f.fecha)}
                            </span>
                          </li>
                        );
                      })}
                    </ul>
                  </section>
                </div>
              </div>
            </>
          ) : null}
        </div>
      )}

      {/* Nota de transparencia de fuentes */}
      <footer className="bg-white rounded-xl border border-slate-200 p-4 text-xs text-slate-600 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <MapPin className="w-4 h-4 text-[#00277A] shrink-0" />
          <span>
            Todas las consultas de este módulo provienen de APIs públicas abiertas sin clave (Open-Meteo, Open Topo Data, USGS, NHTSA, FuelEconomy EPA, Radio Browser, iNaturalist, Currency-API, CoinGecko, Nager.Date y Banco Mundial).
          </span>
        </div>
      </footer>
    </div>
  );
};
