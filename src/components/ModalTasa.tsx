/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { TasaCambio, setRate, formatearMoneda } from '../services/rateService';
import { X, DollarSign, Check, RefreshCw, AlertCircle } from 'lucide-react';

interface ModalTasaProps {
  tasaActual: TasaCambio;
  onCerrar: () => void;
  onGuardada: (nuevaTasa: TasaCambio) => void;
}

export const ModalTasa: React.FC<ModalTasaProps> = ({
  tasaActual,
  onCerrar,
  onGuardada,
}) => {
  const [valorInput, setValorInput] = useState(tasaActual.tasaBsPorUsd.toString());
  const [cargandoApi, setCargandoApi] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleGuardar = (e: React.FormEvent) => {
    e.preventDefault();
    const numero = parseFloat(valorInput.replace(',', '.'));
    if (isNaN(numero) || numero <= 0) {
      setErrorMsg('Por favor ingresa un monto válido mayor a 0.');
      return;
    }

    const guardada = setRate(numero);
    onGuardada(guardada);
    onCerrar();
  };

  const consultarBcvEnVivo = async () => {
    setCargandoApi(true);
    setErrorMsg(null);
    try {
      const resp = await fetch('/api/servicios/bcv');
      if (resp.ok) {
        const data = await resp.json();
        if (data?.tasas?.USD?.tasa_bs && typeof data.tasas.USD.tasa_bs === 'number') {
          const tasaBcv = Number(data.tasas.USD.tasa_bs.toFixed(4));
          setValorInput(tasaBcv.toString());
          const guardada = setRate(tasaBcv);
          onGuardada(guardada);
          onCerrar();
          return;
        }
      }
      setErrorMsg('No fue posible conectar con el servicio en vivo. Puedes escribir la tasa manualmente.');
    } catch {
      setErrorMsg('No fue posible conectar con el servicio en vivo. Puedes escribir la tasa manualmente.');
    } finally {
      setCargandoApi(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="bg-white rounded-2xl max-w-sm w-full p-5 shadow-2xl border border-slate-200 space-y-4">
        {/* Cabecera */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-amber-50 text-amber-800">
              <DollarSign className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-base text-slate-900">Tasa de Cambio</h3>
              <p className="text-[11px] text-slate-500">Bolívares (Bs.) por cada Dólar (USD)</p>
            </div>
          </div>
          <button
            onClick={onCerrar}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Formulario */}
        <form onSubmit={handleGuardar} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700 block">
              Tasa referencial (Bs/USD)
            </label>
            <div className="relative flex items-center">
              <span className="absolute left-3 text-xs font-bold text-slate-400">Bs.</span>
              <input
                type="text"
                inputMode="decimal"
                value={valorInput}
                onChange={(e) => {
                  setValorInput(e.target.value);
                  setErrorMsg(null);
                }}
                placeholder="Ej: 901.62"
                className="w-full min-h-[46px] pl-10 pr-4 py-2 bg-slate-50 border border-slate-300 rounded-xl font-mono text-base font-bold text-slate-900 focus:bg-white focus:ring-2 focus:ring-[#00277A] focus:border-[#00277A] transition"
                autoFocus
              />
            </div>
            {errorMsg && (
              <p className="text-xs text-rose-600 flex items-center gap-1 mt-1">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span>{errorMsg}</span>
              </p>
            )}
          </div>

          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1">
            <div className="flex items-center justify-between text-slate-500 text-[11px]">
              <span>Fuente actual:</span>
              <span className="font-medium text-slate-700">{tasaActual.fuente}</span>
            </div>
            <div className="flex items-center justify-between text-slate-500 text-[11px]">
              <span>Última actualización:</span>
              <span className="font-mono text-slate-700">
                {new Date(tasaActual.ultimaActualizacion).toLocaleDateString('es-VE', {
                  day: '2-digit',
                  month: '2-digit',
                  year: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </span>
            </div>
          </div>

          {/* Botón sincronizar con BCV */}
          <button
            type="button"
            onClick={consultarBcvEnVivo}
            disabled={cargandoApi}
            className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-blue-50 text-[#00277A] hover:bg-blue-100 text-xs font-semibold flex items-center justify-center gap-2 transition active:scale-98"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${cargandoApi ? 'animate-spin' : ''}`} />
            <span>{cargandoApi ? 'Consultando BCV...' : 'Sincronizar con tasa BCV oficial'}</span>
          </button>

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
              className="min-h-[44px] px-4 py-2 rounded-xl bg-[#00277A] text-white text-xs font-semibold hover:bg-[#0050B8] transition shadow-xs flex items-center justify-center gap-1.5"
            >
              <Check className="w-4 h-4" />
              <span>Guardar tasa</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
