import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AMANO_BTN_PRIMARY,
  AMANO_BTN_SECONDARY,
  AMANO_CARD_CLASS,
  AMANO_INPUT_CLASS,
  EmptyState,
  PageHeader,
  SegmentedTabs,
} from '../components/ui/DesignSystem';
import {
  IconBuscar,
  IconCheck,
  IconCheckCirculo,
  IconComunicaciones,
  IconCopiar,
  IconEnlaceExterno,
  IconTelefono,
  IconTransporte,
} from '../components/brand/AManoIcons';
import { mostrarToast } from '../components/ui/ToastProvider';
import {
  CODIGOS_AREA_VE,
  LINEAS_ATENCION_VE,
  COURIERS_VENEZUELA,
  CodigoAreaVE,
} from '../data/comunicacionesData';
import { PREFIJOS_MOVILES_VE } from '../data/bancosVenezuelaData';

type RegionFiltro = 'Todas' | CodigoAreaVE['region'];

export const ComunicacionesView: React.FC = () => {
  const [tab, setTab] = useState<'codigos' | 'atencion' | 'couriers'>('codigos');
  const [busqueda, setBusqueda] = useState('');
  const [region, setRegion] = useState<RegionFiltro>('Todas');
  const [categoriaAtencion, setCategoriaAtencion] = useState<
    'Todas' | 'Telecomunicaciones' | 'Aerolínea'
  >('Todas');
  const [copiado, setCopiado] = useState<string | null>(null);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const copiarCodigo = async (codigo: string) => {
    try {
      await navigator.clipboard.writeText(codigo);
      setCopiado(codigo);
      mostrarToast(`Código ${codigo} copiado al portapapeles`);
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => setCopiado(null), 1600);
    } catch {
      mostrarToast({ mensaje: 'No se pudo copiar el código', tipo: 'alerta' });
    }
  };

  const codigosFiltrados = useMemo(() => {
    const q = busqueda.toLowerCase().trim();
    return CODIGOS_AREA_VE.filter((c) => {
      if (region !== 'Todas' && c.region !== region) return false;
      if (!q) return true;
      return (
        c.codigo.includes(q) ||
        c.estado.toLowerCase().includes(q) ||
        c.ciudades.toLowerCase().includes(q)
      );
    });
  }, [busqueda, region]);

  const lineasFiltradas = useMemo(() => {
    const q = busqueda.toLowerCase().trim();
    return LINEAS_ATENCION_VE.filter((l) => {
      if (categoriaAtencion !== 'Todas' && l.categoria !== categoriaAtencion) return false;
      if (!q) return true;
      return (
        l.nombre.toLowerCase().includes(q) ||
        l.telefono.includes(q) ||
        l.canalAlterno.toLowerCase().includes(q)
      );
    });
  }, [busqueda, categoriaAtencion]);

  return (
    <div className="space-y-5 max-w-6xl mx-auto">
      <PageHeader
        titulo="Códigos de Área, Operadoras y Encomiendas"
        descripcion="Consulta los códigos telefónicos fijos de toda Venezuela (+58), prefijos móviles, líneas de atención al cliente y guía de couriers nacionales."
        herramientaId="org-comunicaciones"
        estadisticas={[
          { valor: CODIGOS_AREA_VE.length, etiqueta: 'códigos 02XX', acento: true },
          { valor: LINEAS_ATENCION_VE.length, etiqueta: 'líneas de atención' },
          { valor: COURIERS_VENEZUELA.length, etiqueta: 'couriers nacionales' },
        ]}
      />

      <SegmentedTabs
        ariaLabel="Secciones de comunicaciones y encomiendas"
        activeId={tab}
        onChange={setTab}
        items={[
          {
            id: 'codigos',
            label: 'Códigos de Área',
            icono: IconComunicaciones,
            badge: CODIGOS_AREA_VE.length,
          },
          { id: 'atencion', label: 'Operadoras y Aerolíneas', icono: IconTelefono },
          { id: 'couriers', label: 'Encomiendas y Couriers', icono: IconTransporte },
        ]}
      />

      {tab === 'codigos' && (
        <div className="space-y-4">
          {/* Prefijos móviles y marcación internacional */}
          <section
            className={`${AMANO_CARD_CLASS} p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3`}
          >
            <div>
              <h2 className="text-xs font-black text-[#1456A0] dark:text-[#63A4FF]">
                Prefijos móviles de Venezuela (+58)
              </h2>
              <p className="text-xs text-[#627D98] dark:text-[#8EA4BE] mt-0.5 tabular-nums">
                Para llamar desde el exterior: marca <strong>+58</strong> seguido del código sin el
                cero inicial (ej. +58 212 ó +58 414).
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs tabular-nums">
              {PREFIJOS_MOVILES_VE.map((m) => (
                <span key={m.prefijo} className="text-[#334E68] dark:text-[#CBD5E1]">
                  <strong className="font-mono text-[#1456A0] dark:text-[#63A4FF]">
                    {m.prefijo}
                  </strong>{' '}
                  {m.operadora}
                </span>
              ))}
            </div>
          </section>

          {/* Buscador y filtro de códigos fijos */}
          <section className={`${AMANO_CARD_CLASS} p-4 sm:p-5 space-y-4`}>
            <div className="flex flex-col md:flex-row gap-3 md:items-center md:justify-between">
              <div className="relative flex-1 max-w-md">
                <IconBuscar className="w-4 h-4 text-[#627D98] dark:text-[#8EA4BE] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={busqueda}
                  onChange={(e) => setBusqueda(e.target.value)}
                  placeholder="Busca por código (0251), ciudad (Barquisimeto) o estado..."
                  className={`${AMANO_INPUT_CLASS} pl-10`}
                />
              </div>

              <SegmentedTabs
                ariaLabel="Filtrar por región"
                activeId={region}
                onChange={setRegion}
                items={(
                  [
                    'Todas',
                    'Capital',
                    'Central',
                    'Occidente',
                    'Andes',
                    'Oriente',
                    'Llanos',
                    'Guayana',
                    'Insular',
                  ] as RegionFiltro[]
                ).map((r) => ({ id: r, label: r }))}
              />
            </div>

            {codigosFiltrados.length === 0 ? (
              <EmptyState
                compacto
                titulo={`Sin códigos para «${busqueda}»`}
                descripcion="Prueba buscando por otro estado, ciudad o prefijo 02XX."
                etiquetaAccion="Limpiar filtros"
                onAccion={() => {
                  setBusqueda('');
                  setRegion('Todas');
                }}
              />
            ) : (
              <div className="divide-y divide-[#E2E7EE]/70 dark:divide-[#233854]">
                {codigosFiltrados.map((item) => (
                  <div
                    key={item.codigo}
                    className="py-3 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-baseline gap-2">
                        <span className="font-mono text-base font-black text-[#1456A0] dark:text-[#63A4FF] tabular-nums">
                          {item.codigo}
                        </span>
                        <span className="text-sm font-black text-[#102A43] dark:text-[#F5F7FA]">
                          {item.estado}
                        </span>
                        <span className="text-xs text-[#627D98] dark:text-[#8EA4BE]">
                          · Región {item.region}
                        </span>
                      </div>
                      <p className="text-xs text-[#334E68] dark:text-[#CBD5E1] mt-0.5">
                        {item.ciudades}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => copiarCodigo(item.codigo)}
                      className={`${AMANO_BTN_SECONDARY} min-h-[40px] px-3 py-1.5 text-xs shrink-0`}
                    >
                      {copiado === item.codigo ? (
                        <IconCheck className="w-3.5 h-3.5 text-[#1456A0] dark:text-[#63A4FF]" />
                      ) : (
                        <IconCopiar className="w-3.5 h-3.5" />
                      )}
                      <span className="tabular-nums">
                        {copiado === item.codigo ? 'Copiado' : item.codigo}
                      </span>
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {tab === 'atencion' && (
        <section className={`${AMANO_CARD_CLASS} p-4 sm:p-5 space-y-4`}>
          <div className="flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between">
            <div className="relative flex-1 max-w-md">
              <IconBuscar className="w-4 h-4 text-[#627D98] dark:text-[#8EA4BE] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
                placeholder="Buscar operadora o aerolínea (CANTV, Digitel, Laser...)"
                className={`${AMANO_INPUT_CLASS} pl-10`}
              />
            </div>

            <SegmentedTabs
              ariaLabel="Categoría de atención"
              activeId={categoriaAtencion}
              onChange={setCategoriaAtencion}
              items={[
                { id: 'Todas', label: 'Todas' },
                { id: 'Telecomunicaciones', label: 'Telecomunicaciones' },
                { id: 'Aerolínea', label: 'Aerolínea' },
              ]}
            />
          </div>

          {lineasFiltradas.length === 0 ? (
            <EmptyState
              compacto
              titulo="Sin líneas de atención coincidentes"
              descripcion="Ajusta el filtro o limpia el buscador para ver todas las empresas."
              etiquetaAccion="Ver todas"
              onAccion={() => {
                setBusqueda('');
                setCategoriaAtencion('Todas');
              }}
            />
          ) : (
            <div className="divide-y divide-[#E2E7EE]/70 dark:divide-[#233854]">
              {lineasFiltradas.map((l) => (
                <div
                  key={l.nombre}
                  className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="flex items-baseline gap-2">
                      <span className="text-sm font-black text-[#102A43] dark:text-[#F5F7FA]">
                        {l.nombre}
                      </span>
                      <span className="text-xs text-[#627D98] dark:text-[#8EA4BE]">
                        · {l.categoria}
                      </span>
                    </div>
                    <p className="text-xs text-[#334E68] dark:text-[#CBD5E1] mt-0.5">
                      {l.canalAlterno}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <a
                      href={`tel:${l.telefono.replace(/[^0-9+]/g, '')}`}
                      className={`${AMANO_BTN_PRIMARY} min-h-[40px] px-3.5 py-1.5 text-xs tabular-nums`}
                    >
                      <IconTelefono className="w-3.5 h-3.5 amano-icon-on-accent" />
                      <span>{l.telefono}</span>
                    </a>
                    <a
                      href={l.web}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`${AMANO_BTN_SECONDARY} min-h-[40px] px-3 py-1.5 text-xs`}
                    >
                      <span>Portal</span>
                      <IconEnlaceExterno className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {tab === 'couriers' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {COURIERS_VENEZUELA.map((c) => (
            <article
              key={c.id}
              className={`${AMANO_CARD_CLASS} p-5 flex flex-col justify-between gap-4`}
            >
              <div className="space-y-2.5">
                <div>
                  <h3 className="text-lg font-black text-[#102A43] dark:text-[#F5F7FA]">
                    {c.nombre}
                  </h3>
                  <p className="text-xs text-[#334E68] dark:text-[#CBD5E1] mt-0.5">{c.cobertura}</p>
                </div>

                <p className="text-xs text-[#627D98] dark:text-[#8EA4BE]">
                  <strong className="text-[#102A43] dark:text-[#F5F7FA]">Modalidades:</strong>{' '}
                  {c.modalidad}
                </p>

                <ul className="space-y-1.5 pt-2 border-t border-[#E2E7EE]/70 dark:border-[#233854]">
                  {c.consejos.map((tip) => (
                    <li
                      key={tip}
                      className="text-xs text-[#334E68] dark:text-[#CBD5E1] flex items-start gap-2"
                    >
                      <IconCheckCirculo className="w-3.5 h-3.5 text-[#1456A0] dark:text-[#63A4FF] shrink-0 mt-0.5" />
                      <span>{tip}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#E2E7EE]/70 dark:border-[#233854]">
                <a
                  href={`tel:${c.telefono.replace(/[^0-9+]/g, '')}`}
                  className={`${AMANO_BTN_SECONDARY} min-h-[42px] px-3.5 py-2 text-xs tabular-nums`}
                >
                  <IconTelefono className="w-3.5 h-3.5 text-[#1456A0] dark:text-[#63A4FF]" />
                  <span>{c.telefono}</span>
                </a>
                <a
                  href={c.webRastreo}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`${AMANO_BTN_PRIMARY} min-h-[42px] px-3.5 py-2 text-xs`}
                >
                  <span>Rastrear envío</span>
                  <IconEnlaceExterno className="w-3.5 h-3.5 amano-icon-on-accent" />
                </a>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
};
