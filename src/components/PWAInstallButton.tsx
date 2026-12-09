import React, { useState } from 'react';
import { Download, Smartphone, X, Share2, PlusSquare } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { AManoLogo } from './brand/AManoIcons';

export const PWAInstallButton: React.FC<{ variant?: 'nav' | 'hero' | 'card' }> = ({ variant = 'nav' }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const baseStyle =
    variant === 'hero'
      ? 'inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#2563EB] dark:bg-[#3B82F6] text-white font-bold hover:bg-[#1D4ED8] dark:hover:bg-[#2563EB] transition active:scale-[0.98]'
      : variant === 'card'
      ? 'w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#2563EB] dark:bg-[#3B82F6] text-white text-sm font-bold hover:bg-[#1D4ED8] dark:hover:bg-[#2563EB] transition'
      : 'min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#E2E8F0] dark:border-[#334155] bg-white dark:bg-[#1E293B] text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC] hover:border-[#93C5FD] dark:hover:border-[#60A5FA] hover:text-[#2563EB] dark:hover:text-[#60A5FA] transition shrink-0';

  return (
    <>
      {isInstallable && (
        <button onClick={install} className={baseStyle} title="Instalar A mano en tu dispositivo">
          <Download className={`w-4 h-4 ${variant === 'nav' ? 'text-[#2563EB] dark:text-[#60A5FA]' : ''}`} />
          <span>Instalar</span>
        </button>
      )}

      {isIOS && !isInstallable && (
        <button
          onClick={() => setShowIOSGuide(true)}
          className={baseStyle}
          title="Instalar A mano en iPhone o iPad"
        >
          <Smartphone className={`w-4 h-4 ${variant === 'nav' ? 'text-[#2563EB] dark:text-[#60A5FA]' : ''}`} />
          <span>Instalar</span>
        </button>
      )}

      {showIOSGuide && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1120]/65 backdrop-blur-xs p-4 amano-backdrop-enter">
          <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-[#1E293B] p-6 shadow-2xl border border-[#E2E8F0] dark:border-[#334155] vx-sheet-enter">
            <div className="flex items-center justify-between pb-3 border-b border-[#E2E8F0] dark:border-[#334155]">
              <div className="flex items-center gap-2.5">
                <AManoLogo className="w-8 h-8" />
                <h3 className="text-base font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                  Instalar A mano en iOS
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="min-h-[40px] min-w-[40px] rounded-xl text-[#475569] dark:text-[#CBD5E1] hover:bg-[#F1F5F9] dark:hover:bg-[#0F172A] flex items-center justify-center"
                aria-label="Cerrar guía"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="mt-4 space-y-3 text-sm text-[#0F172A] dark:text-[#F8FAFC]">
              <div className="flex items-start gap-3 p-3 rounded-xl bg-[#F8FAFC] dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#334155]">
                <div className="p-2 rounded-lg bg-[#EFF6FF] dark:bg-[#3B82F6]/20 text-[#2563EB] dark:text-[#60A5FA]">
                  <Share2 className="w-4 h-4" />
                </div>
                <div>
                  <p className="font-bold text-xs text-[#2563EB] dark:text-[#60A5FA]">Paso 1</p>
                  <p className="text-xs text-[#475569] dark:text-[#CBD5E1]">
                    Toca el botón <strong className="text-[#0F172A] dark:text-[#F8FAFC]">Compartir</strong> en la barra inferior de Safari.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 p-3 rounded-xl bg-[#F8FAFC] dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#334155]">
                <div className="p-2 rounded-lg bg-[#EFF6FF] dark:bg-[#3B82F6]/20 text-[#2563EB] dark:text-[#60A5FA]">
                  <PlusSquare className="w-4 h-4" />
                </div>
                <div>
                  <p className="font-bold text-xs text-[#2563EB] dark:text-[#60A5FA]">Paso 2</p>
                  <p className="text-xs text-[#475569] dark:text-[#CBD5E1]">
                    Selecciona <strong className="text-[#0F172A] dark:text-[#F8FAFC]">Agregar a inicio</strong> para abrir A mano como app nativa.
                  </p>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="mt-5 w-full min-h-[44px] rounded-xl bg-[#2563EB] dark:bg-[#3B82F6] py-2.5 text-xs font-bold text-white hover:bg-[#1D4ED8] dark:hover:bg-[#2563EB] transition"
            >
              Entendido
            </button>
          </div>
        </div>
      )}
    </>
  );
};
