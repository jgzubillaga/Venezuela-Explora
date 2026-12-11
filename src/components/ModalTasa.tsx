/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { TasaCambio, setRate } from '../services/rateService';
import {
  AMANO_BTN_PRIMARY,
  AMANO_BTN_SECONDARY,
  AMANO_INPUT_CLASS,
  AMANO_SUBCARD_CLASS,
} from './ui/DesignSystem';
import {
  IconAlerta,
  IconCerrar,
  IconCheck,
  IconDivisas,
  IconReiniciar,
} from './brand/AManoIcons';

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
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0D1726]/65 backdrop-blur-xs amano-backdrop-enter"
      role="dialog"
      aria-modal="true"
      aria-label="Tasa de Cambio"
      onClick={onCerrar}
    >
      <div
        className="bg-white dark:bg-[#14243A] rounded-2xl max-w-sm w-full p-5 shadow-2xl border border-[#E2E7EE] dark:border-[#233854] space-y-4 vx-sheet-enter"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Cabecera */}
        <div className="flex items-center justify-between pb-3 border-b border-[#E2E7EE] dark:border-[#233854]">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-[#F1F3F6] dark:bg-[#1B2F4A] text-[#1456A0] dark:text-[#63A4FF]">
              <IconDivisas className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-black text-base text-[#102A43] dark:text-[#F5F7FA]">
                Tasa de Cambio
              </h3>
              <p className="text-[11px] text-[#627D98] dark:text-[#8EA4BE]">
                Bolívares (Bs.) por cada Dólar (USD)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCerrar}
            aria-label="Cerrar"
            className="min-h-[38px] min-w-[38px] rounded-xl text-[#627D98] dark:text-[#8EA4BE] hover:text-[#102A43] dark:hover:text-[#F5F7FA] hover:bg-[#F1F3F6] dark:hover:bg-[#1B2F4A] flex items-center justify-center transition"
          >
            <IconCerrar className="w-5 h-5" />
          </button>
        </div>

        {/* Formulario */}
        <form onSubmit={handleGuardar} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-[#102A43] dark:text-[#F5F7FA] block">
              Tasa referencial (Bs/USD)
            </label>
            <div className="relative flex items-center">
              <span className="absolute left-3.5 text-xs font-bold text-[#627D98] dark:text-[#8EA4BE]">
                Bs.
              </span>
              <input
                type="text"
                inputMode="decimal"
                value={valorInput}
                onChange={(e) => {
                  setValorInput(e.target.value);
                  setErrorMsg(null);
                }}
                placeholder="Ej: 901.62"
                className={`${AMANO_INPUT_CLASS} pl-10 font-mono tabular-nums font-bold`}
                autoFocus
              />
            </div>
            {errorMsg && (
              <p className="text-xs text-[#D7263D] dark:text-[#E34A59] flex items-center gap-1 mt-1">
                <IconAlerta className="w-3.5 h-3.5 shrink-0 amano-icon-mono" />
                <span>{errorMsg}</span>
              </p>
            )}
          </div>

          <div className={`${AMANO_SUBCARD_CLASS} p-3 text-xs space-y-1`}>
            <div className="flex items-center justify-between text-[#627D98] dark:text-[#8EA4BE] text-[11px]">
              <span>Fuente actual:</span>
              <span className="font-bold text-[#102A43] dark:text-[#F5F7FA]">{tasaActual.fuente}</span>
            </div>
            <div className="flex items-center justify-between text-[#627D98] dark:text-[#8EA4BE] text-[11px]">
              <span>Última actualización:</span>
              <span className="font-mono tabular-nums text-[#102A43] dark:text-[#F5F7FA]">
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
            className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-[#F1F3F6] dark:bg-[#1B2F4A] border border-[#E2E7EE] dark:border-[#233854] text-[#1456A0] dark:text-[#63A4FF] hover:border-[#1456A0] text-xs font-bold flex items-center justify-center gap-2 transition active:scale-98 disabled:opacity-60"
          >
            <IconReiniciar className={`w-3.5 h-3.5 ${cargandoApi ? 'animate-spin' : ''}`} />
            <span>{cargandoApi ? 'Consultando BCV...' : 'Sincronizar con tasa BCV oficial'}</span>
          </button>

          {/* Acciones */}
          <div className="grid grid-cols-2 gap-2 pt-1">
            <button
              type="button"
              onClick={onCerrar}
              className={AMANO_BTN_SECONDARY}
            >
              Cancelar
            </button>
            <button
              type="submit"
              className={AMANO_BTN_PRIMARY}
            >
              <IconCheck className="w-4 h-4" />
              <span>Guardar tasa</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
