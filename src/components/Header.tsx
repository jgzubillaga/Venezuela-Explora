/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { TasaCambio, formatearMoneda } from '../services/rateService';
import { ScanBarcode, Edit3, DollarSign, Sparkles } from 'lucide-react';

interface HeaderProps {
  tasa: TasaCambio;
  onEditarTasa: () => void;
}

export const Header: React.FC<HeaderProps> = ({ tasa, onEditarTasa }) => {
  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200 shadow-2xs">
      {/* Tricolor Nacional Sutil */}
      <div className="h-1 w-full grid grid-cols-3">
        <div className="bg-[#F8D800]"></div>
        <div className="bg-[#00277A]"></div>
        <div className="bg-[#C80010]"></div>
      </div>

      <div className="max-w-md mx-auto px-4 py-2.5 flex items-center justify-between gap-3">
        {/* Identidad de la App */}
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-linear-to-br from-[#00277A] to-[#0050B8] flex items-center justify-center text-white shadow-xs shrink-0">
            <ScanBarcode className="w-6 h-6 text-[#F8D800]" />
          </div>
          <div className="min-w-0">
            <h1 className="font-bold text-base sm:text-lg text-slate-900 leading-tight truncate">
              ¿A cómo está?
            </h1>
            <p className="text-[11px] text-slate-500 font-medium truncate flex items-center gap-1">
              <span>Escáner de precios</span>
              <span className="inline-block w-1 h-1 rounded-full bg-slate-300"></span>
              <span className="text-emerald-700 font-semibold">Comunitario</span>
            </p>
          </div>
        </div>

        {/* Píldora de Tasa de Cambio (Editable) */}
        <button
          onClick={onEditarTasa}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 hover:border-[#00277A] text-left transition active:scale-95 group shadow-2xs shrink-0"
          title="Editar tasa de cambio referencial (Bs/USD)"
        >
          <div className="p-1 rounded-md bg-amber-50 text-amber-800 shrink-0">
            <DollarSign className="w-3.5 h-3.5" />
          </div>
          <div className="flex flex-col text-right">
            <span className="text-[9px] font-bold uppercase tracking-wider text-slate-400 group-hover:text-[#00277A]">
              Tasa BCV
            </span>
            <span className="text-xs font-bold font-mono text-slate-900 leading-tight">
              {formatearMoneda(tasa.tasaBsPorUsd, 'Bs').replace('Bs. ', '')}
            </span>
          </div>
          <Edit3 className="w-3 h-3 text-slate-400 group-hover:text-[#00277A] ml-0.5" />
        </button>
      </div>
    </header>
  );
};
