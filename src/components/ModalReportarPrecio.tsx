/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Producto, PrecioReportado, dataService } from '../services/dataService';
import { TasaCambio, convertirUsdABs, convertirBsAUsd, formatearMoneda } from '../services/rateService';
import {
  AMANO_BTN_PRIMARY,
  AMANO_BTN_SECONDARY,
  AMANO_INPUT_CLASS,
} from './ui/DesignSystem';
import {
  IconAlerta,
  IconCerrar,
  IconCheck,
  IconComparadorPrecios,
  IconMercados,
  IconUbicacion,
} from './brand/AManoIcons';

interface ModalReportarPrecioProps {
  producto: Producto;
  tasa: TasaCambio;
  onCerrar: () => void;
  onPrecioReportado: (nuevoPrecio: PrecioReportado) => void;
}

export const ModalReportarPrecio: React.FC<ModalReportarPrecioProps> = ({
  producto,
  tasa,
  onCerrar,
  onPrecioReportado,
}) => {
  const [tienda, setTienda] = useState('');
  const [precioInput, setPrecioInput] = useState('');
  const [moneda, setMoneda] = useState<'USD' | 'Bs'>('USD');
  const [ciudad, setCiudad] = useState('Caracas');
  const [tiendasConocidas, setTiendasConocidas] = useState<string[]>([]);
  const [ciudadesConocidas, setCiudadesConocidas] = useState<string[]>([]);
  const [guardando, setGuardando] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    dataService.obtenerTiendasConocidas().then(setTiendasConocidas);
    dataService.obtenerCiudadesConocidas().then(setCiudadesConocidas);
  }, []);

  const montoNumerico = parseFloat(precioInput.replace(',', '.')) || 0;
  const montoConvertido =
    montoNumerico > 0
      ? moneda === 'USD'
        ? convertirUsdABs(montoNumerico, tasa.tasaBsPorUsd)
        : convertirBsAUsd(montoNumerico, tasa.tasaBsPorUsd)
      : 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tienda.trim()) {
      setErrorMsg('Por favor indica el nombre de la tienda o supermercado.');
      return;
    }
    if (montoNumerico <= 0) {
      setErrorMsg('Por favor ingresa un precio válido mayor a cero.');
      return;
    }
    if (!ciudad.trim()) {
      setErrorMsg('Por favor indica la ciudad o localidad.');
      return;
    }

    setGuardando(true);
    setErrorMsg(null);

    try {
      const nuevo = await dataService.reportarPrecio({
        codigoProducto: producto.codigo,
        tienda: tienda.trim(),
        precio: montoNumerico,
        moneda,
        ciudad: ciudad.trim(),
        tasaAlReportar: tasa.tasaBsPorUsd,
        reportadoPor: 'Usuario comunitario',
      });

      onPrecioReportado(nuevo);
      onCerrar();
    } catch (err: any) {
      setErrorMsg(err?.message || 'Error al guardar el precio reportado.');
    } finally {
      setGuardando(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0D1726]/65 backdrop-blur-xs amano-backdrop-enter"
      role="dialog"
      aria-modal="true"
      aria-label="Reportar precio"
      onClick={onCerrar}
    >
      <div
        className="bg-white dark:bg-[#14243A] rounded-2xl max-w-sm w-full p-5 shadow-2xl border border-[#E2E7EE] dark:border-[#233854] space-y-4 max-h-[92vh] overflow-y-auto vx-sheet-enter"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Cabecera */}
        <div className="flex items-center justify-between pb-3 border-b border-[#E2E7EE] dark:border-[#233854]">
          <div className="min-w-0 pr-2">
            <h3 className="font-black text-base text-[#102A43] dark:text-[#F5F7FA] truncate">
              Reportar precio
            </h3>
            <p className="text-[11px] text-[#627D98] dark:text-[#8EA4BE] truncate">
              {producto.nombre}
            </p>
          </div>
          <button
            type="button"
            onClick={onCerrar}
            aria-label="Cerrar"
            className="min-h-[38px] min-w-[38px] rounded-xl text-[#627D98] dark:text-[#8EA4BE] hover:text-[#102A43] dark:hover:text-[#F5F7FA] hover:bg-[#F1F3F6] dark:hover:bg-[#1B2F4A] flex items-center justify-center transition shrink-0"
          >
            <IconCerrar className="w-5 h-5" />
          </button>
        </div>

        {/* Formulario */}
        <form onSubmit={handleSubmit} className="space-y-3.5">
          {/* Tienda o Supermercado con autocompletado */}
          <div className="space-y-1">
            <label className="text-xs font-bold text-[#102A43] dark:text-[#F5F7FA] flex items-center gap-1.5">
              <IconMercados className="w-3.5 h-3.5 text-[#1456A0] dark:text-[#63A4FF]" />
              <span>Tienda o Comercio</span>
            </label>
            <input
              type="text"
              list="lista-tiendas"
              value={tienda}
              onChange={(e) => {
                setTienda(e.target.value);
                setErrorMsg(null);
              }}
              placeholder="Ej: Automercados Plaza's, Gama, Bodega..."
              className={AMANO_INPUT_CLASS}
              autoFocus
            />
            <datalist id="lista-tiendas">
              {tiendasConocidas.map((t) => (
                <option key={t} value={t} />
              ))}
            </datalist>
          </div>

          {/* Precio y Selector de Moneda */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label className="text-xs font-bold text-[#102A43] dark:text-[#F5F7FA] flex items-center gap-1.5">
                <IconComparadorPrecios className="w-3.5 h-3.5 text-[#1456A0] dark:text-[#63A4FF]" />
                <span>Precio observado</span>
              </label>

              {/* Selector de moneda USD / Bs */}
              <div className="flex rounded-xl bg-[#F1F3F6] dark:bg-[#0D1726] p-0.5 border border-[#E2E7EE] dark:border-[#233854]">
                <button
                  type="button"
                  onClick={() => setMoneda('USD')}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold transition ${
                    moneda === 'USD'
                      ? 'bg-[#1456A0] dark:bg-[#3979C9] text-white shadow-2xs amano-icon-on-accent'
                      : 'text-[#334E68] dark:text-[#CBD5E1]'
                  }`}
                >
                  USD ($)
                </button>
                <button
                  type="button"
                  onClick={() => setMoneda('Bs')}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold transition ${
                    moneda === 'Bs'
                      ? 'bg-[#1456A0] dark:bg-[#3979C9] text-white shadow-2xs amano-icon-on-accent'
                      : 'text-[#334E68] dark:text-[#CBD5E1]'
                  }`}
                >
                  Bs.
                </button>
              </div>
            </div>

            <div className="relative flex items-center">
              <span className="absolute left-3.5 text-xs font-bold text-[#627D98] dark:text-[#8EA4BE]">
                {moneda === 'USD' ? '$' : 'Bs.'}
              </span>
              <input
                type="text"
                inputMode="decimal"
                value={precioInput}
                onChange={(e) => {
                  setPrecioInput(e.target.value);
                  setErrorMsg(null);
                }}
                placeholder={moneda === 'USD' ? '1.25' : '1120.00'}
                className={`${AMANO_INPUT_CLASS} pl-10 font-mono tabular-nums font-bold`}
              />
            </div>

            {/* Conversión en tiempo real */}
            {montoNumerico > 0 && (
              <div className="p-2.5 rounded-xl bg-[#F1F3F6] dark:bg-[#1B2F4A] border border-[#E2E7EE] dark:border-[#233854] text-[11px] text-[#102A43] dark:text-[#F5F7FA] flex items-center justify-between">
                <span>Equivalente aproximado:</span>
                <span className="font-bold font-mono tabular-nums text-[#1456A0] dark:text-[#63A4FF]">
                  {moneda === 'USD'
                    ? formatearMoneda(montoConvertido, 'Bs')
                    : formatearMoneda(montoConvertido, 'USD')}
                </span>
              </div>
            )}
          </div>

          {/* Ciudad / Ubicación */}
          <div className="space-y-1">
            <label className="text-xs font-bold text-[#102A43] dark:text-[#F5F7FA] flex items-center gap-1.5">
              <IconUbicacion className="w-3.5 h-3.5 text-[#D7263D] dark:text-[#E34A59] amano-icon-mono" />
              <span>Ciudad</span>
            </label>
            <input
              type="text"
              list="lista-ciudades"
              value={ciudad}
              onChange={(e) => {
                setCiudad(e.target.value);
                setErrorMsg(null);
              }}
              placeholder="Ej: Caracas, Valencia, Maracaibo..."
              className={AMANO_INPUT_CLASS}
            />
            <datalist id="lista-ciudades">
              {ciudadesConocidas.map((c) => (
                <option key={c} value={c} />
              ))}
            </datalist>
          </div>

          {errorMsg && (
            <div className="p-2.5 rounded-xl bg-[#D7263D]/10 dark:bg-[#E34A59]/18 border border-[#D7263D]/35 text-xs text-[#D7263D] dark:text-[#E34A59] flex items-center gap-2">
              <IconAlerta className="w-4 h-4 shrink-0 amano-icon-mono" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Acciones */}
          <div className="grid grid-cols-2 gap-2 pt-2">
            <button
              type="button"
              onClick={onCerrar}
              className={AMANO_BTN_SECONDARY}
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={guardando}
              className={AMANO_BTN_PRIMARY}
            >
              <IconCheck className="w-4 h-4" />
              <span>{guardando ? 'Guardando...' : 'Publicar precio'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
