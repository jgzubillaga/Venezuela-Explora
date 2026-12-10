/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Pie de página limpio y ordenado de A MANO (Bosque, Marfil & Petróleo).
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
    <footer className="mt-2 sm:mt-4 bg-white dark:bg-[#111B14] border-t border-[#E2DDD0] dark:border-[#2F4736] text-xs text-[#5C6E5F] dark:text-[#A3B09A] pb-24 md:pb-6">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-4">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <AManoLogo className="w-8 h-8 shrink-0" />
            <div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-black text-[#263B2B] dark:text-[#F5F1E5]">
                  A MANO
                </span>
                <OfflineStatusPill compacto />
              </div>
              <p className="text-[11px] text-[#5C6E5F] dark:text-[#A3B09A]">
                Todo lo que necesito, en un solo lugar · © {new Date().getFullYear()}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4 text-xs">
            <button
              type="button"
              onClick={() => onCambiarVista('favoritos')}
              className="min-h-[36px] font-bold text-[#3E5343] dark:text-[#D7D2C2] hover:text-[#173F46] dark:hover:text-[#B7C77A] transition-colors"
            >
              Favoritos y Offline
            </button>
            <span aria-hidden="true" className="text-[#E2DDD0] dark:text-[#2F4736]">
              ·
            </span>
            <button
              type="button"
              onClick={() => onCambiarVista('emergencias')}
              className="min-h-[36px] font-bold text-[#3E5343] dark:text-[#D7D2C2] hover:text-[#173F46] dark:hover:text-[#B7C77A] transition-colors"
            >
              Emergencias 911
            </button>
            <span aria-hidden="true" className="text-[#E2DDD0] dark:text-[#2F4736]">
              ·
            </span>
            <button
              type="button"
              onClick={() => onCambiarVista('cuenta')}
              className="min-h-[36px] font-bold text-[#3E5343] dark:text-[#D7D2C2] hover:text-[#173F46] dark:hover:text-[#B7C77A] transition-colors"
            >
              Ajustes
            </button>
          </div>
        </div>

        {/* Firma discreta del creador */}
        <div className="pt-3.5 border-t border-[#E2DDD0]/80 dark:border-[#2F4736]/70 flex items-center justify-center sm:justify-start">
          <div className="inline-flex items-center gap-2.5 text-[#263B2B] dark:text-[#F5F1E5]">
            <JgzLogo className="w-6 h-6 text-[#263B2B] dark:text-[#F5F1E5]" />
            <span className="text-[11px] font-medium text-[#5C6E5F] dark:text-[#A3B09A]">
              Diseñado y desarrollado por{' '}
              <span className="font-bold text-[#263B2B] dark:text-[#F5F1E5]">
                Juan Gerardo Zubillaga
              </span>
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
};
