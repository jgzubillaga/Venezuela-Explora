/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { ClasificacionIvaView } from './ClasificacionIvaView';
import { ComparadorPreciosView } from './ComparadorPreciosView';
import { BcvTasasView } from './BcvTasasView';
import { P2pDecisorView } from './P2pDecisorView';
import { IslrCalculadoraView } from './IslrCalculadoraView';
import { CalendarioTributarioView } from './CalendarioTributarioView';
import { ArancelAduanasView } from './ArancelAduanasView';
import { VueltoMixtoView } from './VueltoMixtoView';
import { FEATURE_FLAGS } from '../../config/features';
import { AMANO_CARD_CLASS, PageHeader } from '../../components/ui/DesignSystem';
import {
  IconAlimentos,
  IconCalendarioOrg,
  IconChevronAbajo,
  IconChevronArriba,
  IconComidaEscaner,
  IconDivisas,
  IconDocumentos,
  IconEscaner,
  IconEscudo,
  IconFlechaDerecha,
  IconIslr,
  IconIva,
  IconMercados,
  IconTasasBcv,
  IconVuelto,
} from '../../components/brand/AManoIcons';

export type ServicioEconomia = 'iva' | 'islr' | 'comparador' | 'bcv' | 'p2p' | 'vuelto' | 'calendario' | 'arancel';
export type SeccionComparador = 'escaner' | 'comparar' | 'catalogo';

export const EconomiaHubView: React.FC = () => {
  const [servicioActivo, setServicioActivo] = useState<ServicioEconomia>('iva');
  const [seccionComparador, setSeccionComparador] = useState<SeccionComparador>('escaner');
  const [submenuAbierto, setSubmenuAbierto] = useState(false);

  // Sincronización con el hash de la URL (#economia?tab=...&seccion=...)
  useEffect(() => {
    const sincronizarHash = () => {
      const hash = window.location.hash;
      if (hash.startsWith('#economia')) {
        const query = hash.split('?')[1];
        if (query) {
          const params = new URLSearchParams(query);
          const tab = params.get('tab') as ServicioEconomia;
          const seccion = params.get('seccion') as SeccionComparador | null;

          if (['iva', 'islr', 'comparador', 'bcv', 'p2p', 'vuelto'].includes(tab)) {
            setServicioActivo(tab);
            if (tab === 'comparador') {
              setSeccionComparador(
                seccion && ['escaner', 'comparar', 'catalogo'].includes(seccion)
                  ? seccion
                  : 'escaner'
              );
            }
          } else if (tab === 'calendario' && FEATURE_FLAGS.CALENDARIO_SENIAT) {
            setServicioActivo('calendario');
          } else if (tab === 'arancel' && FEATURE_FLAGS.ARANCEL_ADUANAS) {
            setServicioActivo('arancel');
          }
        }
      }
    };

    sincronizarHash();
    window.addEventListener('hashchange', sincronizarHash);
    return () => window.removeEventListener('hashchange', sincronizarHash);
  }, []);

  const handleSeleccionarServicio = (
    servicio: ServicioEconomia,
    seccion: SeccionComparador = 'escaner'
  ) => {
    setServicioActivo(servicio);
    if (servicio === 'comparador') {
      setSeccionComparador(seccion);
      window.location.hash = `#economia?tab=comparador&seccion=${seccion}`;
    } else {
      window.location.hash = `#economia?tab=${servicio}`;
    }
  };

  const herramientaIdActiva =
    servicioActivo === 'bcv'
      ? 'fin-bcv'
      : servicioActivo === 'p2p'
      ? 'fin-p2p'
      : servicioActivo === 'comparador'
      ? 'fin-escaner'
      : servicioActivo === 'vuelto'
      ? 'calc-vuelto'
      : 'calc-impuestos';

  const herramientasSecundarias: Array<{
    id: ServicioEconomia;
    titulo: string;
    descripcion: string;
    etiqueta: string;
    icono: React.ComponentType<{ className?: string }>;
    badgeClass: string;
  }> = [
    {
      id: 'bcv',
      titulo: 'Tasas Oficiales del Banco Central de Venezuela (BCV)',
      descripcion: 'Cotizaciones oficiales de divisas en vivo (USD, EUR, CNY, TRY, RUB) y serie histórica',
      etiqueta: 'Consultar',
      icono: IconTasasBcv,
      badgeClass: 'bg-[#718653]/18 text-[#556B3A] dark:text-[#B7C77A]',
    },
    {
      id: 'p2p',
      titulo: 'P2P Decisor · Monitor USDT/VES, Mesa Cambiaria BCV y Remesas',
      descripcion: 'Libro Binance P2P en vivo, brecha BCV, simulador IGTF 3%, cotizador de remesas y registro FIFO',
      etiqueta: 'Abrir',
      icono: IconDivisas,
      badgeClass: 'bg-[#173F46]/12 dark:bg-[#173F46]/45 text-[#173F46] dark:text-[#9FD0D6]',
    },
    {
      id: 'islr',
      titulo: 'Calculadora ISLR Venezuela · Tarifa N° 1 (Personas Naturales)',
      descripcion: 'Desgravamen Único vs. Detallado (Art. 59/60), rebajas familiares (Art. 61), retenciones AR-C y 8 pasos SENIAT',
      etiqueta: 'Calcular',
      icono: IconIslr,
      badgeClass: 'bg-[#244E66]/14 text-[#1C4257] dark:text-[#8DC0DE]',
    },
    {
      id: 'vuelto',
      titulo: 'Calculadora de Vuelto Mixto y Cobros (VES / USD / EUR / USDT)',
      descripcion: 'Pagos combinados, IGTF 3% solo sobre divisas, IVA 16%, desglose en efectivo + Pago Móvil e historial local',
      etiqueta: 'Calcular',
      icono: IconVuelto,
      badgeClass: 'bg-[#1F635C]/14 text-[#19534D] dark:text-[#86D1C8]',
    },
  ];

  return (
    <div className="space-y-6 sm:space-y-8">
      <PageHeader
        titulo="Economía, Tributos y Cotizaciones"
        descripcion="Herramientas de orientación del IVA, escáner y comparador de precios, y tipos de cambio oficiales del BCV."
        herramientaId={herramientaIdActiva}
        accion={
          <div className="flex items-center gap-1.5 text-xs text-[#3E5343] dark:text-[#D7D2C2]">
            <IconEscudo className="w-4 h-4 shrink-0" />
            <span>Normativa tributaria y financiera vigente</span>
          </div>
        }
      />

      {/* 1. NAVEGACIÓN PRINCIPAL DE HERRAMIENTAS */}
      <section className={`${AMANO_CARD_CLASS} p-4 sm:p-5 space-y-4`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] font-black uppercase tracking-wider text-[#5C6E5F] dark:text-[#A3B09A]">
            Herramientas económicas
          </span>
          <span className="text-[11px] text-[#5C6E5F] dark:text-[#A3B09A]">
            Selecciona una herramienta para comenzar
          </span>
        </div>

        {/* BLOQUE PRINCIPAL: IVA Y COMPARADOR DE PRECIOS */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {/* Orientación del IVA */}
          <button
            type="button"
            onClick={() => handleSeleccionarServicio('iva')}
            className={`min-h-[64px] p-4 rounded-xl border text-left transition flex items-start gap-3.5 group relative ${
              servicioActivo === 'iva'
                ? 'bg-[#263B2B] dark:bg-[#B7C77A] text-[#F5F1E5] dark:text-[#111B14] border-transparent shadow-xs amano-icon-on-accent'
                : 'bg-[#F5F1E5] dark:bg-[#111B14] border-[#E2DDD0] dark:border-[#2F4736] text-[#263B2B] dark:text-[#F5F1E5] hover:border-[#718653] dark:hover:border-[#B7C77A]'
            }`}
          >
            <div
              className={`p-2.5 rounded-xl shrink-0 transition-colors ${
                servicioActivo === 'iva'
                  ? 'bg-white/15 dark:bg-[#111B14]/15 amano-icon-on-accent'
                  : 'bg-[#173F46]/12 dark:bg-[#173F46]/45 text-[#173F46] dark:text-[#9FD0D6]'
              }`}
            >
              <IconIva className="w-5 h-5" />
            </div>

            <div className="space-y-1 flex-1 min-w-0">
              <span className="text-sm sm:text-base font-black block truncate">
                Orientación del IVA
              </span>
              <p
                className={`text-xs leading-snug line-clamp-2 ${
                  servicioActivo === 'iva'
                    ? 'text-[#D7D2C2] dark:text-[#263B2B]'
                    : 'text-[#5C6E5F] dark:text-[#A3B09A]'
                }`}
              >
                Cálculo bidireccional y clasificación oficial de alícuotas (16%, 8%, 31%, 0%). G.O. Ext. 6.507.
              </p>
            </div>
          </button>

          {/* Comparador de precios y escáner */}
          <div
            className={`min-h-[64px] p-4 rounded-xl border text-left transition flex flex-col justify-between gap-3 group relative ${
              servicioActivo === 'comparador'
                ? 'bg-[#263B2B] dark:bg-[#1A291E] text-[#F5F1E5] border-[#718653] dark:border-[#B7C77A] shadow-xs'
                : 'bg-[#F5F1E5] dark:bg-[#111B14] border-[#E2DDD0] dark:border-[#2F4736] text-[#263B2B] dark:text-[#F5F1E5] hover:border-[#718653] dark:hover:border-[#B7C77A]'
            }`}
          >
            <div
              onClick={() => handleSeleccionarServicio('comparador', 'escaner')}
              className="flex items-start gap-3.5 cursor-pointer"
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  handleSeleccionarServicio('comparador', 'escaner');
                }
              }}
            >
              <div
                className={`p-2.5 rounded-xl shrink-0 transition-colors ${
                  servicioActivo === 'comparador'
                    ? 'bg-white/15 amano-icon-on-accent'
                    : 'bg-[#718653]/18 text-[#556B3A] dark:text-[#B7C77A]'
                }`}
              >
                <IconComidaEscaner className="w-5 h-5" />
              </div>

              <div className="space-y-1 flex-1 min-w-0">
                <span className="text-sm sm:text-base font-black block truncate">
                  Comparador de precios y escáner
                </span>
                <p
                  className={`text-xs leading-snug line-clamp-2 ${
                    servicioActivo === 'comparador'
                      ? 'text-[#D7D2C2]'
                      : 'text-[#5C6E5F] dark:text-[#A3B09A]'
                  }`}
                >
                  Escáner de códigos de barra (cámara y manual), comparación comunitaria y catálogo de productos.
                </p>
              </div>
            </div>

            {/* Tres accesos directos */}
            <div className="pt-2.5 border-t border-[#E2DDD0]/30 dark:border-[#2F4736] grid grid-cols-1 sm:grid-cols-3 gap-1.5 w-full">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleSeleccionarServicio('comparador', 'escaner');
                }}
                className={`min-h-[42px] px-2.5 py-1.5 rounded-lg text-xs font-bold transition flex items-center justify-center gap-1.5 ${
                  servicioActivo === 'comparador' && seccionComparador === 'escaner'
                    ? 'bg-[#B7C77A] text-[#111B14] shadow-xs amano-icon-mono'
                    : servicioActivo === 'comparador'
                    ? 'bg-white/10 text-[#F5F1E5] hover:bg-white/20 border border-[#F5F1E5]/20 amano-icon-on-accent'
                    : 'bg-white dark:bg-[#1A291E] text-[#173F46] dark:text-[#B7C77A] hover:border-[#718653] border border-[#E2DDD0] dark:border-[#2F4736]'
                }`}
                title="Escanear código de barras con cámara o entrada manual"
              >
                <IconEscaner className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">Escanear producto</span>
              </button>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleSeleccionarServicio('comparador', 'comparar');
                }}
                className={`min-h-[42px] px-2.5 py-1.5 rounded-lg text-xs font-bold transition flex items-center justify-center gap-1.5 ${
                  servicioActivo === 'comparador' && seccionComparador === 'comparar'
                    ? 'bg-[#B7C77A] text-[#111B14] shadow-xs amano-icon-mono'
                    : servicioActivo === 'comparador'
                    ? 'bg-white/10 text-[#F5F1E5] hover:bg-white/20 border border-[#F5F1E5]/20 amano-icon-on-accent'
                    : 'bg-white dark:bg-[#1A291E] text-[#3E5343] dark:text-[#D7D2C2] hover:border-[#718653] border border-[#E2DDD0] dark:border-[#2F4736]'
                }`}
                title="Comparar precios comunitarios en comercios"
              >
                <IconMercados className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">Comparar precios</span>
              </button>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleSeleccionarServicio('comparador', 'catalogo');
                }}
                className={`min-h-[42px] px-2.5 py-1.5 rounded-lg text-xs font-bold transition flex items-center justify-center gap-1.5 ${
                  servicioActivo === 'comparador' && seccionComparador === 'catalogo'
                    ? 'bg-[#B7C77A] text-[#111B14] shadow-xs amano-icon-mono'
                    : servicioActivo === 'comparador'
                    ? 'bg-white/10 text-[#F5F1E5] hover:bg-white/20 border border-[#F5F1E5]/20 amano-icon-on-accent'
                    : 'bg-white dark:bg-[#1A291E] text-[#3E5343] dark:text-[#D7D2C2] hover:border-[#718653] border border-[#E2DDD0] dark:border-[#2F4736]'
                }`}
                title="Ver catálogo de rubros registrados"
              >
                <IconAlimentos className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">Catálogo</span>
              </button>
            </div>
          </div>
        </div>

        {/* HERRAMIENTAS ADICIONALES */}
        <div className="pt-2 border-t border-[#E2DDD0] dark:border-[#2F4736] space-y-2">
          {herramientasSecundarias.map((item) => {
            const Icono = item.icono;
            const activo = servicioActivo === item.id;
            return (
              <button
                type="button"
                key={item.id}
                onClick={() => handleSeleccionarServicio(item.id)}
                className={`w-full min-h-[48px] p-3 rounded-xl border text-left transition flex items-center justify-between gap-3 ${
                  activo
                    ? 'bg-[#173F46] dark:bg-[#B7C77A] text-[#F5F1E5] dark:text-[#111B14] border-transparent shadow-xs amano-icon-on-accent'
                    : 'bg-[#F5F1E5] dark:bg-[#111B14] border-[#E2DDD0] dark:border-[#2F4736] text-[#263B2B] dark:text-[#F5F1E5] hover:border-[#718653] dark:hover:border-[#B7C77A]'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`p-2 rounded-lg shrink-0 ${
                      activo
                        ? 'bg-white/15 dark:bg-[#111B14]/15 amano-icon-on-accent'
                        : item.badgeClass
                    }`}
                  >
                    <Icono className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <span className="font-black text-xs sm:text-sm block truncate">
                      {item.titulo}
                    </span>
                    <span
                      className={`text-[10px] block truncate ${
                        activo ? 'text-[#D7D2C2] dark:text-[#263B2B]' : 'text-[#5C6E5F] dark:text-[#A3B09A]'
                      }`}
                    >
                      {item.descripcion}
                    </span>
                  </div>
                </div>

                <span
                  className={`text-xs font-bold inline-flex items-center gap-1 shrink-0 ${
                    activo
                      ? 'text-[#B7C77A] dark:text-[#111B14]'
                      : 'text-[#173F46] dark:text-[#B7C77A]'
                  }`}
                >
                  <span>{activo ? 'Activa' : item.etiqueta}</span>
                  <IconFlechaDerecha className="w-3.5 h-3.5" />
                </span>
              </button>
            );
          })}

          {(FEATURE_FLAGS.CALENDARIO_SENIAT || FEATURE_FLAGS.ARANCEL_ADUANAS) && (
            <div className="pt-2">
              <button
                type="button"
                onClick={() => setSubmenuAbierto(!submenuAbierto)}
                className="w-full py-2 px-3 rounded-lg text-xs font-bold text-[#3E5343] dark:text-[#D7D2C2] hover:bg-[#F5F1E5] dark:hover:bg-[#213326] flex items-center justify-between"
              >
                <span>Otras Consultas Tributarias y Aduaneras</span>
                {submenuAbierto ? <IconChevronArriba className="w-4 h-4" /> : <IconChevronAbajo className="w-4 h-4" />}
              </button>

              {submenuAbierto && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2">
                  {FEATURE_FLAGS.CALENDARIO_SENIAT && (
                    <button
                      type="button"
                      onClick={() => handleSeleccionarServicio('calendario')}
                      className={`p-3 rounded-xl border text-left transition flex items-center gap-2.5 ${
                        servicioActivo === 'calendario'
                          ? 'bg-[#173F46] dark:bg-[#B7C77A] text-[#F5F1E5] dark:text-[#111B14] border-transparent amano-icon-on-accent'
                          : 'bg-white dark:bg-[#1A291E] border-[#E2DDD0] dark:border-[#2F4736] text-[#263B2B] dark:text-[#F5F1E5]'
                      }`}
                    >
                      <IconCalendarioOrg className="w-4 h-4" />
                      <span className="text-xs font-bold">Calendario SENIAT 2026</span>
                    </button>
                  )}

                  {FEATURE_FLAGS.ARANCEL_ADUANAS && (
                    <button
                      type="button"
                      onClick={() => handleSeleccionarServicio('arancel')}
                      className={`p-3 rounded-xl border text-left transition flex items-center gap-2.5 ${
                        servicioActivo === 'arancel'
                          ? 'bg-[#173F46] dark:bg-[#B7C77A] text-[#F5F1E5] dark:text-[#111B14] border-transparent amano-icon-on-accent'
                          : 'bg-white dark:bg-[#1A291E] border-[#E2DDD0] dark:border-[#2F4736] text-[#263B2B] dark:text-[#F5F1E5]'
                      }`}
                    >
                      <IconDocumentos className="w-4 h-4" />
                      <span className="text-xs font-bold">Arancel de Aduanas</span>
                    </button>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </section>

      {/* 2. CONTENIDO DINÁMICO SEGÚN SERVICIO ACTIVO */}
      <div className="space-y-6">
        {servicioActivo === 'iva' && <ClasificacionIvaView />}
        {servicioActivo === 'islr' && <IslrCalculadoraView />}
        {servicioActivo === 'comparador' && (
          <ComparadorPreciosView key={seccionComparador} seccionInicial={seccionComparador} />
        )}
        {servicioActivo === 'bcv' && <BcvTasasView />}
        {servicioActivo === 'p2p' && <P2pDecisorView />}
        {servicioActivo === 'vuelto' && <VueltoMixtoView />}
        {servicioActivo === 'calendario' && FEATURE_FLAGS.CALENDARIO_SENIAT && <CalendarioTributarioView />}
        {servicioActivo === 'arancel' && FEATURE_FLAGS.ARANCEL_ADUANAS && <ArancelAduanasView />}
      </div>
    </div>
  );
};
