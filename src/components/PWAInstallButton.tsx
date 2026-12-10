import React, { useState } from 'react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import {
  AManoLogo,
  IconAgregarCuadro,
  IconCerrar,
  IconCompartir,
  IconInstalar,
  IconSmartphone,
} from './brand/AManoIcons';

export const PWAInstallButton: React.FC<{ variant?: 'nav' | 'hero' | 'card' }> = ({ variant = 'nav' }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const baseStyle =
    variant === 'hero'
      ? 'inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#173F46] dark:bg-[#B7C77A] text-[#F5F1E5] dark:text-[#111B14] amano-icon-on-accent font-bold hover:opacity-92 transition active:scale-[0.98]'
      : variant === 'card'
      ? 'w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#173F46] dark:bg-[#B7C77A] text-[#F5F1E5] dark:text-[#111B14] amano-icon-on-accent text-sm font-bold hover:opacity-92 transition'
      : 'min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#E2DDD0] dark:border-[#2F4736] bg-white dark:bg-[#1A291E] text-xs font-bold text-[#263B2B] dark:text-[#F5F1E5] hover:border-[#718653] dark:hover:border-[#B7C77A] transition shrink-0';

  return (
    <>
      {isInstallable && (
        <button onClick={install} className={baseStyle} title="Instalar A mano en tu dispositivo">
          <IconInstalar className="w-4 h-4" />
          <span>Instalar</span>
        </button>
      )}

      {isIOS && !isInstallable && (
        <button
          onClick={() => setShowIOSGuide(true)}
          className={baseStyle}
          title="Instalar A mano en iPhone o iPad"
        >
          <IconSmartphone className="w-4 h-4" />
          <span>Instalar</span>
        </button>
      )}

      {showIOSGuide && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#111B14]/70 backdrop-blur-xs p-4 amano-backdrop-enter">
          <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-[#1A291E] p-6 shadow-2xl border border-[#E2DDD0] dark:border-[#2F4736] vx-sheet-enter">
            <div className="flex items-center justify-between pb-3 border-b border-[#E2DDD0] dark:border-[#2F4736]">
              <div className="flex items-center gap-2.5">
                <AManoLogo className="w-8 h-8" />
                <h3 className="text-base font-bold text-[#263B2B] dark:text-[#F5F1E5]">
                  Instalar A mano en iOS
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="min-h-[40px] min-w-[40px] rounded-xl text-[#3E5343] dark:text-[#D7D2C2] hover:bg-[#F5F1E5] dark:hover:bg-[#213326] flex items-center justify-center"
                aria-label="Cerrar guía"
              >
                <IconCerrar className="w-5 h-5" />
              </button>
            </div>

            <div className="mt-4 space-y-3 text-sm text-[#263B2B] dark:text-[#F5F1E5]">
              <div className="flex items-start gap-3 p-3 rounded-xl bg-[#F5F1E5] dark:bg-[#111B14] border border-[#E2DDD0] dark:border-[#2F4736]">
                <div className="p-2 rounded-lg bg-white dark:bg-[#213326] text-[#263B2B] dark:text-[#F5F1E5]">
                  <IconCompartir className="w-4 h-4" />
                </div>
                <div>
                  <p className="font-bold text-xs text-[#173F46] dark:text-[#B7C77A]">Paso 1</p>
                  <p className="text-xs text-[#3E5343] dark:text-[#D7D2C2]">
                    Toca el botón <strong className="text-[#263B2B] dark:text-[#F5F1E5]">Compartir</strong> en la barra inferior de Safari.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 p-3 rounded-xl bg-[#F5F1E5] dark:bg-[#111B14] border border-[#E2DDD0] dark:border-[#2F4736]">
                <div className="p-2 rounded-lg bg-white dark:bg-[#213326] text-[#263B2B] dark:text-[#F5F1E5]">
                  <IconAgregarCuadro className="w-4 h-4" />
                </div>
                <div>
                  <p className="font-bold text-xs text-[#173F46] dark:text-[#B7C77A]">Paso 2</p>
                  <p className="text-xs text-[#3E5343] dark:text-[#D7D2C2]">
                    Selecciona <strong className="text-[#263B2B] dark:text-[#F5F1E5]">Agregar a inicio</strong> para abrir A mano como app nativa.
                  </p>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="mt-5 w-full min-h-[44px] rounded-xl bg-[#173F46] dark:bg-[#B7C77A] py-2.5 text-xs font-bold text-[#F5F1E5] dark:text-[#111B14] hover:opacity-92 transition"
            >
              Entendido
            </button>
          </div>
        </div>
      )}
    </>
  );
};
