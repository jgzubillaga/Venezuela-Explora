import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AMANO_BTN_PRIMARY,
  AMANO_BTN_SECONDARY,
  AMANO_CARD_CLASS,
  AMANO_INPUT_CLASS,
  AMANO_SUBCARD_CLASS,
  FeedbackNotice,
  MetricHighlightCard,
  PageHeader,
  SegmentedTabs,
  SkeletonCardGrid,
} from '../components/ui/DesignSystem';
import {
  IconBuscar,
  IconCalendarioOrg,
  IconCargando,
  IconCasilla,
  IconClimaSismos,
  IconComunicaciones,
  IconConductor,
  IconDivisas,
  IconEnlaceExterno,
  IconEscudo,
  IconPalmera,
  IconPausa,
  IconPlay,
  IconPulso,
  IconUbicacion,
  IconVehiculos,
  IconViento,
  IconVolumen,
  IconWeb,
} from '../components/brand/AManoIcons';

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

  // TAB 1: CLIMA + ALTITUD + SISMOS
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

  // TAB 2: VEHÍCULOS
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

  // TAB 3: RADIO + BIODIVERSIDAD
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

  // TAB 4: PANORAMA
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

      <SegmentedTabs
        ariaLabel="Secciones de datos en vivo"
        activeId={tab}
        onChange={setTab}
        items={[
          { id: 'clima', label: 'Clima y Sismos', icono: IconClimaSismos },
          { id: 'vehiculos', label: 'Vehículos y Gasolina', icono: IconConductor },
          { id: 'cultura', label: 'Radio VE y Fauna', icono: IconComunicaciones },
          { id: 'panorama', label: 'Divisas, Cripto y Feriados', icono: IconDivisas },
        ]}
      />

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

      {/* TAB 1: CLIMA + ALTITUD + SISMOS */}
      {tab === 'clima' && (
        <div className="space-y-6">
          <section className={`${AMANO_CARD_CLASS} p-5 space-y-5`}>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#E2E7EE] dark:border-[#233854] pb-4">
              <div>
                <h2 className="text-base font-black text-[#102A43] dark:text-[#F5F7FA]">
                  Pronóstico Meteorológico y Altitud SRTM
                </h2>
                <p className="text-xs text-[#627D98] dark:text-[#8EA4BE]">
                  Open-Meteo · Open Topo Data · 24 entidades federales
                </p>
              </div>
              <div className="flex items-center gap-2">
                <select
                  aria-label="Seleccionar estado de Venezuela"
                  value={estadoId}
                  onChange={(e) => setEstadoId(e.target.value)}
                  className={`${AMANO_INPUT_CLASS} sm:w-56`}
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
                  className={`${AMANO_BTN_SECONDARY} whitespace-nowrap shrink-0`}
                >
                  <IconCargando className={`w-4 h-4 ${cargandoClima ? 'animate-spin' : ''}`} />
                  <span>Actualizar</span>
                </button>
              </div>
            </div>

            {errorClima && (
              <FeedbackNotice tipo="error" texto={errorClima} onCerrar={() => setErrorClima(null)} />
            )}

            {cargandoClima && !climaData?.clima ? (
              <SkeletonCardGrid count={3} columns={3} />
            ) : climaData?.clima ? (
              <div className="space-y-5">
                <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 pt-1">
                  <MetricHighlightCard
                    etiqueta={climaData.clima.estado.capital}
                    valor={
                      climaData.clima.actual.temperatura !== null
                        ? `${Math.round(climaData.clima.actual.temperatura)}°C`
                        : '—'
                    }
                    detalle={climaData.clima.actual.descripcion}
                    tono="petroleo"
                  />

                  <MetricHighlightCard
                    etiqueta="Sensación térmica"
                    valor={
                      climaData.clima.actual.sensacionTermica !== null
                        ? `${Math.round(climaData.clima.actual.sensacionTermica)}°C`
                        : '—'
                    }
                    detalle={`Humedad ${climaData.clima.actual.humedad ?? '—'}%`}
                  />

                  <MetricHighlightCard
                    etiqueta="Viento actual"
                    valor={
                      <span className="inline-flex items-center gap-1.5">
                        <IconViento className="w-4 h-4 text-[#1456A0] dark:text-[#63A4FF]" />
                        <span>
                          {climaData.clima.actual.vientoKmh !== null
                            ? `${climaData.clima.actual.vientoKmh} km/h`
                            : '—'}
                        </span>
                      </span>
                    }
                    detalle={`Lluvia ${climaData.clima.actual.precipitacionMm} mm`}
                  />

                  <MetricHighlightCard
                    etiqueta="Altitud (SRTM)"
                    valor={
                      climaData.clima.elevacionMetros !== null
                        ? `${climaData.clima.elevacionMetros.toLocaleString('es-VE')} m`
                        : '—'
                    }
                    detalle="sobre el nivel del mar"
                  />

                  <div className={`${AMANO_SUBCARD_CLASS} p-4 col-span-2 lg:col-span-1`}>
                    <div className="text-[11px] font-bold uppercase tracking-wide text-[#627D98] dark:text-[#8EA4BE]">
                      Ciclo solar hoy
                    </div>
                    <div className="text-sm font-black tabular-nums text-[#102A43] dark:text-[#F5F7FA] mt-1.5">
                      Sol: {formatearHoraCorta(climaData.clima.pronostico[0]?.amanecer || null)}
                    </div>
                    <div className="text-sm font-bold tabular-nums text-[#334E68] dark:text-[#CBD5E1] mt-0.5">
                      Ocaso: {formatearHoraCorta(climaData.clima.pronostico[0]?.atardecer || null)}
                    </div>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-[#E2E7EE] dark:border-[#233854] text-[#627D98] dark:text-[#8EA4BE] font-bold">
                        <th className="py-2.5 pr-4">Fecha</th>
                        <th className="py-2.5 pr-4">Condición</th>
                        <th className="py-2.5 pr-4 text-right">Mín / Máx</th>
                        <th className="py-2.5 pr-4 text-right">Prob. lluvia</th>
                        <th className="py-2.5 text-right">Índice UV máx.</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E2E7EE] dark:divide-[#233854]">
                      {climaData.clima.pronostico.map((dia) => (
                        <tr key={dia.fecha} className="hover:bg-[#F1F3F6]/70 dark:hover:bg-[#1B2F4A]/50">
                          <td className="py-2.5 pr-4 font-bold text-[#102A43] dark:text-[#F5F7FA] whitespace-nowrap">
                            {formatearFechaVe(dia.fecha)}
                          </td>
                          <td className="py-2.5 pr-4 text-[#334E68] dark:text-[#CBD5E1]">{dia.descripcion}</td>
                          <td className="py-2.5 pr-4 text-right tabular-nums text-[#102A43] dark:text-[#F5F7FA]">
                            {dia.tempMin !== null ? Math.round(dia.tempMin) : '—'}° /{' '}
                            <strong>{dia.tempMax !== null ? Math.round(dia.tempMax) : '—'}°C</strong>
                          </td>
                          <td className="py-2.5 pr-4 text-right tabular-nums text-[#334E68] dark:text-[#CBD5E1]">
                            {dia.probLluvia !== null ? `${dia.probLluvia}%` : '—'}
                          </td>
                          <td className="py-2.5 text-right tabular-nums text-[#334E68] dark:text-[#CBD5E1]">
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

          <section className={`${AMANO_CARD_CLASS} p-5 space-y-4`}>
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E7EE] dark:border-[#233854] pb-3">
              <div>
                <h2 className="text-base font-black text-[#102A43] dark:text-[#F5F7FA] flex items-center gap-2">
                  <IconPulso className="w-4 h-4 text-[#1456A0] dark:text-[#63A4FF]" />
                  <span>Actividad Sísmica Reciente — Venezuela y Caribe</span>
                </h2>
                <p className="text-xs text-[#627D98] dark:text-[#8EA4BE]">
                  Fuente en vivo: {climaData?.fuenteSismos || 'USGS Earthquake Hazards Program'} · Cuadrante 0.5°N–15.5°N, 74°O–59°O
                </p>
              </div>
            </div>

            {climaData && climaData.sismos.length === 0 ? (
              <p className="text-xs text-[#627D98] dark:text-[#8EA4BE] py-4">
                No se registran sismos recientes reportados por USGS en el cuadrante nacional.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-[#E2E7EE] dark:border-[#233854] text-[#627D98] dark:text-[#8EA4BE] font-bold">
                      <th className="py-2.5 pr-3">Magnitud</th>
                      <th className="py-2.5 pr-3">Ubicación reportada</th>
                      <th className="py-2.5 pr-3 text-right">Profundidad</th>
                      <th className="py-2.5 pr-3 text-right">Fecha y hora (VE)</th>
                      <th className="py-2.5 text-right">Detalle</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E7EE] dark:divide-[#233854]">
                    {(climaData?.sismos || []).map((s) => {
                      const esFuerte = (s.magnitud || 0) >= 4.5;
                      return (
                        <tr key={s.id} className="hover:bg-[#F1F3F6]/70 dark:hover:bg-[#1B2F4A]/50">
                          <td className="py-2.5 pr-3 tabular-nums whitespace-nowrap">
                            <span
                              className={`font-black ${
                                esFuerte
                                  ? 'text-[#B91C2E] dark:text-[#E34A59]'
                                  : 'text-[#1456A0] dark:text-[#63A4FF]'
                              }`}
                            >
                              M {s.magnitud !== null ? s.magnitud.toFixed(1) : '—'}
                            </span>
                            {esFuerte && (
                              <span className="ml-1.5 text-[11px] font-bold text-[#B91C2E] dark:text-[#E34A59]">
                                Moderado/Alto
                              </span>
                            )}
                          </td>
                          <td className="py-2.5 pr-3 text-[#102A43] dark:text-[#F5F7FA]">{s.lugar}</td>
                          <td className="py-2.5 pr-3 text-right tabular-nums text-[#627D98] dark:text-[#8EA4BE] whitespace-nowrap">
                            {s.profundidadKm !== null ? `${s.profundidadKm} km` : '—'}
                          </td>
                          <td className="py-2.5 pr-3 text-right tabular-nums text-[#627D98] dark:text-[#8EA4BE] whitespace-nowrap">
                            {formatearFechaHoraVe(s.fechaIso)}
                          </td>
                          <td className="py-2.5 text-right whitespace-nowrap">
                            {s.urlOficial ? (
                              <a
                                href={s.urlOficial}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 font-bold text-[#1456A0] dark:text-[#63A4FF] hover:underline"
                              >
                                <span>USGS</span>
                                <IconEnlaceExterno className="w-3 h-3" />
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

      {/* TAB 2: VEHÍCULOS */}
      {tab === 'vehiculos' && (
        <div className="space-y-6">
          <section className={`${AMANO_CARD_CLASS} p-5 space-y-4`}>
            <div className="border-b border-[#E2E7EE] dark:border-[#233854] pb-3">
              <h2 className="text-base font-black text-[#102A43] dark:text-[#F5F7FA]">
                Decodificador de VIN (Serial de Carrocería) y Alertas de Seguridad
              </h2>
              <p className="text-xs text-[#627D98] dark:text-[#8EA4BE]">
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
                className={`${AMANO_INPUT_CLASS} flex-1 font-mono tabular-nums tracking-wider uppercase`}
              />
              <button
                type="submit"
                disabled={cargandoVin || vinInput.trim().length < 17}
                className={`${AMANO_BTN_PRIMARY} whitespace-nowrap shrink-0`}
              >
                {cargandoVin ? (
                  <IconCargando className="w-4 h-4 animate-spin amano-icon-on-accent" />
                ) : (
                  <IconBuscar className="w-4 h-4 amano-icon-on-accent" />
                )}
                <span>Decodificar VIN</span>
              </button>
            </form>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="text-[#627D98] dark:text-[#8EA4BE]">Probar ejemplos reales:</span>
              {VINS_EJEMPLO.map((ej) => (
                <button
                  key={ej.vin}
                  type="button"
                  onClick={() => consultarVin(ej.vin)}
                  className={`${AMANO_BTN_SECONDARY} !min-h-[36px] !px-3 !py-1 !text-xs`}
                >
                  {ej.etiqueta}
                </button>
              ))}
            </div>

            {errorVin && <FeedbackNotice tipo="error" texto={errorVin} onCerrar={() => setErrorVin(null)} />}

            {vinResult && (
              <div className="space-y-4 pt-2 border-t border-[#E2E7EE] dark:border-[#233854]">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <div>
                    <h3 className="text-lg font-black text-[#1456A0] dark:text-[#63A4FF]">
                      {vinResult.vehiculo.anio} {vinResult.vehiculo.marca} {vinResult.vehiculo.modelo}
                    </h3>
                    <p className="text-xs text-[#627D98] dark:text-[#8EA4BE]">
                      {vinResult.vehiculo.fabricante} · {vinResult.vehiculo.carroceria}
                    </p>
                  </div>
                  <span className="font-mono tabular-nums text-xs font-bold text-[#334E68] dark:text-[#CBD5E1]">
                    VIN: {vinResult.vin}
                  </span>
                </div>

                <dl className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs border-y border-[#E2E7EE] dark:border-[#233854] py-3">
                  <div>
                    <dt className="text-[#627D98] dark:text-[#8EA4BE]">Motor / Cilindros</dt>
                    <dd className="font-bold text-[#102A43] dark:text-[#F5F7FA] tabular-nums mt-0.5">
                      {vinResult.vehiculo.cilindradaLitros ? `${vinResult.vehiculo.cilindradaLitros} L` : '—'}
                      {vinResult.vehiculo.cilindros ? ` · ${vinResult.vehiculo.cilindros} cil.` : ''}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#627D98] dark:text-[#8EA4BE]">Combustible</dt>
                    <dd className="font-bold text-[#102A43] dark:text-[#F5F7FA] mt-0.5">
                      {vinResult.vehiculo.combustible}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#627D98] dark:text-[#8EA4BE]">Tracción / Caja</dt>
                    <dd className="font-bold text-[#102A43] dark:text-[#F5F7FA] mt-0.5">
                      {vinResult.vehiculo.traccion} · {vinResult.vehiculo.transmision}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#627D98] dark:text-[#8EA4BE]">Planta de ensamblaje</dt>
                    <dd className="font-bold text-[#102A43] dark:text-[#F5F7FA] mt-0.5">
                      {[vinResult.vehiculo.ciudadPlanta, vinResult.vehiculo.paisPlanta]
                        .filter(Boolean)
                        .join(', ')}
                    </dd>
                  </div>
                </dl>

                <div className="space-y-2">
                  <h4 className="text-xs font-black text-[#102A43] dark:text-[#F5F7FA] flex items-center gap-1.5">
                    <IconEscudo className="w-4 h-4 text-[#1456A0] dark:text-[#63A4FF]" />
                    <span>Llamados a revisión de seguridad NHTSA ({vinResult.recalls.length})</span>
                  </h4>
                  {vinResult.recalls.length === 0 ? (
                    <FeedbackNotice
                      tipo="exito"
                      texto="No se encontraron campañas de recall registradas en NHTSA para este año, marca y modelo."
                    />
                  ) : (
                    <div className="divide-y divide-[#E2E7EE] dark:divide-[#233854] border border-[#E2E7EE] dark:border-[#233854] rounded-xl overflow-hidden">
                      {vinResult.recalls.slice(0, 6).map((rec, idx) => (
                        <div key={`${rec.campana}-${idx}`} className="p-3.5 text-xs space-y-1 bg-white dark:bg-[#14243A]">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="font-bold text-[#102A43] dark:text-[#F5F7FA]">{rec.componente}</span>
                            <span className="font-mono tabular-nums text-[#627D98] dark:text-[#8EA4BE]">
                              Campaña {rec.campana} · {rec.fechaReporte}
                            </span>
                          </div>
                          <p className="text-[#334E68] dark:text-[#CBD5E1] leading-relaxed">{rec.resumen}</p>
                          {rec.remedio && (
                            <p className="text-[#627D98] dark:text-[#8EA4BE]">
                              <strong className="text-[#102A43] dark:text-[#F5F7FA]">Remedio:</strong> {rec.remedio}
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

          <section className={`${AMANO_CARD_CLASS} p-5 space-y-4`}>
            <div className="border-b border-[#E2E7EE] dark:border-[#233854] pb-3">
              <h2 className="text-base font-black text-[#102A43] dark:text-[#F5F7FA] flex items-center gap-2">
                <IconVehiculos className="w-4 h-4 text-[#1456A0] dark:text-[#63A4FF]" />
                <span>Rendimiento de Combustible y Costo de Viaje en Venezuela</span>
              </h2>
              <p className="text-xs text-[#627D98] dark:text-[#8EA4BE]">
                FuelEconomy.gov (EPA) · Conversión automática a km/L y cálculo de gasolina internacional ($0,50/L) con tasa BCV.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div>
                <label className="block text-xs font-bold text-[#334E68] dark:text-[#CBD5E1] mb-1">Año</label>
                <select
                  value={fuelYear}
                  onChange={(e) => setFuelYear(Number(e.target.value))}
                  className={`${AMANO_INPUT_CLASS} tabular-nums`}
                >
                  {ANIOS_FUEL.map((a) => (
                    <option key={a} value={a}>
                      {a}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#334E68] dark:text-[#CBD5E1] mb-1">Marca</label>
                <select
                  value={fuelMake}
                  onChange={(e) => setFuelMake(e.target.value)}
                  className={AMANO_INPUT_CLASS}
                >
                  {fuelMakes.map((m) => (
                    <option key={m.value} value={m.value}>
                      {m.text}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#334E68] dark:text-[#CBD5E1] mb-1">Modelo</label>
                <select
                  value={fuelModel}
                  onChange={(e) => setFuelModel(e.target.value)}
                  className={AMANO_INPUT_CLASS}
                >
                  {fuelModels.map((m) => (
                    <option key={m.value} value={m.value}>
                      {m.text}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#334E68] dark:text-[#CBD5E1] mb-1">Versión</label>
                <select
                  value={fuelVehicleId}
                  onChange={(e) => setFuelVehicleId(e.target.value)}
                  className={AMANO_INPUT_CLASS}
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
              <div className="py-6 flex items-center gap-2 text-xs text-[#627D98] dark:text-[#8EA4BE]">
                <IconCargando className="w-4 h-4 animate-spin text-[#1456A0] dark:text-[#63A4FF]" />
                <span>Consultando ficha de consumo EPA...</span>
              </div>
            ) : fuelDetail ? (
              <div className="space-y-4 pt-2 border-t border-[#E2E7EE] dark:border-[#233854]">
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                  <MetricHighlightCard
                    etiqueta="Combinado"
                    valor={`${formatearNumeroVe(fuelDetail.rendimiento.kmLCombinado, 1)} km/L`}
                    detalle={`${fuelDetail.rendimiento.litrosPor100Km ?? '—'} L / 100 km`}
                    tono="oliva"
                  />
                  <MetricHighlightCard
                    etiqueta="Ciudad"
                    valor={`${formatearNumeroVe(fuelDetail.rendimiento.kmLCiudad, 1)} km/L`}
                    detalle={`${fuelDetail.rendimiento.mpgCiudad} MPG`}
                  />
                  <MetricHighlightCard
                    etiqueta="Autopista"
                    valor={`${formatearNumeroVe(fuelDetail.rendimiento.kmLAutopista, 1)} km/L`}
                    detalle={`${fuelDetail.rendimiento.mpgAutopista} MPG`}
                  />
                  <div className={`${AMANO_SUBCARD_CLASS} p-4`}>
                    <div className="text-[11px] font-bold uppercase tracking-wide text-[#627D98] dark:text-[#8EA4BE]">
                      Especificación
                    </div>
                    <div className="text-sm font-black text-[#102A43] dark:text-[#F5F7FA] mt-1 truncate">
                      {fuelDetail.transmision}
                    </div>
                    <div className="text-xs text-[#627D98] dark:text-[#8EA4BE] truncate mt-0.5">
                      {fuelDetail.traccion} · {fuelDetail.combustible}
                    </div>
                  </div>
                </div>

                {fuelDetail.rendimiento.kmLCombinado > 0 && (
                  <div className={`${AMANO_SUBCARD_CLASS} p-4 flex flex-col md:flex-row md:items-center justify-between gap-4`}>
                    <div className="space-y-1">
                      <label
                        htmlFor="distancia-viaje-km"
                        className="text-xs font-bold text-[#102A43] dark:text-[#F5F7FA] block"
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
                        className={`${AMANO_INPUT_CLASS} !w-40 tabular-nums`}
                      />
                    </div>

                    {(() => {
                      const litros = distanciaKm / fuelDetail.rendimiento.kmLCombinado;
                      const costoUsd = litros * 0.5;
                      const costoBs = tasaBcv ? costoUsd * tasaBcv : null;
                      return (
                        <div className="grid grid-cols-3 gap-4 text-right">
                          <div>
                            <div className="text-[11px] text-[#627D98] dark:text-[#8EA4BE]">Gasolina est.</div>
                            <div className="text-base font-black tabular-nums text-[#102A43] dark:text-[#F5F7FA]">
                              {formatearNumeroVe(litros, 1)} L
                            </div>
                          </div>
                          <div>
                            <div className="text-[11px] text-[#627D98] dark:text-[#8EA4BE]">Tarifa $0,50/L</div>
                            <div className="text-base font-black tabular-nums text-[#1456A0] dark:text-[#63A4FF]">
                              US$ {formatearNumeroVe(costoUsd, 2)}
                            </div>
                          </div>
                          <div>
                            <div className="text-[11px] text-[#627D98] dark:text-[#8EA4BE]">
                              Equiv. Bs. {tasaBcv ? '(BCV)' : ''}
                            </div>
                            <div className="text-base font-black tabular-nums text-[#102A43] dark:text-[#F5F7FA]">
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

      {/* TAB 3: RADIO + BIODIVERSIDAD */}
      {tab === 'cultura' && (
        <div className="space-y-6">
          <section className={`${AMANO_CARD_CLASS} p-5 space-y-4`}>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#E2E7EE] dark:border-[#233854] pb-3">
              <div>
                <h2 className="text-base font-black text-[#102A43] dark:text-[#F5F7FA] flex items-center gap-2">
                  <IconComunicaciones className="w-4 h-4 text-[#1456A0] dark:text-[#63A4FF]" />
                  <span>Emisoras de Radio Venezolanas en Vivo</span>
                </h2>
                <p className="text-xs text-[#627D98] dark:text-[#8EA4BE]">
                  Radio Browser · Transmisiones abiertas de estaciones en Venezuela
                </p>
              </div>
              <input
                type="search"
                value={radioQuery}
                onChange={(e) => setRadioQuery(e.target.value)}
                placeholder="Buscar por nombre, ciudad o género..."
                className={`${AMANO_INPUT_CLASS} sm:!w-64`}
              />
            </div>

            {estacionActiva && (
              <div className="p-3.5 rounded-xl bg-[#102A43] dark:bg-[#1B2F4A] text-white flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <IconVolumen className="w-5 h-5 amano-icon-on-accent shrink-0" />
                  <div className="min-w-0">
                    <div className="text-sm font-black truncate">{estacionActiva.nombre}</div>
                    <div className="text-xs text-[#CBD5E1] truncate">
                      {estacionActiva.estado} · {estacionActiva.codec}
                      {estacionActiva.bitrate ? ` · ${estacionActiva.bitrate} kbps` : ''}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => reproducirEstacion(estacionActiva)}
                    className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-[#F5C928] text-[#102A43] text-xs font-black inline-flex items-center gap-1.5"
                  >
                    {reproduciendo ? <IconPausa className="w-3.5 h-3.5" /> : <IconPlay className="w-3.5 h-3.5" />}
                    <span>{reproduciendo ? 'Pausar' : 'Reproducir'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={detenerRadio}
                    className="min-h-[40px] px-3 py-1.5 rounded-xl border border-white/30 text-white hover:bg-white/10 text-xs font-bold inline-flex items-center gap-1"
                  >
                    <IconCasilla className="w-3.5 h-3.5 amano-icon-on-accent" />
                    <span>Detener</span>
                  </button>
                </div>
              </div>
            )}

            {errorAudio && (
              <FeedbackNotice tipo="alerta" texto={errorAudio} onCerrar={() => setErrorAudio(null)} />
            )}

            {errorRadio && (
              <FeedbackNotice tipo="error" texto={errorRadio} onCerrar={() => setErrorRadio(null)} />
            )}

            {cargandoRadio ? (
              <SkeletonCardGrid count={6} columns={3} />
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {estacionesFiltradas.map((est) => {
                  const activa = estacionActiva?.id === est.id && reproduciendo;
                  return (
                    <button
                      key={est.id}
                      type="button"
                      onClick={() => reproducirEstacion(est)}
                      className={`min-h-[56px] p-3 rounded-xl border text-left transition flex items-center justify-between gap-3 ${
                        activa
                          ? 'border-[#1456A0] dark:border-[#63A4FF] bg-[#1456A0]/10 dark:bg-[#3979C9]/18'
                          : 'border-[#E2E7EE] dark:border-[#233854] bg-white dark:bg-[#14243A] hover:border-[#1456A0] dark:hover:border-[#63A4FF]'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-[#102A43] dark:text-[#F5F7FA] truncate">
                          {est.nombre}
                        </div>
                        <div className="text-[11px] text-[#627D98] dark:text-[#8EA4BE] truncate mt-0.5">
                          {est.estado}
                          {est.etiquetas.length > 0 ? ` · ${est.etiquetas.slice(0, 2).join(', ')}` : ''}
                        </div>
                      </div>
                      <span className="w-9 h-9 rounded-lg bg-[#1456A0] dark:bg-[#3979C9] text-white flex items-center justify-center shrink-0">
                        {activa ? (
                          <IconPausa className="w-4 h-4 amano-icon-on-accent" />
                        ) : (
                          <IconPlay className="w-4 h-4 amano-icon-on-accent" />
                        )}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </section>

          <section className={`${AMANO_CARD_CLASS} p-5 space-y-4`}>
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-[#E2E7EE] dark:border-[#233854] pb-3">
              <div>
                <h2 className="text-base font-black text-[#102A43] dark:text-[#F5F7FA] flex items-center gap-2">
                  <IconPalmera className="w-4 h-4 text-[#1456A0] dark:text-[#63A4FF]" />
                  <span>Biodiversidad Documentada de Venezuela</span>
                </h2>
                <p className="text-xs text-[#627D98] dark:text-[#8EA4BE]">
                  iNaturalist ·{' '}
                  {totalEspeciesVe > 0
                    ? `${totalEspeciesVe.toLocaleString('es-VE')} especies registradas en territorio nacional`
                    : 'Observaciones verificadas de ciencia ciudadana'}
                </p>
              </div>
              <SegmentedTabs
                ariaLabel="Grupos de biodiversidad"
                activeId={grupoBio}
                onChange={setGrupoBio}
                items={GRUPOS_BIODIVERSIDAD.map((g) => ({ id: g.id, label: g.etiqueta }))}
              />
            </div>

            {errorBio && <FeedbackNotice tipo="error" texto={errorBio} onCerrar={() => setErrorBio(null)} />}

            {cargandoBio ? (
              <SkeletonCardGrid count={6} columns={3} />
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {especies.map((sp) => {
                  const sinFoto = !sp.fotoUrl || fotosRotas[sp.id];
                  return (
                    <article
                      key={sp.id}
                      className={`${AMANO_SUBCARD_CLASS} overflow-hidden flex flex-col`}
                    >
                      <div className="h-36 bg-[#F1F3F6] dark:bg-[#1B2F4A] overflow-hidden relative">
                        {sinFoto ? (
                          <div className="w-full h-full flex flex-col items-center justify-center text-[#627D98] dark:text-[#8EA4BE] gap-1">
                            <IconPalmera className="w-6 h-6" />
                            <span className="text-[11px]">{sp.grupo}</span>
                          </div>
                        ) : (
                          <img
                            src={sp.fotoUrl || ''}
                            alt={sp.nombreComun}
                            referrerPolicy="no-referrer"
                            loading="lazy"
                            onError={() => setFotosRotas((prev) => ({ ...prev, [sp.id]: true }))}
                            className="w-full h-full object-cover"
                          />
                        )}
                      </div>
                      <div className="p-3.5 flex-1 flex flex-col justify-between gap-2">
                        <div>
                          <h3 className="text-sm font-black text-[#102A43] dark:text-[#F5F7FA] leading-snug">
                            {sp.nombreComun}
                          </h3>
                          <p className="text-xs italic text-[#627D98] dark:text-[#8EA4BE] mt-0.5">
                            {sp.nombreCientifico}
                          </p>
                        </div>
                        <div className="flex items-center justify-between gap-2 text-xs pt-2 border-t border-[#E2E7EE] dark:border-[#233854]">
                          <span className="tabular-nums text-[#334E68] dark:text-[#CBD5E1]">
                            {sp.observaciones.toLocaleString('es-VE')} registros
                          </span>
                          {sp.wikipediaUrl && (
                            <a
                              href={sp.wikipediaUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 font-bold text-[#1456A0] dark:text-[#63A4FF] hover:underline"
                            >
                              <span>Ficha</span>
                              <IconEnlaceExterno className="w-3 h-3" />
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

      {/* TAB 4: DIVISAS, CRIPTO, FERIADOS Y BANCO MUNDIAL */}
      {tab === 'panorama' && (
        <div className="space-y-6">
          {errorPanorama && (
            <FeedbackNotice tipo="error" texto={errorPanorama} onCerrar={() => setErrorPanorama(null)} />
          )}

          {cargandoPanorama && !panorama ? (
            <SkeletonCardGrid count={6} columns={3} />
          ) : panorama ? (
            <>
              {panorama.indicadoresBancoMundial.length > 0 && (
                <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {panorama.indicadoresBancoMundial.map((ind, idx) => (
                    <MetricHighlightCard
                      key={ind.id}
                      etiqueta={ind.etiqueta}
                      valor={ind.valorFormateado}
                      detalle={`Banco Mundial · Serie ${ind.anio}`}
                      tono={idx === 0 ? 'petroleo' : 'neutro'}
                    />
                  ))}
                </section>
              )}

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
                <section className={`${AMANO_CARD_CLASS} p-5 space-y-4`}>
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E7EE] dark:border-[#233854] pb-3">
                    <div>
                      <h2 className="text-base font-black text-[#102A43] dark:text-[#F5F7FA] flex items-center gap-2">
                        <IconWeb className="w-4 h-4 text-[#1456A0] dark:text-[#63A4FF]" />
                        <span>Divisas Regionales y Remesas</span>
                      </h2>
                      <p className="text-xs text-[#627D98] dark:text-[#8EA4BE]">
                        {panorama.fuentes.divisas}
                        {panorama.divisasFecha ? ` · Corte ${panorama.divisasFecha}` : ''}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <label htmlFor="monto-usd-fx" className="text-xs font-bold text-[#334E68] dark:text-[#CBD5E1]">
                        US$
                      </label>
                      <input
                        id="monto-usd-fx"
                        type="number"
                        min={1}
                        value={montoUsd}
                        onChange={(e) => setMontoUsd(Math.max(1, Number(e.target.value) || 0))}
                        className={`${AMANO_INPUT_CLASS} !w-24 !min-h-[38px] tabular-nums text-right`}
                      />
                    </div>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="border-b border-[#E2E7EE] dark:border-[#233854] text-[#627D98] dark:text-[#8EA4BE] font-bold">
                          <th className="py-2 pr-3">Moneda</th>
                          <th className="py-2 pr-3 text-right">1 US$</th>
                          <th className="py-2 text-right">{montoUsd} US$</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E2E7EE] dark:divide-[#233854]">
                        {panorama.divisas.map((d) => (
                          <tr key={d.codigo} className="hover:bg-[#F1F3F6]/70 dark:hover:bg-[#1B2F4A]/50">
                            <td className="py-2.5 pr-3">
                              <span className="font-black text-[#102A43] dark:text-[#F5F7FA]">{d.codigo}</span>
                              <span className="text-[#627D98] dark:text-[#8EA4BE] ml-1.5">{d.nombre}</span>
                            </td>
                            <td className="py-2.5 pr-3 text-right tabular-nums text-[#334E68] dark:text-[#CBD5E1]">
                              {formatearNumeroVe(d.porUnUsd, 2)}
                            </td>
                            <td className="py-2.5 text-right tabular-nums font-black text-[#1456A0] dark:text-[#63A4FF]">
                              {d.simbolo} {formatearNumeroVe(d.porUnUsd * montoUsd, 2)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>

                <div className="space-y-6">
                  <section className={`${AMANO_CARD_CLASS} p-5 space-y-3`}>
                    <div className="flex items-center justify-between border-b border-[#E2E7EE] dark:border-[#233854] pb-3">
                      <div>
                        <h2 className="text-base font-black text-[#102A43] dark:text-[#F5F7FA]">
                          Criptoactivos de Referencia (USD)
                        </h2>
                        <p className="text-xs text-[#627D98] dark:text-[#8EA4BE]">{panorama.fuentes.cripto}</p>
                      </div>
                      <button
                        type="button"
                        onClick={cargarPanorama}
                        className={`${AMANO_BTN_SECONDARY} !min-h-[38px] !text-xs`}
                      >
                        <IconCargando className={`w-3.5 h-3.5 ${cargandoPanorama ? 'animate-spin' : ''}`} />
                        <span>Refrescar</span>
                      </button>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="border-b border-[#E2E7EE] dark:border-[#233854] text-[#627D98] dark:text-[#8EA4BE] font-bold">
                            <th className="py-2 pr-3">Activo</th>
                            <th className="py-2 pr-3 text-right">Precio (US$)</th>
                            <th className="py-2 text-right">Var. 24h</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#E2E7EE] dark:divide-[#233854]">
                          {panorama.cripto.map((c) => {
                            const positivo = (c.cambio24h || 0) >= 0;
                            return (
                              <tr key={c.simbolo} className="hover:bg-[#F1F3F6]/70 dark:hover:bg-[#1B2F4A]/50">
                                <td className="py-2.5 pr-3">
                                  <span className="font-black text-[#102A43] dark:text-[#F5F7FA]">{c.simbolo}</span>
                                  <span className="text-[#627D98] dark:text-[#8EA4BE] ml-1.5">{c.nombre}</span>
                                </td>
                                <td className="py-2.5 pr-3 text-right tabular-nums font-bold text-[#102A43] dark:text-[#F5F7FA]">
                                  US$ {formatearNumeroVe(c.precioUsd, c.precioUsd < 5 ? 4 : 2)}
                                </td>
                                <td
                                  className={`py-2.5 text-right tabular-nums font-bold ${
                                    positivo
                                      ? 'text-[#1456A0] dark:text-[#63A4FF]'
                                      : 'text-[#B91C2E] dark:text-[#E34A59]'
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

                  <section className={`${AMANO_CARD_CLASS} p-5 space-y-3`}>
                    <div className="border-b border-[#E2E7EE] dark:border-[#233854] pb-3">
                      <h2 className="text-base font-black text-[#102A43] dark:text-[#F5F7FA] flex items-center gap-2">
                        <IconCalendarioOrg className="w-4 h-4 text-[#1456A0] dark:text-[#63A4FF]" />
                        <span>Feriados Oficiales de Venezuela ({panorama.anioFeriados})</span>
                      </h2>
                      <p className="text-xs text-[#627D98] dark:text-[#8EA4BE]">{panorama.fuentes.feriados}</p>
                    </div>

                    <ul className="divide-y divide-[#E2E7EE] dark:divide-[#233854] text-xs max-h-72 overflow-y-auto">
                      {panorama.feriados.map((f) => {
                        const proximo = f.fecha >= hoyIso;
                        return (
                          <li
                            key={`${f.fecha}-${f.nombreLocal}`}
                            className="py-2.5 flex items-center justify-between gap-3"
                          >
                            <div className="min-w-0">
                              <span
                                className={`font-bold ${
                                  proximo
                                    ? 'text-[#102A43] dark:text-[#F5F7FA]'
                                    : 'text-[#627D98]/75 dark:text-[#8EA4BE]/60'
                                }`}
                              >
                                {f.nombreLocal}
                              </span>
                            </div>
                            <span
                              className={`tabular-nums whitespace-nowrap ${
                                proximo
                                  ? 'font-black text-[#1456A0] dark:text-[#63A4FF]'
                                  : 'text-[#627D98]/75 dark:text-[#8EA4BE]/60'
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

      <footer className={`${AMANO_CARD_CLASS} p-4 text-xs text-[#334E68] dark:text-[#CBD5E1] flex flex-wrap items-center justify-between gap-2`}>
        <div className="flex items-center gap-2">
          <IconUbicacion className="w-4 h-4 text-[#1456A0] dark:text-[#63A4FF] shrink-0" />
          <span>
            Todas las consultas de este módulo provienen de APIs públicas abiertas sin clave (Open-Meteo, Open Topo Data, USGS, NHTSA, FuelEconomy EPA, Radio Browser, iNaturalist, Currency-API, CoinGecko, Nager.Date y Banco Mundial).
          </span>
        </div>
      </footer>
    </div>
  );
};
