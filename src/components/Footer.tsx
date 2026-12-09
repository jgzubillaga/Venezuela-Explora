/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Pie de página limpio y ordenado de A MANO (Grafito & Cobalto) sin duplicar la navegación principal.
 */

import React from 'react';
import { VistaActiva } from '../config/toolRegistry';
import { AManoLogo } from './brand/AManoIcons';
import { OfflineStatusPill } from './ui/DesignSystem';

interface FooterProps {
  onCambiarVista: (vista: VistaActiva, paramsQuery?: string) => void;
}

export const Footer: React.FC<FooterProps> = ({ onCambiarVista }) => {
  return (
    <footer className="mt-2 sm:mt-4 bg-white dark:bg-[#0F172A] border-t border-[#E2E8F0] dark:border-[#334155] text-xs text-[#64748B] dark:text-[#94A3B8] pb-28 md:pb-7">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <AManoLogo className="w-8 h-8 shrink-0" />
          <div>
            <div className="flex items-center gap-2">
              <span className="text-sm font-black text-[#0F172A] dark:text-[#F8FAFC]">
                A MANO
              </span>
              <OfflineStatusPill compacto />
            </div>
            <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
              Todo lo que necesito, en un solo lugar · © {new Date().getFullYear()}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-5 text-xs">
          <button
            type="button"
            onClick={() => onCambiarVista('favoritos')}
            className="min-h-[36px] font-bold text-[#475569] dark:text-[#CBD5E1] hover:text-[#2563EB] dark:hover:text-[#60A5FA] transition-colors"
          >
            Favoritos y Offline
          </button>
          <span aria-hidden="true" className="text-[#CBD5E1] dark:text-[#334155]">
            ·
          </span>
          <button
            type="button"
            onClick={() => onCambiarVista('emergencias')}
            className="min-h-[36px] font-bold text-[#475569] dark:text-[#CBD5E1] hover:text-[#2563EB] dark:hover:text-[#60A5FA] transition-colors"
          >
            Emergencias 911
          </button>
        </div>
      </div>
    </footer>
  );
};
