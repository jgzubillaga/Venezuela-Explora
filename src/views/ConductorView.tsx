import React, { useEffect, useMemo, useState } from 'react';
import {
  Car,
  ArrowLeftRight,
  Fuel,
  CheckSquare,
  Square,
  AlertTriangle,
  Star,
  Clock,
  Route,
  Users,
  ShieldCheck,
  Search,
} from 'lucide-react';
import { PageHeader } from '../components/ui/DesignSystem';
import {
  CIUDADES_CARRETERA_VE,
  TIPOS_VEHICULO_VE,
  CHECKLIST_DOCUMENTOS_CONDUCTOR,
  INFRACCIONES_INTT,
  calcularDistanciaCarreteraKm,
} from '../data/conductorData';
import { obtenerTasasOffline } from '../services/favoritosService';
import { useFavoritos } from '../hooks/useFavoritos';

interface EstadoChecklistConductor {
  marcados: string[];
  vencimientos: Record<string, string>;
}

const KEY_DOCS_CONDUCTOR = 'vx_conductor_docs_v1';

function leerEstadoDocs(): EstadoChecklistConductor {
  try {
    const raw = window.localStorage.getItem(KEY_DOCS_CONDUCTOR);
    if (!raw) return { marcados: [], vencimientos: {} };
    const parsed = JSON.parse(raw);
    return {
      marcados: Array.isArray(parsed?.marcados) ? parsed.marcados : [],
      vencimientos: parsed?.vencimientos && typeof parsed.vencimientos === 'object' ? parsed.vencimientos : {},
    };
  } catch {
    return { marcados: [], vencimientos: {} };
  }
}

function diasHasta(iso: string): number | null {
  if (!iso) return null;
  const hoy = new Date();
  hoy.setHours(0, 0, 0, 0);
  const [y, m, d] = iso.split('-').map(Number);
  const obj = new Date(y, m - 1, d);
  return Math.ceil((obj.getTime() - hoy.getTime()) / (1000 * 60 * 60 * 24));
}

export const ConductorView: React.FC = () => {
  const [tab, setTab] = useState<'viaje' | 'papeles' | 'infracciones'>('viaje');

  // Calculadora de viaje
  const [origenId, setOrigenId] = useState('caracas');
  const [destinoId, setDestinoId] = useState('valencia');
  const [idaYVuelta, setIdaYVuelta] = useState(true);
  const [vehiculoId, setVehiculoId] = useState('sedan');
  const [rendimientoCustom, setRendimientoCustom] = useState('12.5');
  const [modoGasolina, setModoGasolina] = useState<'internacional' | 'subsidiada' | 'manual'>('internacional');
  const [precioLitroUsd, setPrecioLitroUsd] = useState('0.50');
  const [costoPeajeUsd, setCostoPeajeUsd] = useState('0.60');
  const [pasajeros, setPasajeros] = useState(1);
  const [tasaBcv, setTasaBcv] = useState<number>(() => obtenerTasasOffline()?.usdBcv || 0);

  // Checklist de documentos con vencimiento
  const [estadoDocs, setEstadoDocs] = useState<EstadoChecklistConductor>(() => leerEstadoDocs());

  // Filtro infracciones
  const [filtroCat, setFiltroCat] = useState<'Todas' | 'Muy Grave' | 'Grave' | 'Leve'>('Todas');
  const [busquedaInf, setBusquedaInf] = useState('');

  const { estaGuardado, toggle: toggleFavorito } = useFavoritos();
  const favId = 'herr:conductor';

  useEffect(() => {
    fetch('/api/servicios/bcv')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        const usd = Number(data?.tasas?.USD || 0);
        if (usd > 0) setTasaBcv(usd);
      })
      .catch(() => {});
  }, []);

  const guardarDocs = (next: EstadoChecklistConductor) => {
    setEstadoDocs(next);
    try {
      window.localStorage.setItem(KEY_DOCS_CONDUCTOR, JSON.stringify(next));
    } catch {
      // ignorar
    }
  };

  const toggleDoc = (id: string) => {
    const existe = estadoDocs.marcados.includes(id);
    const marcados = existe
      ? estadoDocs.marcados.filter((x) => x !== id)
      : [...estadoDocs.marcados, id];
    guardarDocs({ ...estadoDocs, marcados });
  };

  const actualizarVencimiento = (id: string, fecha: string) => {
    guardarDocs({
      ...estadoDocs,
      vencimientos: { ...estadoDocs.vencimientos, [id]: fecha },
    });
  };

  const handleSeleccionarVehiculo = (id: string) => {
    setVehiculoId(id);
    const found = TIPOS_VEHICULO_VE.find((v) => v.id === id);
    if (found) setRendimientoCustom(String(found.rendimientoKmPorLitro));
  };

  const handleCambiarModoGasolina = (modo: 'internacional' | 'subsidiada' | 'manual') => {
    setModoGasolina(modo);
    if (modo === 'internacional') setPrecioLitroUsd('0.50');
    else if (modo === 'subsidiada') setPrecioLitroUsd('0.03');
  };

  const calculo = useMemo(() => {
    const origen = CIUDADES_CARRETERA_VE.find((c) => c.id === origenId) || CIUDADES_CARRETERA_VE[0];
    const destino = CIUDADES_CARRETERA_VE.find((c) => c.id === destinoId) || CIUDADES_CARRETERA_VE[3];
    const vehiculo = TIPOS_VEHICULO_VE.find((v) => v.id === vehiculoId) || TIPOS_VEHICULO_VE[0];

    const kmTramo = calcularDistanciaCarreteraKm(origen, destino);
    const kmTotales = idaYVuelta ? kmTramo * 2 : kmTramo;
    const rendimiento = Math.max(2, parseFloat(rendimientoCustom.replace(',', '.')) || vehiculo.rendimientoKmPorLitro);
    const litros = kmTotales / rendimiento;

    const precioUsd = Math.max(0, parseFloat(precioLitroUsd.replace(',', '.')) || 0);
    const costoGasolinaUsd = litros * precioUsd;

    // Estimado realista de peajes: ~1 peaje cada 120 km (mínimo 1 si hay >45 km)
    const peajesTramo =
      kmTramo < 40 ? 0 : Math.max(1, Math.round(kmTramo / 120));
    const peajesTotales = idaYVuelta ? peajesTramo * 2 : peajesTramo;
    const peajeUnitUsd = Math.max(0, parseFloat(costoPeajeUsd.replace(',', '.')) || 0);
    const costoPeajesUsd = peajesTotales * peajeUnitUsd * vehiculo.factorPeaje;

    const totalUsd = costoGasolinaUsd + costoPeajesUsd;
    const totalBs = tasaBcv > 0 ? totalUsd * tasaBcv : 0;
    const porPasajeroUsd = totalUsd / Math.max(1, pasajeros);

    const horasTramo = kmTramo / 70; // velocidad promedio realista en troncales venezolanas
    const h = Math.floor(horasTramo);
    const m = Math.round((horasTramo - h) * 60);

    return {
      origen,
      destino,
      kmTramo,
      kmTotales,
      litros,
      costoGasolinaUsd,
      peajesTotales,
      costoPeajesUsd,
      totalUsd,
      totalBs,
      porPasajeroUsd,
      tiempoTexto: kmTramo === 0 ? '0 min' : `${h} h ${m} min (por tramo)`,
      tanques: litros / vehiculo.tanqueLitros,
    };
  }, [
    origenId,
    destinoId,
    idaYVuelta,
    vehiculoId,
    rendimientoCustom,
    precioLitroUsd,
    costoPeajeUsd,
    pasajeros,
    tasaBcv,
  ]);

  const infraccionesFiltradas = useMemo(() => {
    const q = busquedaInf.toLowerCase().trim();
    return INFRACCIONES_INTT.filter((inf) => {
      if (filtroCat !== 'Todas' && inf.categoria !== filtroCat) return false;
      if (!q) return true;
      return (
        inf.descripcion.toLowerCase().includes(q) ||
        inf.articulo.toLowerCase().includes(q) ||
        inf.recomendacion.toLowerCase().includes(q)
      );
    });
  }, [filtroCat, busquedaInf]);

  const progresoDocs = Math.round(
    (estadoDocs.marcados.length / CHECKLIST_DOCUMENTOS_CONDUCTOR.length) * 100
  );

  return (
    <div className="space-y-5 max-w-6xl mx-auto">
      <PageHeader
        titulo="Asistente del Conductor y Costo de Viaje"
        descripcion="Calcula combustible y peajes entre ciudades de Venezuela, controla el vencimiento de tus papeles y consulta infracciones de tránsito INTT."
        accion={
          <button
            type="button"
            onClick={() =>
              toggleFavorito({
                id: favId,
                tipo: 'herramienta',
                titulo: 'Asistente del Conductor',
                subtitulo: 'Costo de viaje, papeles y guía INTT',
                rutaHash: '#conductor',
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

      {/* Navegación por pestañas */}
      <div className="inline-flex flex-wrap p-1 bg-slate-200/70 rounded-xl gap-1">
        <button
          type="button"
          onClick={() => setTab('viaje')}
          className={`min-h-[44px] px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition inline-flex items-center gap-2 whitespace-nowrap ${
            tab === 'viaje' ? 'bg-white text-[#00277A] shadow-xs' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Fuel className="w-4 h-4" />
          <span>Costo de viaje</span>
        </button>
        <button
          type="button"
          onClick={() => setTab('papeles')}
          className={`min-h-[44px] px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition inline-flex items-center gap-2 whitespace-nowrap ${
            tab === 'papeles' ? 'bg-white text-[#00277A] shadow-xs' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <ShieldCheck className="w-4 h-4" />
          <span>Papeles al día ({estadoDocs.marcados.length}/{CHECKLIST_DOCUMENTOS_CONDUCTOR.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setTab('infracciones')}
          className={`min-h-[44px] px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition inline-flex items-center gap-2 whitespace-nowrap ${
            tab === 'infracciones' ? 'bg-white text-[#00277A] shadow-xs' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <AlertTriangle className="w-4 h-4" />
          <span>Infracciones INTT</span>
        </button>
      </div>

      {tab === 'viaje' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Parámetros del viaje */}
          <section className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-4">
            <h2 className="text-sm font-bold text-[#00277A]">Configura tu ruta y vehículo</h2>

            <div className="grid grid-cols-1 sm:grid-cols-11 gap-2.5 items-end">
              <label className="sm:col-span-5 space-y-1 text-xs font-medium text-slate-700">
                <span>Ciudad de origen</span>
                <select
                  value={origenId}
                  onChange={(e) => setOrigenId(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm bg-white"
                >
                  {CIUDADES_CARRETERA_VE.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.nombre} ({c.estado})
                    </option>
                  ))}
                </select>
              </label>

              <div className="sm:col-span-1 flex justify-center">
                <button
                  type="button"
                  onClick={() => {
                    setOrigenId(destinoId);
                    setDestinoId(origenId);
                  }}
                  className="min-h-[44px] min-w-[44px] rounded-xl bg-slate-100 hover:bg-blue-50 text-[#00277A] flex items-center justify-center transition"
                  title="Intercambiar origen y destino"
                  aria-label="Intercambiar origen y destino"
                >
                  <ArrowLeftRight className="w-4 h-4" />
                </button>
              </div>

              <label className="sm:col-span-5 space-y-1 text-xs font-medium text-slate-700">
                <span>Ciudad de destino</span>
                <select
                  value={destinoId}
                  onChange={(e) => setDestinoId(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm bg-white"
                >
                  {CIUDADES_CARRETERA_VE.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.nombre} ({c.estado})
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="inline-flex p-1 bg-slate-100 rounded-xl gap-1">
                <button
                  type="button"
                  onClick={() => setIdaYVuelta(false)}
                  className={`min-h-[38px] px-3 rounded-lg text-xs font-semibold transition ${
                    !idaYVuelta ? 'bg-white text-[#00277A] shadow-2xs' : 'text-slate-600'
                  }`}
                >
                  Solo ida
                </button>
                <button
                  type="button"
                  onClick={() => setIdaYVuelta(true)}
                  className={`min-h-[38px] px-3 rounded-lg text-xs font-semibold transition ${
                    idaYVuelta ? 'bg-white text-[#00277A] shadow-2xs' : 'text-slate-600'
                  }`}
                >
                  Ida y vuelta
                </button>
              </div>

              <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
                <Users className="w-4 h-4 text-slate-400" />
                <span>Dividir gastos entre:</span>
                <select
                  value={pasajeros}
                  onChange={(e) => setPasajeros(Number(e.target.value))}
                  className="min-h-[38px] px-2.5 rounded-lg border border-slate-300 bg-white text-xs font-bold tabular-nums"
                >
                  {[1, 2, 3, 4, 5].map((n) => (
                    <option key={n} value={n}>
                      {n} {n === 1 ? 'persona' : 'personas'}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-100">
              <label className="space-y-1 text-xs font-medium text-slate-700">
                <span>Tipo de vehículo</span>
                <select
                  value={vehiculoId}
                  onChange={(e) => handleSeleccionarVehiculo(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm bg-white"
                >
                  {TIPOS_VEHICULO_VE.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.nombre}
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-1 text-xs font-medium text-slate-700">
                <span>Rendimiento (km por litro)</span>
                <input
                  type="text"
                  inputMode="decimal"
                  value={rendimientoCustom}
                  onChange={(e) => setRendimientoCustom(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm tabular-nums"
                />
              </label>
            </div>

            {/* Modalidad de combustible */}
            <div className="space-y-2 pt-2 border-t border-slate-100">
              <span className="text-xs font-semibold text-slate-700 block">Tarifa de combustible</span>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {[
                  { id: 'internacional', titulo: 'Internacional', sub: '$0,50 / litro' },
                  { id: 'subsidiada', titulo: 'Subsidiada (Patria)', sub: 'Ref. ~$0,03 / litro' },
                  { id: 'manual', titulo: 'Tarifa manual', sub: 'Personaliza USD/L' },
                ].map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => handleCambiarModoGasolina(m.id as 'internacional' | 'subsidiada' | 'manual')}
                    className={`min-h-[52px] p-2.5 rounded-xl border text-left transition ${
                      modoGasolina === m.id
                        ? 'border-[#00277A] bg-blue-50/70 text-[#00277A]'
                        : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                    }`}
                  >
                    <div className="text-xs font-bold">{m.titulo}</div>
                    <div className="text-[11px] text-slate-500 tabular-nums">{m.sub}</div>
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <label className="space-y-1 text-xs font-medium text-slate-700">
                  <span>Precio por litro (USD)</span>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={precioLitroUsd}
                    onChange={(e) => {
                      setModoGasolina('manual');
                      setPrecioLitroUsd(e.target.value);
                    }}
                    className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm tabular-nums"
                  />
                </label>
                <label className="space-y-1 text-xs font-medium text-slate-700">
                  <span>Peaje promedio vehículo liviano (USD)</span>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={costoPeajeUsd}
                    onChange={(e) => setCostoPeajeUsd(e.target.value)}
                    className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm tabular-nums"
                  />
                </label>
              </div>
            </div>
          </section>

          {/* Resumen de costos */}
          <section className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
            <div className="pb-3 border-b border-slate-100">
              <p className="text-xs text-slate-500">
                {calculo.origen.nombre} → {calculo.destino.nombre} {idaYVuelta ? '· Ida y vuelta' : '· Solo ida'}
              </p>
              <div className="font-marmelad text-3xl font-bold text-[#00277A] mt-1 tabular-nums">
                $ {calculo.totalUsd.toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </div>
              {calculo.totalBs > 0 && (
                <p className="text-sm font-semibold text-slate-700 tabular-nums mt-0.5">
                  Bs. {calculo.totalBs.toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}{' '}
                  <span className="text-xs font-normal text-slate-500">(BCV Bs. {tasaBcv.toFixed(2)})</span>
                </p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-slate-50 space-y-0.5">
                <span className="text-slate-500 inline-flex items-center gap-1">
                  <Route className="w-3.5 h-3.5" /> Distancia total
                </span>
                <div className="text-base font-bold text-slate-900 tabular-nums">
                  {calculo.kmTotales.toLocaleString('es-VE')} km
                </div>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 space-y-0.5">
                <span className="text-slate-500 inline-flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" /> Tiempo est.
                </span>
                <div className="text-sm font-bold text-slate-900 tabular-nums">{calculo.tiempoTexto}</div>
              </div>
            </div>

            <div className="divide-y divide-slate-100 text-xs sm:text-sm">
              <div className="py-2.5 flex justify-between gap-2">
                <span className="text-slate-600">
                  Combustible estimado ({calculo.litros.toFixed(1)} L · {calculo.tanques.toFixed(2)} tanques)
                </span>
                <span className="font-bold text-slate-900 tabular-nums">
                  $ {calculo.costoGasolinaUsd.toFixed(2)}
                </span>
              </div>
              <div className="py-2.5 flex justify-between gap-2">
                <span className="text-slate-600">
                  Peajes estimados ({calculo.peajesTotales} estaciones)
                </span>
                <span className="font-bold text-slate-900 tabular-nums">
                  $ {calculo.costoPeajesUsd.toFixed(2)}
                </span>
              </div>
              {pasajeros > 1 && (
                <div className="py-2.5 flex justify-between gap-2">
                  <span className="font-semibold text-[#00277A]">
                    Costo por persona ({pasajeros} ocupantes)
                  </span>
                  <span className="font-bold text-[#00277A] tabular-nums">
                    $ {calculo.porPasajeroUsd.toFixed(2)}
                  </span>
                </div>
              )}
            </div>

            <p className="text-[11px] text-slate-500 leading-relaxed">
              Estimación referencial basada en distancia vial promedio y rendimiento indicado. Considera un 15% extra por aire acondicionado, pendientes andinas o tráfico urbano.
            </p>
          </section>
        </div>
      )}

      {tab === 'papeles' && (
        <section className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm sm:text-base font-bold text-[#00277A]">
                Checklist de documentos y seguridad vial
              </h2>
              <p className="text-xs text-slate-500">
                Marca lo que tienes en regla y guarda fechas de vencimiento para evitar multas en alcabalas.
              </p>
            </div>
            <div className="text-xs font-bold text-[#00277A] tabular-nums">
              {progresoDocs}% completado
            </div>
          </div>

          <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-[#00277A] transition-all duration-200"
              style={{ width: `${progresoDocs}%` }}
            />
          </div>

          <div className="divide-y divide-slate-100">
            {CHECKLIST_DOCUMENTOS_CONDUCTOR.map((doc) => {
              const marcado = estadoDocs.marcados.includes(doc.id);
              const fechaVenc = estadoDocs.vencimientos[doc.id] || '';
              const dias = diasHasta(fechaVenc);
              const llevaVencimiento = ['licencia', 'certificado-medico', 'rcv', 'trimestres'].includes(doc.id);

              return (
                <div key={doc.id} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => toggleDoc(doc.id)}
                    className="flex items-start gap-3 text-left flex-1 min-w-0"
                  >
                    {marcado ? (
                      <CheckSquare className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                    ) : (
                      <Square className="w-5 h-5 text-slate-400 shrink-0 mt-0.5" />
                    )}
                    <div className="min-w-0">
                      <div
                        className={`text-sm font-semibold ${
                          marcado ? 'line-through text-slate-400' : 'text-slate-900'
                        }`}
                      >
                        {doc.nombre}
                      </div>
                      <div className="text-xs text-slate-500 mt-0.5">
                        {doc.organismo} · {doc.obligatorio ? 'Obligatorio' : 'Recomendado'} — {doc.consejo}
                      </div>
                    </div>
                  </button>

                  {llevaVencimiento && (
                    <div className="flex items-center gap-2 shrink-0 pl-8 sm:pl-0">
                      <label className="text-[11px] text-slate-500 flex items-center gap-1.5">
                        <span>Vence:</span>
                        <input
                          type="date"
                          value={fechaVenc}
                          onChange={(e) => actualizarVencimiento(doc.id, e.target.value)}
                          className="min-h-[38px] px-2.5 rounded-lg border border-slate-300 text-xs tabular-nums text-slate-800"
                        />
                      </label>
                      {dias !== null && (
                        <span
                          className={`text-xs font-semibold tabular-nums whitespace-nowrap ${
                            dias < 0
                              ? 'text-red-700'
                              : dias <= 30
                              ? 'text-amber-700'
                              : 'text-emerald-700'
                          }`}
                        >
                          {dias < 0
                            ? `Vencido (${Math.abs(dias)}d)`
                            : dias <= 30
                            ? `Vence en ${dias}d`
                            : 'Vigente'}
                        </span>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {tab === 'infracciones' && (
        <section className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-4">
          <div className="flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={busquedaInf}
                onChange={(e) => setBusquedaInf(e.target.value)}
                placeholder="Buscar infracción (cinturón, semáforo, casco, licencia...)"
                className="w-full min-h-[44px] pl-9 pr-3 rounded-xl border border-slate-300 text-sm"
              />
            </div>

            <div className="inline-flex p-1 bg-slate-100 rounded-xl gap-1">
              {(['Todas', 'Muy Grave', 'Grave', 'Leve'] as const).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setFiltroCat(cat)}
                  className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold transition ${
                    filtroCat === cat ? 'bg-white text-[#00277A] shadow-2xs' : 'text-slate-600'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <div className="divide-y divide-slate-100">
            {infraccionesFiltradas.map((inf) => (
              <div key={inf.id} className="py-3.5 space-y-1">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span
                    className={`font-bold ${
                      inf.categoria === 'Muy Grave'
                        ? 'text-[#C80010]'
                        : inf.categoria === 'Grave'
                        ? 'text-amber-700'
                        : 'text-slate-600'
                    }`}
                  >
                    {inf.categoria}
                  </span>
                  <span className="text-slate-300">·</span>
                  <span className="text-slate-500 font-medium">{inf.articulo}</span>
                </div>
                <p className="text-sm font-semibold text-slate-900">{inf.descripcion}</p>
                <p className="text-xs text-slate-600">
                  <strong>Sanción referencial:</strong> {inf.sancionReferencial}
                </p>
                <p className="text-xs text-slate-500">
                  <strong>Prevención:</strong> {inf.recomendacion}
                </p>
              </div>
            ))}
          </div>

          <div className="pt-2 border-t border-slate-100 flex items-center gap-2 text-[11px] text-slate-500">
            <Car className="w-4 h-4 text-[#00277A] shrink-0" />
            <span>Guía orientativa basada en la Ley de Transporte Terrestre vigente. Las multas oficiales se gestionan exclusivamente vía portales del INTT.</span>
          </div>
        </section>
      )}
    </div>
  );
};
