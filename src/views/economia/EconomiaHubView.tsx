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
import {
  ArrowLeftRight,
  Calculator,
  Percent,
  TrendingUp,
  DollarSign,
  ChevronDown,
  ChevronUp,
  ShieldCheck,
  Calendar,
  FileSpreadsheet,
  ScanBarcode,
  Package,
  ChevronRight,
  Wallet,
} from 'lucide-react';
import { PageHeader } from '../../components/ui/DesignSystem';

export type ServicioEconomia = 'iva' | 'islr' | 'comparador' | 'bcv' | 'p2p' | 'vuelto' | 'calendario' | 'arancel';
export type SeccionComparador = 'escaner' | 'comparar' | 'catalogo';

export const EconomiaHubView: React.FC = () => {
  // Orientación del IVA por defecto
  const [servicioActivo, setServicioActivo] = useState<ServicioEconomia>('iva');
  // Sección del Comparador: 'escaner' como vista predeterminada obligatoria al cargar el módulo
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
              // El escáner es la vista predeterminada al cargar el módulo si no se especifica otra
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

  return (
    <div className="space-y-6 sm:space-y-8">
      {/* Encabezado limpio y consistente */}
      <PageHeader
        titulo="Economía, Tributos y Cotizaciones"
        descripcion="Herramientas de orientación del IVA, escáner y comparador de precios, y tipos de cambio oficiales del BCV."
        herramientaId={herramientaIdActiva}
        accion={
          <div className="flex items-center gap-1.5 text-xs text-slate-600">
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>Normativa tributaria y financiera vigente</span>
          </div>
        }
      />

      {/* 1. NAVEGACIÓN PRINCIPAL DE HERRAMIENTAS */}
      <section className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-2xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Herramientas económicas
          </span>
          <span className="text-[11px] text-slate-400">
            Selecciona una herramienta para comenzar
          </span>
        </div>

        {/* BLOQUE PRINCIPAL: IVA Y COMPARADOR DE PRECIOS */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {/* Orientación del IVA */}
          <button
            onClick={() => handleSeleccionarServicio('iva')}
            className={`min-h-[64px] p-4 rounded-xl border text-left transition flex items-start gap-3.5 group relative ${
              servicioActivo === 'iva'
                ? 'bg-[#00277A] text-white border-[#00277A] shadow-xs'
                : 'bg-white border-slate-200 text-slate-800 hover:border-[#00277A] hover:bg-slate-50/80'
            }`}
          >
            <div
              className={`p-2.5 rounded-xl shrink-0 transition-colors ${
                servicioActivo === 'iva'
                  ? 'bg-white/15 text-[#F8D800]'
                  : 'bg-blue-50 text-[#00277A] group-hover:bg-[#00277A] group-hover:text-white'
              }`}
            >
              <Percent className="w-5 h-5" />
            </div>

            <div className="space-y-1 flex-1 min-w-0">
              <span className="font-marmelad text-sm sm:text-base font-bold block truncate">
                Orientación del IVA
              </span>
              <p
                className={`text-xs leading-snug line-clamp-2 ${
                  servicioActivo === 'iva' ? 'text-white/85' : 'text-slate-500'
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
                ? 'bg-[#00277A] text-white border-[#00277A] shadow-xs'
                : 'bg-white border-slate-200 text-slate-800 hover:border-[#00277A] hover:bg-slate-50/80'
            }`}
          >
            {/* Cabecera de la tarjeta con acción directa al escáner por defecto */}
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
                    ? 'bg-white/15 text-[#F8D800]'
                    : 'bg-blue-50 text-[#0050B8] group-hover:bg-[#00277A] group-hover:text-white'
                }`}
              >
                <TrendingUp className="w-5 h-5" />
              </div>

              <div className="space-y-1 flex-1 min-w-0">
                <span className="font-marmelad text-sm sm:text-base font-bold block truncate">
                  Comparador de precios y escáner
                </span>
                <p
                  className={`text-xs leading-snug line-clamp-2 ${
                    servicioActivo === 'comparador' ? 'text-white/85' : 'text-slate-500'
                  }`}
                >
                  Escáner de códigos de barra (cámara y manual), comparación comunitaria y catálogo de productos.
                </p>
              </div>
            </div>

            {/* Tres botones claros: Escanear producto, Comparar precios, Catálogo de productos */}
            <div className="pt-2.5 border-t border-slate-100/25 grid grid-cols-1 sm:grid-cols-3 gap-1.5 w-full">
              {/* Botón 1: Escanear producto (Vista predeterminada) */}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleSeleccionarServicio('comparador', 'escaner');
                }}
                className={`min-h-[42px] px-2.5 py-1.5 rounded-lg text-xs font-bold transition flex items-center justify-center gap-1.5 ${
                  servicioActivo === 'comparador' && seccionComparador === 'escaner'
                    ? 'bg-[#F8D800] text-slate-950 shadow-xs ring-2 ring-[#F8D800]/50'
                    : servicioActivo === 'comparador'
                    ? 'bg-white/10 text-white hover:bg-white/20 border border-white/20'
                    : 'bg-blue-50 text-[#00277A] hover:bg-[#00277A] hover:text-white border border-blue-200/60'
                }`}
                title="Escanear código de barras con cámara o entrada manual"
              >
                <ScanBarcode className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">Escanear producto</span>
              </button>

              {/* Botón 2: Comparar precios */}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleSeleccionarServicio('comparador', 'comparar');
                }}
                className={`min-h-[42px] px-2.5 py-1.5 rounded-lg text-xs font-bold transition flex items-center justify-center gap-1.5 ${
                  servicioActivo === 'comparador' && seccionComparador === 'comparar'
                    ? 'bg-[#F8D800] text-slate-950 shadow-xs ring-2 ring-[#F8D800]/50'
                    : servicioActivo === 'comparador'
                    ? 'bg-white/10 text-white hover:bg-white/20 border border-white/20'
                    : 'bg-slate-50 text-slate-700 hover:bg-[#00277A] hover:text-white border border-slate-200'
                }`}
                title="Comparar precios comunitarios en comercios"
              >
                <TrendingUp className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">Comparar precios</span>
              </button>

              {/* Botón 3: Catálogo de productos */}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleSeleccionarServicio('comparador', 'catalogo');
                }}
                className={`min-h-[42px] px-2.5 py-1.5 rounded-lg text-xs font-bold transition flex items-center justify-center gap-1.5 ${
                  servicioActivo === 'comparador' && seccionComparador === 'catalogo'
                    ? 'bg-[#F8D800] text-slate-950 shadow-xs ring-2 ring-[#F8D800]/50'
                    : servicioActivo === 'comparador'
                    ? 'bg-white/10 text-white hover:bg-white/20 border border-white/20'
                    : 'bg-slate-50 text-slate-700 hover:bg-[#00277A] hover:text-white border border-slate-200'
                }`}
                title="Ver catálogo de rubros registrados"
              >
                <Package className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">Catálogo de productos</span>
              </button>
            </div>
          </div>
        </div>

        {/* SECCIÓN DESPLEGABLE / SUBMENÚ COMPACTO DE HERRAMIENTAS ADICIONALES */}
        <div className="pt-2 border-t border-slate-100 space-y-2">
          {/* Opción 3: Tasas Oficiales BCV (Acceso directo limpio) */}
          <button
            onClick={() => handleSeleccionarServicio('bcv')}
            className={`w-full min-h-[48px] p-3 rounded-xl border text-left transition flex items-center justify-between ${
              servicioActivo === 'bcv'
                ? 'bg-[#00277A] text-white border-[#00277A]'
                : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
            }`}
          >
            <div className="flex items-center gap-3">
              <div
                className={`p-2 rounded-lg ${
                  servicioActivo === 'bcv' ? 'bg-white/15 text-[#F8D800]' : 'bg-amber-100 text-amber-800'
                }`}
              >
                <DollarSign className="w-4 h-4" />
              </div>
              <div>
                <span className="font-bold text-xs sm:text-sm block">
                  Tasas Oficiales del Banco Central de Venezuela (BCV)
                </span>
                <span
                  className={`text-[10px] block ${
                    servicioActivo === 'bcv' ? 'text-white/80' : 'text-slate-500'
                  }`}
                >
                  Cotizaciones oficiales de divisas en vivo (USD, EUR, CNY, TRY, RUB) y serie histórica
                </span>
              </div>
            </div>

            <span
              className={`text-xs font-semibold inline-flex items-center gap-1 shrink-0 ${
                servicioActivo === 'bcv' ? 'text-[#F8D800]' : 'text-[#0050B8]'
              }`}
            >
              <span>{servicioActivo === 'bcv' ? 'Activa' : 'Consultar'}</span>
              <ChevronRight className="w-4 h-4" />
            </span>
          </button>

          {/* Opción 4: P2P Decisor · USDT/VES, Mesa Cambiaria BCV y Remesas */}
          <button
            onClick={() => handleSeleccionarServicio('p2p')}
            className={`w-full min-h-[48px] p-3 rounded-xl border text-left transition flex items-center justify-between ${
              servicioActivo === 'p2p'
                ? 'bg-[#00277A] text-white border-[#00277A]'
                : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
            }`}
          >
            <div className="flex items-center gap-3">
              <div
                className={`p-2 rounded-lg ${
                  servicioActivo === 'p2p' ? 'bg-white/15 text-[#F8D800]' : 'bg-emerald-100 text-emerald-800'
                }`}
              >
                <ArrowLeftRight className="w-4 h-4" />
              </div>
              <div>
                <span className="font-bold text-xs sm:text-sm block">
                  P2P Decisor · Monitor USDT/VES, Mesa Cambiaria BCV y Remesas
                </span>
                <span
                  className={`text-[10px] block ${
                    servicioActivo === 'p2p' ? 'text-white/80' : 'text-slate-500'
                  }`}
                >
                  Libro Binance P2P en vivo, brecha BCV, simulador IGTF 3%, cotizador de remesas y registro FIFO
                </span>
              </div>
            </div>

            <span
              className={`text-xs font-semibold inline-flex items-center gap-1 shrink-0 ${
                servicioActivo === 'p2p' ? 'text-[#F8D800]' : 'text-[#0050B8]'
              }`}
            >
              <span>{servicioActivo === 'p2p' ? 'Activa' : 'Abrir'}</span>
              <ChevronRight className="w-4 h-4" />
            </span>
          </button>

          {/* Opción 5: Calculadora ISLR Venezuela · Tarifa N° 1 */}
          <button
            onClick={() => handleSeleccionarServicio('islr')}
            className={`w-full min-h-[48px] p-3 rounded-xl border text-left transition flex items-center justify-between ${
              servicioActivo === 'islr'
                ? 'bg-[#00277A] text-white border-[#00277A]'
                : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
            }`}
          >
            <div className="flex items-center gap-3">
              <div
                className={`p-2 rounded-lg ${
                  servicioActivo === 'islr' ? 'bg-white/15 text-[#F8D800]' : 'bg-indigo-100 text-indigo-800'
                }`}
              >
                <Calculator className="w-4 h-4" />
              </div>
              <div>
                <span className="font-bold text-xs sm:text-sm block">
                  Calculadora ISLR Venezuela · Tarifa N° 1 (Personas Naturales)
                </span>
                <span
                  className={`text-[10px] block ${
                    servicioActivo === 'islr' ? 'text-white/80' : 'text-slate-500'
                  }`}
                >
                  Desgravamen Único vs. Detallado (Art. 59/60), rebajas familiares (Art. 61), retenciones AR-C y 8 pasos SENIAT
                </span>
              </div>
            </div>

            <span
              className={`text-xs font-semibold inline-flex items-center gap-1 shrink-0 ${
                servicioActivo === 'islr' ? 'text-[#F8D800]' : 'text-[#0050B8]'
              }`}
            >
              <span>{servicioActivo === 'islr' ? 'Activa' : 'Calcular'}</span>
              <ChevronRight className="w-4 h-4" />
            </span>
          </button>

          {/* Opción 6: Calculadora de Vuelto Mixto y Cobros */}
          <button
            onClick={() => handleSeleccionarServicio('vuelto')}
            className={`w-full min-h-[48px] p-3 rounded-xl border text-left transition flex items-center justify-between ${
              servicioActivo === 'vuelto'
                ? 'bg-[#00277A] text-white border-[#00277A]'
                : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
            }`}
          >
            <div className="flex items-center gap-3">
              <div
                className={`p-2 rounded-lg ${
                  servicioActivo === 'vuelto' ? 'bg-white/15 text-[#F8D800]' : 'bg-teal-100 text-teal-800'
                }`}
              >
                <Wallet className="w-4 h-4" />
              </div>
              <div>
                <span className="font-bold text-xs sm:text-sm block">
                  Calculadora de Vuelto Mixto y Cobros (VES / USD / EUR / USDT)
                </span>
                <span
                  className={`text-[10px] block ${
                    servicioActivo === 'vuelto' ? 'text-white/80' : 'text-slate-500'
                  }`}
                >
                  Pagos combinados, IGTF 3% solo sobre divisas, IVA 16%, desglose en efectivo + Pago Móvil e historial local
                </span>
              </div>
            </div>

            <span
              className={`text-xs font-semibold inline-flex items-center gap-1 shrink-0 ${
                servicioActivo === 'vuelto' ? 'text-[#F8D800]' : 'text-[#0050B8]'
              }`}
            >
              <span>{servicioActivo === 'vuelto' ? 'Activa' : 'Calcular'}</span>
              <ChevronRight className="w-4 h-4" />
            </span>
          </button>

          {/* Submenú colapsable para futuros módulos técnicos cuando sean activados */}
          {(FEATURE_FLAGS.CALENDARIO_SENIAT || FEATURE_FLAGS.ARANCEL_ADUANAS) && (
            <div className="pt-2">
              <button
                onClick={() => setSubmenuAbierto(!submenuAbierto)}
                className="w-full py-2 px-3 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-100 flex items-center justify-between"
              >
                <span>Otras Consultas Tributarias y Aduaneras</span>
                {submenuAbierto ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              </button>

              {submenuAbierto && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2">
                  {FEATURE_FLAGS.CALENDARIO_SENIAT && (
                    <button
                      onClick={() => handleSeleccionarServicio('calendario')}
                      className={`p-3 rounded-xl border text-left transition flex items-center gap-2.5 ${
                        servicioActivo === 'calendario'
                          ? 'bg-[#00277A] text-white border-[#00277A]'
                          : 'bg-white border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      <Calendar className="w-4 h-4 text-[#0050B8]" />
                      <span className="text-xs font-bold">Calendario SENIAT 2026</span>
                    </button>
                  )}

                  {FEATURE_FLAGS.ARANCEL_ADUANAS && (
                    <button
                      onClick={() => handleSeleccionarServicio('arancel')}
                      className={`p-3 rounded-xl border text-left transition flex items-center gap-2.5 ${
                        servicioActivo === 'arancel'
                          ? 'bg-[#00277A] text-white border-[#00277A]'
                          : 'bg-white border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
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
