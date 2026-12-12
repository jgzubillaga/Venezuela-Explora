/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Pie de página limpio y ordenado de A MANO (Blanco, Azul #1456A0 y Azul noche #102A43).
 */

import React from 'react';
import { VistaActiva } from '../config/toolRegistry';
import { AManoLogo } from './brand/AManoIcons';
import { JgzLogo } from './brand/JgzLogo';
import { OfflineStatusPill } from './ui/DesignSystem';

interface FooterProps {
  onCambiarVista: (vista: VistaActiva, paramsQuery?: string) => void;
}

export const Footer: React.FC<FooterProps> = ({ onCambiarVista }) => {
  return (
    <footer className="mt-2 sm:mt-4 bg-white dark:bg-[#0D1726] border-t border-[#E2E7EE] dark:border-[#233854] text-xs text-[#627D98] dark:text-[#8EA4BE] pb-20 md:pb-6">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-4 md:py-6 space-y-3 md:space-y-4">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-2.5 sm:gap-4">
          <div className="flex items-center gap-2.5 sm:gap-3">
            <AManoLogo className="w-7 h-7 sm:w-8 sm:h-8 shrink-0" />
            <div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-black text-[#102A43] dark:text-[#F5F7FA]">
                  A MANO
                </span>
                <OfflineStatusPill compacto />
              </div>
              <p className="text-[11px] text-[#627D98] dark:text-[#8EA4BE]">
                Todo lo que necesito, en un solo lugar · © {new Date().getFullYear()}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 sm:gap-4 text-xs">
            <button
              type="button"
              onClick={() => onCambiarVista('favoritos')}
              className="min-h-[36px] font-bold text-[#334E68] dark:text-[#CBD5E1] hover:text-[#1456A0] dark:hover:text-[#63A4FF] transition-colors whitespace-nowrap"
            >
              Favoritos y Offline
            </button>
            <span aria-hidden="true" className="text-[#E2E7EE] dark:text-[#233854]">
              ·
            </span>
            <button
              type="button"
              onClick={() => onCambiarVista('emergencias')}
              className="min-h-[36px] font-bold text-[#334E68] dark:text-[#CBD5E1] hover:text-[#D7263D] dark:hover:text-[#E34A59] transition-colors whitespace-nowrap"
            >
              Emergencias 911
            </button>
            <span aria-hidden="true" className="text-[#E2E7EE] dark:text-[#233854]">
              ·
            </span>
            <button
              type="button"
              onClick={() => onCambiarVista('cuenta')}
              className="min-h-[36px] font-bold text-[#334E68] dark:text-[#CBD5E1] hover:text-[#1456A0] dark:hover:text-[#63A4FF] transition-colors whitespace-nowrap"
            >
              Ajustes
            </button>
          </div>
        </div>

        {/* Firma discreta del creador */}
        <div className="pt-2.5 md:pt-3.5 border-t border-[#E2E7EE] dark:border-[#233854] flex items-center justify-center sm:justify-start">
          <div className="inline-flex items-center gap-2 sm:gap-2.5 text-[#102A43] dark:text-[#F5F7FA]">
            <JgzLogo className="w-5 h-5 sm:w-6 sm:h-6" />
            <span className="text-[11px] font-medium text-[#627D98] dark:text-[#8EA4BE]">
              Diseñado y desarrollado por{' '}
              <span className="font-bold text-[#102A43] dark:text-[#F5F7FA]">
                Juan Gerardo Zubillaga
              </span>
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
};
