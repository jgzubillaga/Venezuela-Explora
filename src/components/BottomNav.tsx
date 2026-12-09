/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { ScanBarcode, ShoppingBag, FileCheck } from 'lucide-react';

export type PestañaActiva = 'escanear' | 'productos' | 'rif';

interface BottomNavProps {
  pestañaActiva: PestañaActiva;
  onCambiarPestaña: (pestaña: PestañaActiva) => void;
}

export const BottomNav: React.FC<BottomNavProps> = ({
  pestañaActiva,
  onCambiarPestaña,
}) => {
  const pestañas: Array<{
    id: PestañaActiva;
    etiqueta: string;
    icono: React.ElementType;
  }> = [
    { id: 'escanear', etiqueta: 'Escanear', icono: ScanBarcode },
    { id: 'productos', etiqueta: 'Productos', icono: ShoppingBag },
    { id: 'rif', etiqueta: 'RIF', icono: FileCheck },
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 shadow-lg px-3 py-1 flex items-center justify-around pb-safe">
      <div className="max-w-md mx-auto w-full flex items-center justify-around">
        {pestañas.map((item) => {
          const isActive = pestañaActiva === item.id;
          const Icon = item.icono;

          return (
            <button
              key={item.id}
              onClick={() => onCambiarPestaña(item.id)}
              className={`min-h-[50px] min-w-[70px] flex-1 flex flex-col items-center justify-center py-1 px-2 text-xs font-semibold transition active:scale-95 ${
                isActive
                  ? 'text-[#00277A]'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              <div
                className={`p-1 rounded-xl transition ${
                  isActive ? 'bg-[#00277A]/10 text-[#00277A]' : 'text-slate-400'
                }`}
              >
                <Icon className="w-5 h-5" />
              </div>
              <span className={`text-[11px] mt-0.5 ${isActive ? 'font-bold' : 'font-medium'}`}>
                {item.etiqueta}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
