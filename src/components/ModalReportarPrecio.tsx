/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Producto, PrecioReportado, dataService } from '../services/dataService';
import { TasaCambio, convertirUsdABs, convertirBsAUsd, formatearMoneda } from '../services/rateService';
import { X, Store, DollarSign, MapPin, Tag, Check, AlertCircle } from 'lucide-react';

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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="bg-white rounded-2xl max-w-sm w-full p-5 shadow-2xl border border-slate-200 space-y-4 max-h-[92vh] overflow-y-auto">
        {/* Cabecera */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div className="min-w-0 pr-2">
            <h3 className="font-bold text-base text-slate-900 truncate">Reportar precio</h3>
            <p className="text-[11px] text-slate-500 truncate">{producto.nombre}</p>
          </div>
          <button
            onClick={onCerrar}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Formulario */}
        <form onSubmit={handleSubmit} className="space-y-3.5">
          {/* Tienda o Supermercado con autocompletado */}
          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
              <Store className="w-3.5 h-3.5 text-[#0050B8]" />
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
              className="w-full min-h-[44px] px-3.5 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs sm:text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-[#00277A] focus:border-[#00277A] transition"
              autoFocus
            />
            <datalist id="lista-tiendas">
              {tiendasConocidas.map((t) => (
                <option key={t} value={t} />
              ))}
            </datalist>
          </div>

          {/* Precio y Selector de Moneda */}
          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                <Tag className="w-3.5 h-3.5 text-[#0050B8]" />
                <span>Precio observado</span>
              </label>

              {/* Selector de moneda USD / Bs */}
              <div className="flex rounded-lg bg-slate-100 p-0.5 border border-slate-200">
                <button
                  type="button"
                  onClick={() => setMoneda('USD')}
                  className={`px-2.5 py-1 rounded-md text-xs font-bold transition ${
                    moneda === 'USD'
                      ? 'bg-[#00277A] text-white shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  USD ($)
                </button>
                <button
                  type="button"
                  onClick={() => setMoneda('Bs')}
                  className={`px-2.5 py-1 rounded-md text-xs font-bold transition ${
                    moneda === 'Bs'
                      ? 'bg-[#00277A] text-white shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Bs.
                </button>
              </div>
            </div>

            <div className="relative flex items-center">
              <span className="absolute left-3 text-xs font-bold text-slate-400">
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
                className="w-full min-h-[44px] pl-10 pr-4 py-2 bg-slate-50 border border-slate-300 rounded-xl font-mono text-base font-bold text-slate-900 focus:bg-white focus:ring-2 focus:ring-[#00277A] focus:border-[#00277A] transition"
              />
            </div>

            {/* Conversión en tiempo real */}
            {montoNumerico > 0 && (
              <div className="p-2 rounded-lg bg-blue-50/70 border border-blue-100 text-[11px] text-[#00277A] flex items-center justify-between">
                <span>Equivalente aproximado:</span>
                <span className="font-bold font-mono">
                  {moneda === 'USD'
                    ? formatearMoneda(montoConvertido, 'Bs')
                    : formatearMoneda(montoConvertido, 'USD')}
                </span>
              </div>
            )}
          </div>

          {/* Ciudad / Ubicación */}
          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-[#0050B8]" />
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
              className="w-full min-h-[44px] px-3.5 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs sm:text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-[#00277A] focus:border-[#00277A] transition"
            />
            <datalist id="lista-ciudades">
              {ciudadesConocidas.map((c) => (
                <option key={c} value={c} />
              ))}
            </datalist>
          </div>

          {errorMsg && (
            <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Acciones */}
          <div className="grid grid-cols-2 gap-2 pt-2">
            <button
              type="button"
              onClick={onCerrar}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={guardando}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-[#00277A] text-white text-xs font-semibold hover:bg-[#0050B8] transition shadow-xs flex items-center justify-center gap-1.5 disabled:opacity-50"
            >
              <Check className="w-4 h-4 text-[#F8D800]" />
              <span>{guardando ? 'Guardando...' : 'Publicar precio'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
