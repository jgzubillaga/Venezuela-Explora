/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from 'react';
import { Producto, PrecioReportado, dataService } from '../services/dataService';
import { TasaCambio, convertirUsdABs, convertirBsAUsd, formatearMoneda } from '../services/rateService';
import { esCodigoVenezolano } from '../services/productService';
import { ModalReportarPrecio } from './ModalReportarPrecio';
import {
  AMANO_BTN_PRIMARY,
  AMANO_CARD_CLASS,
  AMANO_SUBCARD_CLASS,
  BackLinkButton,
} from './ui/DesignSystem';
import {
  IconAlerta,
  IconAlimentos,
  IconCalendarioOrg,
  IconCheck,
  IconCompeticiones,
  IconCopiar,
  IconMas,
  IconMercados,
  IconUbicacion,
} from './brand/AManoIcons';

interface FichaProductoProps {
  producto: Producto;
  tasa: TasaCambio;
  onVolver: () => void;
}

export const FichaProducto: React.FC<FichaProductoProps> = ({
  producto,
  tasa,
  onVolver,
}) => {
  const [precios, setPrecios] = useState<PrecioReportado[]>([]);
  const [cargandoPrecios, setCargandoPrecios] = useState(true);
  const [modalReportarAbierto, setModalReportarAbierto] = useState(false);
  const [copiado, setCopiado] = useState(false);

  const esVzla = esCodigoVenezolano(producto.codigo);

  const cargarPrecios = async () => {
    setCargandoPrecios(true);
    try {
      const lista = await dataService.obtenerPrecios(producto.codigo);
      lista.sort((a, b) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime());
      setPrecios(lista);
    } finally {
      setCargandoPrecios(false);
    }
  };

  useEffect(() => {
    cargarPrecios();
  }, [producto.codigo]);

  // Cálculo del precio más bajo reportado en los últimos 30 días
  const { precioMasBajoReciente, preciosNormalizados } = useMemo(() => {
    const ahora = Date.now();

    const normalizados = precios.map((p) => {
      const fechaMs = new Date(p.fecha).getTime();
      const diasTranscurridos = Math.floor((ahora - fechaMs) / (24 * 60 * 60 * 1000));
      const esDesactualizado = diasTranscurridos > 30;

      let precioUsd = 0;
      let precioBs = 0;

      if (p.moneda === 'USD') {
        precioUsd = p.precio;
        precioBs = convertirUsdABs(p.precio, tasa.tasaBsPorUsd);
      } else {
        precioBs = p.precio;
        precioUsd = convertirBsAUsd(p.precio, tasa.tasaBsPorUsd);
      }

      return {
        ...p,
        precioUsd,
        precioBs,
        diasTranscurridos,
        esDesactualizado,
      };
    });

    const recientes = normalizados.filter((p) => !p.esDesactualizado);
    let masBajo: (typeof normalizados)[0] | null = null;

    if (recientes.length > 0) {
      masBajo = [...recientes].sort((a, b) => a.precioUsd - b.precioUsd)[0];
    } else if (normalizados.length > 0) {
      masBajo = [...normalizados].sort((a, b) => a.precioUsd - b.precioUsd)[0];
    }

    return {
      precioMasBajoReciente: masBajo,
      preciosNormalizados: normalizados,
    };
  }, [precios, tasa.tasaBsPorUsd]);

  const copiarCodigo = () => {
    navigator.clipboard.writeText(producto.codigo);
    setCopiado(true);
    setTimeout(() => setCopiado(false), 2000);
  };

  const formatearFechaRelativa = (fechaIso: string, dias: number) => {
    if (dias === 0) return 'Hoy';
    if (dias === 1) return 'Ayer';
    if (dias < 30) return `Hace ${dias} días`;
    const f = new Date(fechaIso);
    return f.toLocaleDateString('es-VE', { day: '2-digit', month: 'short' });
  };

  return (
    <div className="space-y-4 pb-8 max-w-md mx-auto">
      {/* Botón Volver y Barra Superior */}
      <div className="flex items-center justify-between gap-2">
        <BackLinkButton onClick={onVolver} etiqueta="Volver" />

        {esVzla && (
          <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-lg bg-[#9A6324]/14 dark:bg-[#9A6324]/28 text-[#7C4D16] dark:text-[#E5B875] border border-[#9A6324]/25">
            <span>🇻🇪</span>
            <span>Hecho en Venezuela</span>
          </span>
        )}
      </div>

      {/* Tarjeta de Ficha Técnica del Producto */}
      <div className={`${AMANO_CARD_CLASS} p-4 space-y-3`}>
        <div className="flex items-start gap-3.5">
          {/* Imagen o Ícono Fallback */}
          <div className={`${AMANO_SUBCARD_CLASS} w-20 h-20 sm:w-24 sm:h-24 flex items-center justify-center overflow-hidden shrink-0`}>
            {producto.imagenUrl ? (
              <img
                src={producto.imagenUrl}
                alt={producto.nombre}
                className="w-full h-full object-contain p-1"
                onError={(e) => {
                  (e.target as HTMLElement).style.display = 'none';
                }}
              />
            ) : (
              <IconAlimentos className="w-10 h-10 text-[#718653] dark:text-[#B7C77A]" />
            )}
          </div>

          {/* Información */}
          <div className="min-w-0 flex-1 space-y-1">
            {producto.marca && (
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#173F46] dark:text-[#B7C77A] block truncate">
                {producto.marca}
              </span>
            )}
            <h2 className="font-black text-base text-[#263B2B] dark:text-[#F5F1E5] leading-snug">
              {producto.nombre}
            </h2>
            {producto.cantidad && (
              <p className="text-xs text-[#3E5343] dark:text-[#D7D2C2] font-medium">
                Contenido: {producto.cantidad}
              </p>
            )}

            {/* Código de Barras con botón copiar */}
            <div className="pt-1 flex items-center gap-2">
              <button
                type="button"
                onClick={copiarCodigo}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#F5F1E5] dark:bg-[#111B14] border border-[#E2DDD0] dark:border-[#2F4736] hover:border-[#718653] text-[#3E5343] dark:text-[#D7D2C2] text-[11px] font-mono tabular-nums transition"
                title="Copiar código de barras"
              >
                {copiado ? (
                  <IconCheck className="w-3 h-3 text-[#556B3A] dark:text-[#B7C77A]" />
                ) : (
                  <IconCopiar className="w-3 h-3" />
                )}
                <span>{producto.codigo}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Atribución de Open Food Facts si aplica */}
        {producto.fuente === 'openfoodfacts' && (
          <div className="pt-2 border-t border-[#E2DDD0] dark:border-[#2F4736] flex items-center justify-between text-[11px] text-[#5C6E5F] dark:text-[#A3B09A]">
            <span>Datos de Open Food Facts (ODbL)</span>
            <span className="text-[10px] bg-[#F5F1E5] dark:bg-[#111B14] px-2 py-0.5 rounded-md font-bold">
              Licencia Abierta
            </span>
          </div>
        )}
      </div>

      {/* Tarjeta Destacada: "Más barato reportado" */}
      {precioMasBajoReciente && (
        <div className="bg-[#263B2B] dark:bg-[#1A291E] text-[#F5F1E5] rounded-2xl p-4 shadow-sm space-y-2 border border-[#718653]/40 amano-icon-on-accent">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-xs font-black text-[#B7C77A] uppercase tracking-wider">
              <IconCompeticiones className="w-4 h-4" />
              <span>Más barato reportado</span>
            </div>
            {precioMasBajoReciente.esDesactualizado && (
              <span className="text-[10px] bg-[#9A6324]/30 text-[#E5B875] px-2 py-0.5 rounded-lg border border-[#9A6324]/40 font-bold">
                Histórico
              </span>
            )}
          </div>

          <div className="flex items-baseline justify-between gap-2">
            <div>
              <p className="font-mono tabular-nums text-2xl font-black tracking-tight text-[#B7C77A]">
                {formatearMoneda(precioMasBajoReciente.precioUsd, 'USD')}
              </p>
              <p className="font-mono tabular-nums text-xs text-[#D7D2C2] font-bold">
                ≈ {formatearMoneda(precioMasBajoReciente.precioBs, 'Bs')}
              </p>
            </div>

            <div className="text-right text-xs">
              <p className="font-black text-[#F5F1E5] truncate max-w-[150px]">
                {precioMasBajoReciente.tienda}
              </p>
              <p className="text-[11px] text-[#D7D2C2] flex items-center justify-end gap-1">
                <IconUbicacion className="w-3 h-3" />
                <span>{precioMasBajoReciente.ciudad}</span>
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Sección de Lista de Precios Comunitarios */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between px-1">
          <h3 className="font-black text-xs uppercase tracking-wider text-[#5C6E5F] dark:text-[#A3B09A]">
            Precios en comercios ({preciosNormalizados.length})
          </h3>
          <span className="text-[11px] text-[#5C6E5F] dark:text-[#A3B09A] tabular-nums">
            Tasa activa: {formatearMoneda(tasa.tasaBsPorUsd, 'Bs')}
          </span>
        </div>

        {cargandoPrecios ? (
          <div className={`${AMANO_CARD_CLASS} p-8 text-center text-xs text-[#5C6E5F] dark:text-[#A3B09A]`}>
            Cargando precios de la comunidad...
          </div>
        ) : preciosNormalizados.length === 0 ? (
          <div className={`${AMANO_CARD_CLASS} p-6 border-dashed text-center space-y-2`}>
            <IconMercados className="w-8 h-8 text-[#718653] dark:text-[#B7C77A] mx-auto" />
            <p className="text-xs font-black text-[#263B2B] dark:text-[#F5F1E5]">
              Aún no hay precios reportados
            </p>
            <p className="text-[11px] text-[#3E5343] dark:text-[#D7D2C2]">
              ¿Sabes cuánto cuesta este producto? ¡Sé el primero en publicarlo!
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {preciosNormalizados.map((item) => {
              const esElMasBarato =
                precioMasBajoReciente && item.id === precioMasBajoReciente.id;

              return (
                <div
                  key={item.id}
                  className={`${AMANO_CARD_CLASS} p-3.5 transition flex items-center justify-between gap-3 ${
                    esElMasBarato
                      ? 'border-[#718653] dark:border-[#B7C77A] ring-1 ring-[#718653]/30'
                      : ''
                  }`}
                >
                  {/* Tienda y Ciudad */}
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="font-black text-xs text-[#263B2B] dark:text-[#F5F1E5] truncate">
                        {item.tienda}
                      </span>
                      {esElMasBarato && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-[#718653]/16 dark:bg-[#B7C77A]/20 text-[#46592E] dark:text-[#B7C77A]">
                          Mejor precio
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2 text-[11px] text-[#5C6E5F] dark:text-[#A3B09A]">
                      <span className="flex items-center gap-0.5">
                        <IconUbicacion className="w-3 h-3" />
                        <span>{item.ciudad}</span>
                      </span>
                      <span>·</span>
                      <span className="flex items-center gap-0.5">
                        <IconCalendarioOrg className="w-3 h-3" />
                        <span>{formatearFechaRelativa(item.fecha, item.diasTranscurridos)}</span>
                      </span>
                    </div>

                    {item.esDesactualizado && (
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[#7C4D16] dark:text-[#E5B875] bg-[#9A6324]/12 dark:bg-[#9A6324]/25 border border-[#9A6324]/30 px-2 py-0.5 rounded-md mt-0.5">
                        <IconAlerta className="w-3 h-3 amano-icon-mono" />
                        <span>Posiblemente desactualizado ({item.diasTranscurridos} días)</span>
                      </span>
                    )}
                  </div>

                  {/* Precios duales en USD y Bs */}
                  <div className="text-right shrink-0 space-y-0.5">
                    <p className="font-mono tabular-nums font-black text-sm text-[#173F46] dark:text-[#B7C77A]">
                      {formatearMoneda(item.precioUsd, 'USD')}
                    </p>
                    <p className="font-mono tabular-nums font-bold text-xs text-[#3E5343] dark:text-[#D7D2C2]">
                      {formatearMoneda(item.precioBs, 'Bs')}
                    </p>
                    <span className="text-[10px] text-[#5C6E5F] dark:text-[#A3B09A] block">
                      Reportado en {item.moneda}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Botón principal: "Reportar precio" */}
      <div className="pt-2">
        <button
          type="button"
          onClick={() => setModalReportarAbierto(true)}
          className={`${AMANO_BTN_PRIMARY} w-full min-h-[48px]`}
        >
          <IconMas className="w-5 h-5" />
          <span>Reportar precio en mi tienda</span>
        </button>
      </div>

      {/* Modal Reportar Precio */}
      {modalReportarAbierto && (
        <ModalReportarPrecio
          producto={producto}
          tasa={tasa}
          onCerrar={() => setModalReportarAbierto(false)}
          onPrecioReportado={() => {
            cargarPrecios();
          }}
        />
      )}
    </div>
  );
};
