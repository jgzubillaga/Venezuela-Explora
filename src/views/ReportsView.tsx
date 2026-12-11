import React, { useEffect, useRef, useState } from 'react';
import { ESTADOS_VENEZUELA } from '../data/venezuelaData';
import { INDICADORES_NACIONALES } from '../data/indicadoresData';
import { generarPdfIndicadores, generarPdfEstado } from '../services/pdfService';
import { compartirContenido } from '../services/shareService';
import {
  AMANO_BTN_PRIMARY,
  AMANO_BTN_SECONDARY,
  AMANO_CARD_CLASS,
  PageHeader,
} from '../components/ui/DesignSystem';
import {
  IconCheckCirculo,
  IconCompartir,
  IconDescargar,
  IconEscudo,
  IconGraficos,
  IconMapa,
  IconUbicacion,
} from '../components/brand/AManoIcons';
import { mostrarToast } from '../components/ui/ToastProvider';

export const ReportsView: React.FC = () => {
  const [descargando, setDescargando] = useState<string | null>(null);
  const [copiadoId, setCopiadoId] = useState<string | null>(null);
  const downloadTimerRef = useRef<number | null>(null);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (downloadTimerRef.current !== null) window.clearTimeout(downloadTimerRef.current);
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    };
  }, []);

  const reportesDisponibles = [
    {
      id: 'rep-demografia',
      titulo: 'Compendio Demográfico Oficial · Censo INE 2011',
      descripcion:
        'Informe consolidado de población por entidad federal, densidad territorial y validación matemática de las 25 entidades de Venezuela.',
      icono: IconUbicacion,
      fuente: 'Instituto Nacional de Estadística (INE)',
      accion: () => {
        generarPdfIndicadores(
          INDICADORES_NACIONALES.filter((i) => i.categoria === 'Demografía')
        );
      },
      textoCompartir:
        'Compendio Demográfico de Venezuela Censo INE 2011: 27.227.930 habitantes en 25 entidades federales.',
    },
    {
      id: 'rep-indicadores',
      titulo: 'Informe Completo de Indicadores Nacionales',
      descripcion:
        'Compendio de variables demográficas, territoriales, hidrocarburos, educación y salud con respaldo institucional de INE, BCV y OPEP.',
      icono: IconGraficos,
      fuente: 'INE / BCV / MPPE / OPEP',
      accion: () => {
        generarPdfIndicadores(INDICADORES_NACIONALES);
      },
      textoCompartir:
        'Informe de Indicadores Nacionales de Venezuela: Demografía, Economía, Territorio y Educación.',
    },
    {
      id: 'rep-territorial-dc',
      titulo: 'Ficha Territorial: Distrito Capital y Caracas',
      descripcion:
        'Detalle administrativo del Distrito Capital, parroquias de Libertador, población y capitalidad nacional.',
      icono: IconMapa,
      fuente: 'IGVSB / Alcaldía de Caracas',
      accion: () => {
        const dc = ESTADOS_VENEZUELA.find((e) => e.id === 'distrito-capital');
        if (dc) generarPdfEstado(dc);
      },
      textoCompartir:
        'Ficha Territorial del Distrito Capital (Caracas): 1.943.901 habitantes censados.',
    },
    {
      id: 'rep-territorial-zulia',
      titulo: 'Ficha Territorial: Estado Zulia',
      descripcion:
        'Ficha técnica de la entidad más poblada de Venezuela (3.704.404 habitantes), sus municipios principales y Cuenca del Lago de Maracaibo.',
      icono: IconMapa,
      fuente: 'INE / IGVSB',
      accion: () => {
        const zu = ESTADOS_VENEZUELA.find((e) => e.id === 'zulia');
        if (zu) generarPdfEstado(zu);
      },
      textoCompartir: 'Ficha Territorial del Estado Zulia: 3.704.404 habitantes (Censo 2011).',
    },
  ];

  const handleDescargar = async (rep: (typeof reportesDisponibles)[0]) => {
    setDescargando(rep.id);
    try {
      rep.accion();
      mostrarToast('Informe PDF generado');
    } finally {
      if (downloadTimerRef.current !== null) window.clearTimeout(downloadTimerRef.current);
      downloadTimerRef.current = window.setTimeout(() => setDescargando(null), 1000);
    }
  };

  const handleCompartir = async (rep: (typeof reportesDisponibles)[0]) => {
    const res = await compartirContenido({
      title: `${rep.titulo} · A mano`,
      text: rep.textoCompartir,
    });
    if (res.compartido) {
      setCopiadoId(rep.id);
      mostrarToast('Resumen copiado para compartir');
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = window.setTimeout(() => setCopiadoId(null), 2500);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <PageHeader
        titulo="Informes y Documentos Oficiales"
        descripcion="Generación instantánea de fichas técnicas en formato PDF con membrete y fuentes acreditadas en A MANO."
        estadisticas={[
          { valor: reportesDisponibles.length, etiqueta: 'informes PDF disponibles', acento: true },
          { valor: 'Formato Carta', etiqueta: 'descarga directa offline' },
        ]}
      />

      {/* Tarjeta de Garantía de Formato */}
      <div className={`${AMANO_CARD_CLASS} p-4 flex items-center justify-between gap-4`}>
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-[#1456A0]/10 dark:bg-[#63A4FF]/15 text-[#1456A0] dark:text-[#63A4FF] shrink-0">
            <IconEscudo className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-black text-[#102A43] dark:text-[#F5F7FA]">
              Norma Gráfica Institucional
            </p>
            <p className="text-xs text-[#334E68] dark:text-[#CBD5E1] mt-0.5">
              Todos los informes incorporan fecha en formato DD/MM/AAAA, encabezados técnicos y
              fuentes oficiales acreditadas.
            </p>
          </div>
        </div>
      </div>

      {/* Lista de Informes */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {reportesDisponibles.map((rep) => {
          const Icon = rep.icono;
          const isDownloading = descargando === rep.id;
          const isCopied = copiadoId === rep.id;

          return (
            <div
              key={rep.id}
              className={`${AMANO_CARD_CLASS} p-5 hover:border-[#1456A0] dark:hover:border-[#63A4FF] transition flex flex-col justify-between space-y-4`}
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="p-2.5 rounded-xl bg-[#F1F3F6] dark:bg-[#1B2F4A] text-[#1456A0] dark:text-[#63A4FF]">
                    <Icon className="w-5 h-5" />
                  </div>
                  <span className="text-[11px] text-[#627D98] dark:text-[#8EA4BE] font-bold">
                    Formato Letter PDF
                  </span>
                </div>

                <h3 className="font-black text-base text-[#102A43] dark:text-[#F5F7FA] leading-snug">
                  {rep.titulo}
                </h3>

                <p className="text-xs text-[#334E68] dark:text-[#CBD5E1] leading-relaxed">
                  {rep.descripcion}
                </p>
              </div>

              <div className="pt-3 border-t border-[#E2E7EE] dark:border-[#233854] flex items-center justify-between gap-2">
                <span
                  className="text-[11px] text-[#627D98] dark:text-[#8EA4BE] truncate max-w-[180px]"
                  title={rep.fuente}
                >
                  {rep.fuente}
                </span>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleCompartir(rep)}
                    className={`${AMANO_BTN_SECONDARY} min-h-[40px] min-w-[40px] px-2.5 py-1.5`}
                    title="Compartir enlace o resumen"
                    aria-label="Compartir resumen del informe"
                  >
                    {isCopied ? (
                      <IconCheckCirculo className="w-4 h-4 text-[#1456A0] dark:text-[#63A4FF]" />
                    ) : (
                      <IconCompartir className="w-4 h-4" />
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDescargar(rep)}
                    disabled={isDownloading}
                    className={`${AMANO_BTN_PRIMARY} min-h-[40px] px-4 py-1.5 text-xs`}
                  >
                    <IconDescargar className="w-4 h-4 amano-icon-on-accent" />
                    <span>{isDownloading ? 'Generando...' : 'Descargar PDF'}</span>
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
