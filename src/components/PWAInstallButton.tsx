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
      ? 'inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#1456A0] dark:bg-[#3979C9] text-white amano-icon-on-accent font-bold hover:bg-[#104684] dark:hover:bg-[#4C8CE0] transition active:scale-[0.98]'
      : variant === 'card'
      ? 'w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#1456A0] dark:bg-[#3979C9] text-white amano-icon-on-accent text-sm font-bold hover:bg-[#104684] dark:hover:bg-[#4C8CE0] transition'
      : 'min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#E2E7EE] dark:border-[#233854] bg-white dark:bg-[#14243A] text-xs font-bold text-[#1456A0] dark:text-[#F5F7FA] hover:border-[#1456A0] dark:hover:border-[#3979C9] transition shrink-0';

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
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0D1726]/70 backdrop-blur-xs p-4 amano-backdrop-enter">
          <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-[#14243A] p-6 shadow-2xl border border-[#E2E7EE] dark:border-[#233854] vx-sheet-enter">
            <div className="flex items-center justify-between pb-3 border-b border-[#E2E7EE] dark:border-[#233854]">
              <div className="flex items-center gap-2.5">
                <AManoLogo className="w-8 h-8" />
                <h3 className="text-base font-bold text-[#102A43] dark:text-[#F5F7FA]">
                  Instalar A mano en iOS
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="min-h-[40px] min-w-[40px] rounded-xl text-[#334E68] dark:text-[#CBD5E1] hover:bg-[#F1F3F6] dark:hover:bg-[#1B2F4A] flex items-center justify-center"
                aria-label="Cerrar guía"
              >
                <IconCerrar className="w-5 h-5" />
              </button>
            </div>

            <div className="mt-4 space-y-3 text-sm text-[#102A43] dark:text-[#F5F7FA]">
              <div className="flex items-start gap-3 p-3 rounded-xl bg-[#F1F3F6] dark:bg-[#0D1726] border border-[#E2E7EE] dark:border-[#233854]">
                <div className="p-2 rounded-lg bg-white dark:bg-[#1B2F4A] text-[#1456A0] dark:text-[#3979C9]">
                  <IconCompartir className="w-4 h-4" />
                </div>
                <div>
                  <p className="font-bold text-xs text-[#1456A0] dark:text-[#63A4FF]">Paso 1</p>
                  <p className="text-xs text-[#334E68] dark:text-[#CBD5E1]">
                    Toca el botón <strong className="text-[#102A43] dark:text-[#F5F7FA]">Compartir</strong> en la barra inferior de Safari.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 p-3 rounded-xl bg-[#F1F3F6] dark:bg-[#0D1726] border border-[#E2E7EE] dark:border-[#233854]">
                <div className="p-2 rounded-lg bg-white dark:bg-[#1B2F4A] text-[#1456A0] dark:text-[#3979C9]">
                  <IconAgregarCuadro className="w-4 h-4" />
                </div>
                <div>
                  <p className="font-bold text-xs text-[#1456A0] dark:text-[#63A4FF]">Paso 2</p>
                  <p className="text-xs text-[#334E68] dark:text-[#CBD5E1]">
                    Selecciona <strong className="text-[#102A43] dark:text-[#F5F7FA]">Agregar a inicio</strong> para abrir A mano como app nativa.
                  </p>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="mt-5 w-full min-h-[44px] rounded-xl bg-[#1456A0] dark:bg-[#3979C9] py-2.5 text-xs font-bold text-white hover:bg-[#104684] dark:hover:bg-[#4C8CE0] transition"
            >
              Entendido
            </button>
          </div>
        </div>
      )}
    </>
  );
};
