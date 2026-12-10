import React, { useEffect, useMemo, useState } from 'react';
import {
  AMANO_BTN_SECONDARY,
  AMANO_CARD_CLASS,
  AMANO_INPUT_CLASS,
  AMANO_SUBCARD_CLASS,
  EmptyState,
  FeedbackNotice,
  MetricHighlightCard,
  PageHeader,
  SegmentedTabs,
} from '../components/ui/DesignSystem';
import {
  IconAlerta,
  IconBuscar,
  IconCasilla,
  IconCheckCirculo,
  IconConductor,
  IconDocumentos,
  IconEscudo,
  IconIntercambiar,
  IconPersonas,
  IconReloj,
  IconRutas,
} from '../components/brand/AManoIcons';
import {
  CIUDADES_CARRETERA_VE,
  TIPOS_VEHICULO_VE,
  CHECKLIST_DOCUMENTOS_CONDUCTOR,
  INFRACCIONES_INTT,
  calcularDistanciaCarreteraKm,
} from '../data/conductorData';
import { obtenerTasasOffline } from '../services/favoritosService';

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
      vencimientos:
        parsed?.vencimientos && typeof parsed.vencimientos === 'object' ? parsed.vencimientos : {},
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
  const [modoGasolina, setModoGasolina] = useState<'internacional' | 'subsidiada' | 'manual'>(
    'internacional'
  );
  const [precioLitroUsd, setPrecioLitroUsd] = useState('0.50');
  const [costoPeajeUsd, setCostoPeajeUsd] = useState('0.60');
  const [pasajeros, setPasajeros] = useState(1);
  const [tasaBcv, setTasaBcv] = useState<number>(() => obtenerTasasOffline()?.usdBcv || 0);

  // Checklist de documentos con vencimiento
  const [estadoDocs, setEstadoDocs] = useState<EstadoChecklistConductor>(() => leerEstadoDocs());

  // Filtro infracciones
  const [filtroCat, setFiltroCat] = useState<'Todas' | 'Muy Grave' | 'Grave' | 'Leve'>('Todas');
  const [busquedaInf, setBusquedaInf] = useState('');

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
    const origen =
      CIUDADES_CARRETERA_VE.find((c) => c.id === origenId) || CIUDADES_CARRETERA_VE[0];
    const destino =
      CIUDADES_CARRETERA_VE.find((c) => c.id === destinoId) || CIUDADES_CARRETERA_VE[3];
    const vehiculo = TIPOS_VEHICULO_VE.find((v) => v.id === vehiculoId) || TIPOS_VEHICULO_VE[0];

    const kmTramo = calcularDistanciaCarreteraKm(origen, destino);
    const kmTotales = idaYVuelta ? kmTramo * 2 : kmTramo;
    const rendimiento = Math.max(
      2,
      parseFloat(rendimientoCustom.replace(',', '.')) || vehiculo.rendimientoKmPorLitro
    );
    const litros = kmTotales / rendimiento;

    const precioUsd = Math.max(0, parseFloat(precioLitroUsd.replace(',', '.')) || 0);
    const costoGasolinaUsd = litros * precioUsd;

    const peajesTramo = kmTramo < 40 ? 0 : Math.max(1, Math.round(kmTramo / 120));
    const peajesTotales = idaYVuelta ? peajesTramo * 2 : peajesTramo;
    const peajeUnitUsd = Math.max(0, parseFloat(costoPeajeUsd.replace(',', '.')) || 0);
    const costoPeajesUsd = peajesTotales * peajeUnitUsd * vehiculo.factorPeaje;

    const totalUsd = costoGasolinaUsd + costoPeajesUsd;
    const totalBs = tasaBcv > 0 ? totalUsd * tasaBcv : 0;
    const porPasajeroUsd = totalUsd / Math.max(1, pasajeros);

    const horasTramo = kmTramo / 70;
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
        herramientaId="via-conductor"
        estadisticas={[
          { valor: CIUDADES_CARRETERA_VE.length, etiqueta: 'ciudades conectadas', acento: true },
          {
            valor: `${estadoDocs.marcados.length}/${CHECKLIST_DOCUMENTOS_CONDUCTOR.length}`,
            etiqueta: 'papeles al día',
          },
          { valor: INFRACCIONES_INTT.length, etiqueta: 'artículos INTT' },
        ]}
      />

      <SegmentedTabs
        ariaLabel="Secciones del asistente del conductor"
        activeId={tab}
        onChange={setTab}
        items={[
          { id: 'viaje', label: 'Costo de viaje', icono: IconConductor },
          {
            id: 'papeles',
            label: 'Papeles al día',
            icono: IconDocumentos,
            badge: `${estadoDocs.marcados.length}/${CHECKLIST_DOCUMENTOS_CONDUCTOR.length}`,
          },
          { id: 'infracciones', label: 'Infracciones INTT', icono: IconAlerta },
        ]}
      />

      {tab === 'viaje' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Parámetros del viaje */}
          <section className="lg:col-span-7 bg-white dark:bg-[#1A291E] rounded-2xl border border-[#E2DDD0] dark:border-[#2F4736] shadow-xs p-4 sm:p-5 space-y-4">
            <h2 className="text-sm font-black text-[#263B2B] dark:text-[#F5F1E5]">
              Configura tu ruta y vehículo
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-11 gap-2.5 items-end">
              <label className="sm:col-span-5 space-y-1 text-xs font-bold text-[#3E5343] dark:text-[#D7D2C2]">
                <span>Ciudad de origen</span>
                <select
                  value={origenId}
                  onChange={(e) => setOrigenId(e.target.value)}
                  className={AMANO_INPUT_CLASS}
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
                  className="min-h-[44px] min-w-[44px] rounded-xl bg-[#F5F1E5] dark:bg-[#213326] hover:bg-[#718653]/20 dark:hover:bg-[#B7C77A]/20 text-[#173F46] dark:text-[#B7C77A] flex items-center justify-center transition"
                  title="Intercambiar origen y destino"
                  aria-label="Intercambiar origen y destino"
                >
                  <IconIntercambiar className="w-4 h-4" />
                </button>
              </div>

              <label className="sm:col-span-5 space-y-1 text-xs font-bold text-[#3E5343] dark:text-[#D7D2C2]">
                <span>Ciudad de destino</span>
                <select
                  value={destinoId}
                  onChange={(e) => setDestinoId(e.target.value)}
                  className={AMANO_INPUT_CLASS}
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
              <div className="inline-flex p-1 bg-[#F5F1E5] dark:bg-[#213326] rounded-xl gap-1">
                <button
                  type="button"
                  onClick={() => setIdaYVuelta(false)}
                  className={`min-h-[38px] px-3 rounded-lg text-xs font-bold transition ${
                    !idaYVuelta
                      ? 'bg-[#173F46] dark:bg-[#B7C77A] text-[#F5F1E5] dark:text-[#111B14] shadow-xs'
                      : 'text-[#3E5343] dark:text-[#D7D2C2]'
                  }`}
                >
                  Solo ida
                </button>
                <button
                  type="button"
                  onClick={() => setIdaYVuelta(true)}
                  className={`min-h-[38px] px-3 rounded-lg text-xs font-bold transition ${
                    idaYVuelta
                      ? 'bg-[#173F46] dark:bg-[#B7C77A] text-[#F5F1E5] dark:text-[#111B14] shadow-xs'
                      : 'text-[#3E5343] dark:text-[#D7D2C2]'
                  }`}
                >
                  Ida y vuelta
                </button>
              </div>

              <label className="flex items-center gap-2 text-xs font-bold text-[#3E5343] dark:text-[#D7D2C2]">
                <IconPersonas className="w-4 h-4 text-[#5C6E5F] dark:text-[#A3B09A]" />
                <span>Dividir gastos entre:</span>
                <select
                  value={pasajeros}
                  onChange={(e) => setPasajeros(Number(e.target.value))}
                  className="min-h-[38px] px-2.5 rounded-lg border border-[#E2DDD0] dark:border-[#2F4736] bg-[#F5F1E5] dark:bg-[#111B14] text-[#263B2B] dark:text-[#F5F1E5] text-xs font-bold tabular-nums"
                >
                  {[1, 2, 3, 4, 5].map((n) => (
                    <option key={n} value={n}>
                      {n} {n === 1 ? 'persona' : 'personas'}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-[#E2DDD0] dark:border-[#2F4736]">
              <label className="space-y-1 text-xs font-bold text-[#3E5343] dark:text-[#D7D2C2]">
                <span>Tipo de vehículo</span>
                <select
                  value={vehiculoId}
                  onChange={(e) => handleSeleccionarVehiculo(e.target.value)}
                  className={AMANO_INPUT_CLASS}
                >
                  {TIPOS_VEHICULO_VE.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.nombre}
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-1 text-xs font-bold text-[#3E5343] dark:text-[#D7D2C2]">
                <span>Rendimiento (km por litro)</span>
                <input
                  type="text"
                  inputMode="decimal"
                  value={rendimientoCustom}
                  onChange={(e) => setRendimientoCustom(e.target.value)}
                  className={`${AMANO_INPUT_CLASS} tabular-nums`}
                />
              </label>
            </div>

            {/* Modalidad de combustible */}
            <div className="space-y-2 pt-2 border-t border-[#E2DDD0] dark:border-[#2F4736]">
              <span className="text-xs font-bold text-[#3E5343] dark:text-[#D7D2C2] block">
                Tarifa de combustible
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {[
                  { id: 'internacional', titulo: 'Internacional', sub: '$0,50 / litro' },
                  { id: 'subsidiada', titulo: 'Subsidiada (Patria)', sub: 'Ref. ~$0,03 / litro' },
                  { id: 'manual', titulo: 'Tarifa manual', sub: 'Personaliza USD/L' },
                ].map((m) => {
                  const activo = modoGasolina === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() =>
                        handleCambiarModoGasolina(
                          m.id as 'internacional' | 'subsidiada' | 'manual'
                        )
                      }
                      className={`min-h-[52px] p-2.5 rounded-xl border text-left transition ${
                        activo
                          ? 'border-[#173F46] dark:border-[#B7C77A] bg-[#718653]/14 dark:bg-[#B7C77A]/16 text-[#263B2B] dark:text-[#F5F1E5]'
                          : 'border-[#E2DDD0] dark:border-[#2F4736] bg-[#F5F1E5] dark:bg-[#111B14] hover:border-[#718653] dark:hover:border-[#B7C77A] text-[#3E5343] dark:text-[#D7D2C2]'
                      }`}
                    >
                      <div className="text-xs font-black">{m.titulo}</div>
                      <div className="text-[11px] text-[#5C6E5F] dark:text-[#A3B09A] tabular-nums">
                        {m.sub}
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <label className="space-y-1 text-xs font-bold text-[#3E5343] dark:text-[#D7D2C2]">
                  <span>Precio por litro (USD)</span>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={precioLitroUsd}
                    onChange={(e) => {
                      setModoGasolina('manual');
                      setPrecioLitroUsd(e.target.value);
                    }}
                    className={`${AMANO_INPUT_CLASS} tabular-nums`}
                  />
                </label>
                <label className="space-y-1 text-xs font-bold text-[#3E5343] dark:text-[#D7D2C2]">
                  <span>Peaje promedio vehículo liviano (USD)</span>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={costoPeajeUsd}
                    onChange={(e) => setCostoPeajeUsd(e.target.value)}
                    className={`${AMANO_INPUT_CLASS} tabular-nums`}
                  />
                </label>
              </div>
            </div>
          </section>

          {/* Resumen de costos */}
          <section className="lg:col-span-5 space-y-4">
            <MetricHighlightCard
              tono="petroleo"
              etiqueta={`${calculo.origen.nombre} → ${calculo.destino.nombre} ${
                idaYVuelta ? '· Ida y vuelta' : '· Solo ida'
              }`}
              valor={
                <span className="text-3xl font-black text-[#F5F1E5] tabular-nums">
                  ${' '}
                  {calculo.totalUsd.toLocaleString('es-VE', {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}
                </span>
              }
              detalle={
                calculo.totalBs > 0 ? (
                  <span className="tabular-nums text-[#F5F1E5]/90">
                    Bs.{' '}
                    {calculo.totalBs.toLocaleString('es-VE', {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}{' '}
                    <span className="text-[#D7D2C2]">(BCV Bs. {tasaBcv.toFixed(2)})</span>
                  </span>
                ) : (
                  'Costo estimado total de combustible y peajes'
                )
              }
            />

            <div className={`${AMANO_CARD_CLASS} p-5 space-y-4`}>
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className={`${AMANO_SUBCARD_CLASS} p-3 space-y-0.5`}>
                  <span className="text-[#5C6E5F] dark:text-[#A3B09A] inline-flex items-center gap-1 font-bold">
                    <IconRutas className="w-3.5 h-3.5 text-[#173F46] dark:text-[#B7C77A]" />
                    <span>Distancia total</span>
                  </span>
                  <div className="text-base font-black text-[#263B2B] dark:text-[#F5F1E5] tabular-nums">
                    {calculo.kmTotales.toLocaleString('es-VE')} km
                  </div>
                </div>
                <div className={`${AMANO_SUBCARD_CLASS} p-3 space-y-0.5`}>
                  <span className="text-[#5C6E5F] dark:text-[#A3B09A] inline-flex items-center gap-1 font-bold">
                    <IconReloj className="w-3.5 h-3.5 text-[#173F46] dark:text-[#B7C77A]" />
                    <span>Tiempo est.</span>
                  </span>
                  <div className="text-sm font-black text-[#263B2B] dark:text-[#F5F1E5] tabular-nums">
                    {calculo.tiempoTexto}
                  </div>
                </div>
              </div>

              <div className="divide-y divide-[#E2DDD0] dark:divide-[#2F4736] text-xs sm:text-sm">
                <div className="py-2.5 flex justify-between gap-2">
                  <span className="text-[#3E5343] dark:text-[#D7D2C2]">
                    Combustible estimado ({calculo.litros.toFixed(1)} L ·{' '}
                    {calculo.tanques.toFixed(2)} tanques)
                  </span>
                  <span className="font-black text-[#263B2B] dark:text-[#F5F1E5] tabular-nums shrink-0">
                    $ {calculo.costoGasolinaUsd.toFixed(2)}
                  </span>
                </div>
                <div className="py-2.5 flex justify-between gap-2">
                  <span className="text-[#3E5343] dark:text-[#D7D2C2]">
                    Peajes estimados ({calculo.peajesTotales} estaciones)
                  </span>
                  <span className="font-black text-[#263B2B] dark:text-[#F5F1E5] tabular-nums shrink-0">
                    $ {calculo.costoPeajesUsd.toFixed(2)}
                  </span>
                </div>
                {pasajeros > 1 && (
                  <div className="py-2.5 flex justify-between gap-2">
                    <span className="font-bold text-[#173F46] dark:text-[#B7C77A]">
                      Costo por persona ({pasajeros} ocupantes)
                    </span>
                    <span className="font-black text-[#173F46] dark:text-[#B7C77A] tabular-nums shrink-0">
                      $ {calculo.porPasajeroUsd.toFixed(2)}
                    </span>
                  </div>
                )}
              </div>

              <p className="text-[11px] text-[#5C6E5F] dark:text-[#A3B09A] leading-relaxed">
                Estimación referencial basada en distancia vial promedio y rendimiento indicado.
                Considera un 15% extra por aire acondicionado, pendientes andinas o tráfico urbano.
              </p>
            </div>
          </section>
        </div>
      )}

      {tab === 'papeles' && (
        <section className={`${AMANO_CARD_CLASS} p-4 sm:p-5 space-y-4`}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm sm:text-base font-black text-[#263B2B] dark:text-[#F5F1E5] flex items-center gap-2">
                <IconEscudo className="w-4 h-4 text-[#556B3A] dark:text-[#B7C77A]" />
                <span>Checklist de documentos y seguridad vial</span>
              </h2>
              <p className="text-xs text-[#5C6E5F] dark:text-[#A3B09A]">
                Marca lo que tienes en regla y guarda fechas de vencimiento para evitar multas en
                alcabalas.
              </p>
            </div>
            <div className="text-xs font-black text-[#173F46] dark:text-[#B7C77A] tabular-nums">
              {progresoDocs}% completado
            </div>
          </div>

          <div className="w-full h-2.5 bg-[#F5F1E5] dark:bg-[#213326] rounded-full overflow-hidden">
            <div
              className="h-full bg-[#173F46] dark:bg-[#B7C77A] transition-all duration-200"
              style={{ width: `${progresoDocs}%` }}
            />
          </div>

          <div className="divide-y divide-[#E2DDD0] dark:divide-[#2F4736]">
            {CHECKLIST_DOCUMENTOS_CONDUCTOR.map((doc) => {
              const marcado = estadoDocs.marcados.includes(doc.id);
              const fechaVenc = estadoDocs.vencimientos[doc.id] || '';
              const dias = diasHasta(fechaVenc);
              const llevaVencimiento = [
                'licencia',
                'certificado-medico',
                'rcv',
                'trimestres',
              ].includes(doc.id);

              return (
                <div
                  key={doc.id}
                  className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <button
                    type="button"
                    onClick={() => toggleDoc(doc.id)}
                    className="flex items-start gap-3 text-left flex-1 min-w-0"
                  >
                    {marcado ? (
                      <IconCheckCirculo className="w-5 h-5 text-[#556B3A] dark:text-[#B7C77A] shrink-0 mt-0.5" />
                    ) : (
                      <IconCasilla className="w-5 h-5 text-[#5C6E5F] dark:text-[#A3B09A] shrink-0 mt-0.5" />
                    )}
                    <div className="min-w-0">
                      <div
                        className={`text-sm font-bold ${
                          marcado
                            ? 'line-through text-[#5C6E5F] dark:text-[#A3B09A]'
                            : 'text-[#263B2B] dark:text-[#F5F1E5]'
                        }`}
                      >
                        {doc.nombre}
                      </div>
                      <div className="text-xs text-[#3E5343] dark:text-[#D7D2C2] mt-0.5">
                        {doc.organismo} · {doc.obligatorio ? 'Obligatorio' : 'Recomendado'} —{' '}
                        {doc.consejo}
                      </div>
                    </div>
                  </button>

                  {llevaVencimiento && (
                    <div className="flex items-center gap-2 shrink-0 pl-8 sm:pl-0">
                      <label className="text-[11px] font-bold text-[#5C6E5F] dark:text-[#A3B09A] flex items-center gap-1.5">
                        <span>Vence:</span>
                        <input
                          type="date"
                          value={fechaVenc}
                          onChange={(e) => actualizarVencimiento(doc.id, e.target.value)}
                          className="min-h-[38px] px-2.5 rounded-lg border border-[#E2DDD0] dark:border-[#2F4736] bg-[#F5F1E5] dark:bg-[#111B14] text-xs tabular-nums text-[#263B2B] dark:text-[#F5F1E5]"
                        />
                      </label>
                      {dias !== null && (
                        <span
                          className={`text-xs font-bold tabular-nums whitespace-nowrap ${
                            dias < 0
                              ? 'text-[#9E3B33] dark:text-[#EB8B83]'
                              : dias <= 30
                              ? 'text-[#87551B] dark:text-[#E5B875]'
                              : 'text-[#556B3A] dark:text-[#B7C77A]'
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
        <section className={`${AMANO_CARD_CLASS} p-4 sm:p-5 space-y-4`}>
          <div className="flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between">
            <div className="relative flex-1 max-w-md">
              <IconBuscar className="w-4 h-4 text-[#5C6E5F] dark:text-[#A3B09A] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={busquedaInf}
                onChange={(e) => setBusquedaInf(e.target.value)}
                placeholder="Buscar infracción (cinturón, semáforo, casco, licencia...)"
                className={`${AMANO_INPUT_CLASS} pl-10`}
              />
            </div>

            <SegmentedTabs
              ariaLabel="Filtrar gravedad de infracción"
              activeId={filtroCat}
              onChange={setFiltroCat}
              items={[
                { id: 'Todas', label: 'Todas' },
                { id: 'Muy Grave', label: 'Muy Grave' },
                { id: 'Grave', label: 'Grave' },
                { id: 'Leve', label: 'Leve' },
              ]}
            />
          </div>

          {infraccionesFiltradas.length === 0 ? (
            <EmptyState
              compacto
              titulo="Sin infracciones coincidentes"
              descripcion="Prueba limpiando el filtro de gravedad o usando otro término."
              etiquetaAccion="Limpiar filtros"
              onAccion={() => {
                setBusquedaInf('');
                setFiltroCat('Todas');
              }}
            />
          ) : (
            <div className="divide-y divide-[#E2DDD0] dark:divide-[#2F4736]">
              {infraccionesFiltradas.map((inf) => (
                <div key={inf.id} className="py-3.5 space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span
                      className={`font-black ${
                        inf.categoria === 'Muy Grave'
                          ? 'text-[#9E3B33] dark:text-[#EB8B83]'
                          : inf.categoria === 'Grave'
                          ? 'text-[#87551B] dark:text-[#E5B875]'
                          : 'text-[#5C6E5F] dark:text-[#A3B09A]'
                      }`}
                    >
                      {inf.categoria}
                    </span>
                    <span className="text-[#C7BFA9] dark:text-[#2F4736]">·</span>
                    <span className="text-[#5C6E5F] dark:text-[#A3B09A] font-bold">
                      {inf.articulo}
                    </span>
                  </div>
                  <p className="text-sm font-black text-[#263B2B] dark:text-[#F5F1E5]">
                    {inf.descripcion}
                  </p>
                  <p className="text-xs text-[#3E5343] dark:text-[#D7D2C2]">
                    <strong>Sanción referencial:</strong> {inf.sancionReferencial}
                  </p>
                  <p className="text-xs text-[#5C6E5F] dark:text-[#A3B09A]">
                    <strong>Prevención:</strong> {inf.recomendacion}
                  </p>
                </div>
              ))}
            </div>
          )}

          <FeedbackNotice
            tipo="info"
            texto="Guía orientativa basada en la Ley de Transporte Terrestre vigente. Las multas oficiales se gestionan exclusivamente vía portales del INTT."
          />

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] text-[#5C6E5F] dark:text-[#A3B09A]">
            <span className="inline-flex items-center gap-1.5 font-bold">
              <IconConductor className="w-4 h-4 text-[#173F46] dark:text-[#B7C77A]" />
              <span>Checklist y cálculos almacenados localmente sin conexión.</span>
            </span>
            {busquedaInf && (
              <button
                type="button"
                onClick={() => setBusquedaInf('')}
                className={`${AMANO_BTN_SECONDARY} min-h-[36px] text-xs`}
              >
                Limpiar búsqueda
              </button>
            )}
          </div>
        </section>
      )}
    </div>
  );
};
