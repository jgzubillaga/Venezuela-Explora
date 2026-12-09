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
  ArrowLeft,
  Plus,
  Store,
  MapPin,
  Calendar,
  AlertTriangle,
  Award,
  Share2,
  Copy,
  Check,
  Package,
  Sparkles,
  ExternalLink,
} from 'lucide-react';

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
      // Ordenar por fecha más reciente primero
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
    const limite30Dias = 30 * 24 * 60 * 60 * 1000;

    const normalizados = precios.map((p) => {
      const fechaMs = new Date(p.fecha).getTime();
      const diasTranscurridos = Math.floor((ahora - fechaMs) / (24 * 60 * 60 * 1000));
      const esDesactualizado = diasTranscurridos > 30;

      // Calcular montos duales según la tasa activa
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

    // Identificar el más bajo reciente (menor a 30 días)
    const recientes = normalizados.filter((p) => !p.esDesactualizado);
    let masBajo: (typeof normalizados)[0] | null = null;

    if (recientes.length > 0) {
      masBajo = [...recientes].sort((a, b) => a.precioUsd - b.precioUsd)[0];
    } else if (normalizados.length > 0) {
      // Si todos son viejos, mostrar el más bajo histórico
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
    <div className="space-y-4 pb-24 max-w-md mx-auto">
      {/* Botón Volver y Barra Superior */}
      <div className="flex items-center justify-between">
        <button
          onClick={onVolver}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition active:scale-95 shadow-2xs"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Volver</span>
        </button>

        <div className="flex items-center gap-2">
          {esVzla && (
            <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-50 text-amber-900 border border-amber-200">
              <span>🇻🇪</span>
              <span>Hecho en Venezuela</span>
            </span>
          )}
        </div>
      </div>

      {/* Tarjeta de Ficha Técnica del Producto */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-3">
        <div className="flex items-start gap-3.5">
          {/* Imagen o Ícono Fallback */}
          <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-center overflow-hidden shrink-0">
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
              <Package className="w-10 h-10 text-slate-300" />
            )}
          </div>

          {/* Información */}
          <div className="min-w-0 flex-1 space-y-1">
            {producto.marca && (
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#0050B8] block truncate">
                {producto.marca}
              </span>
            )}
            <h2 className="font-bold text-base text-slate-900 leading-snug">
              {producto.nombre}
            </h2>
            {producto.cantidad && (
              <p className="text-xs text-slate-500 font-medium">
                Contenido: {producto.cantidad}
              </p>
            )}

            {/* Código de Barras con botón copiar */}
            <div className="pt-1 flex items-center gap-2">
              <button
                onClick={copiarCodigo}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-600 text-[11px] font-mono transition"
                title="Copiar código de barras"
              >
                {copiado ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                <span>{producto.codigo}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Atribución de Open Food Facts si aplica */}
        {producto.fuente === 'openfoodfacts' && (
          <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[10px] text-slate-400">
            <span>Datos de Open Food Facts (ODbL)</span>
            <span className="text-[9px] bg-slate-100 px-1.5 py-0.5 rounded text-slate-600 font-medium">
              Licencia Abierta
            </span>
          </div>
        )}
      </div>

      {/* Tarjeta Destacada: "Más barato reportado" */}
      {precioMasBajoReciente && (
        <div className="bg-linear-to-r from-emerald-900 to-teal-800 text-white rounded-2xl p-4 shadow-sm space-y-2 border border-emerald-700/50">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-300 uppercase tracking-wider">
              <Award className="w-4 h-4 text-[#F8D800]" />
              <span>Más barato reportado</span>
            </div>
            {precioMasBajoReciente.esDesactualizado && (
              <span className="text-[9px] bg-amber-500/30 text-amber-200 px-2 py-0.5 rounded-full border border-amber-400/30">
                Histórico
              </span>
            )}
          </div>

          <div className="flex items-baseline justify-between gap-2">
            <div>
              <p className="font-mono text-2xl font-bold tracking-tight text-[#F8D800]">
                {formatearMoneda(precioMasBajoReciente.precioUsd, 'USD')}
              </p>
              <p className="font-mono text-xs text-emerald-100 font-semibold">
                ≈ {formatearMoneda(precioMasBajoReciente.precioBs, 'Bs')}
              </p>
            </div>

            <div className="text-right text-xs">
              <p className="font-bold text-white truncate max-w-[150px]">
                {precioMasBajoReciente.tienda}
              </p>
              <p className="text-[11px] text-emerald-200 flex items-center justify-end gap-1">
                <MapPin className="w-3 h-3" />
                <span>{precioMasBajoReciente.ciudad}</span>
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Sección de Lista de Precios Comunitarios */}
      <div className="space-y-2">
        <div className="flex items-center justify-between px-1">
          <h3 className="font-bold text-xs uppercase tracking-wider text-slate-600">
            Precios en comercios ({preciosNormalizados.length})
          </h3>
          <span className="text-[10px] text-slate-400">
            Tasa activa: {formatearMoneda(tasa.tasaBsPorUsd, 'Bs')}
          </span>
        </div>

        {cargandoPrecios ? (
          <div className="bg-white rounded-2xl p-8 border border-slate-200 text-center text-xs text-slate-500">
            Cargando precios de la comunidad...
          </div>
        ) : preciosNormalizados.length === 0 ? (
          <div className="bg-white rounded-2xl p-6 border border-dashed border-slate-300 text-center space-y-2">
            <Store className="w-8 h-8 text-slate-300 mx-auto" />
            <p className="text-xs font-semibold text-slate-700">Aún no hay precios reportados</p>
            <p className="text-[11px] text-slate-500">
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
                  className={`bg-white rounded-2xl border p-3.5 shadow-2xs transition flex items-center justify-between gap-3 ${
                    esElMasBarato
                      ? 'border-emerald-300 bg-emerald-50/20 ring-1 ring-emerald-200'
                      : 'border-slate-200'
                  }`}
                >
                  {/* Tienda y Ciudad */}
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="font-bold text-xs text-slate-900 truncate">
                        {item.tienda}
                      </span>
                      {esElMasBarato && (
                        <span className="text-[9px] font-bold px-1.5 py-0.2 rounded-md bg-emerald-100 text-emerald-800">
                          Mejor precio
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2 text-[11px] text-slate-500">
                      <span className="flex items-center gap-0.5">
                        <MapPin className="w-3 h-3 text-slate-400" />
                        <span>{item.ciudad}</span>
                      </span>
                      <span>·</span>
                      <span className="flex items-center gap-0.5">
                        <Calendar className="w-3 h-3 text-slate-400" />
                        <span>{formatearFechaRelativa(item.fecha, item.diasTranscurridos)}</span>
                      </span>
                    </div>

                    {/* Alerta de Desactualizado si > 30 días */}
                    {item.esDesactualizado && (
                      <span className="inline-flex items-center gap-1 text-[10px] font-medium text-amber-700 bg-amber-50 border border-amber-200 px-1.5 py-0.5 rounded-md mt-0.5">
                        <AlertTriangle className="w-3 h-3" />
                        <span>Posiblemente desactualizado ({item.diasTranscurridos} días)</span>
                      </span>
                    )}
                  </div>

                  {/* Precios duales en USD y Bs */}
                  <div className="text-right shrink-0 space-y-0.5">
                    <p className="font-mono font-bold text-sm text-[#00277A]">
                      {formatearMoneda(item.precioUsd, 'USD')}
                    </p>
                    <p className="font-mono font-medium text-xs text-slate-600">
                      {formatearMoneda(item.precioBs, 'Bs')}
                    </p>
                    <span className="text-[9px] text-slate-400 block font-sans">
                      Reportado en {item.moneda}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Botón flotante / inferior: "Reportar precio" */}
      <div className="pt-2">
        <button
          onClick={() => setModalReportarAbierto(true)}
          className="w-full min-h-[50px] px-4 py-3 rounded-2xl bg-[#00277A] text-white text-sm font-bold hover:bg-[#0050B8] transition shadow-md active:scale-98 flex items-center justify-center gap-2"
        >
          <Plus className="w-5 h-5 text-[#F8D800]" />
          <span>Reportar precio en mi tienda</span>
        </button>
      </div>

      {/* Modal Reportar Precio */}
      {modalReportarAbierto && (
        <ModalReportarPrecio
          producto={producto}
          tasa={tasa}
          onCerrar={() => setModalReportarAbierto(false)}
          onPrecioReportado={(nuevo) => {
            cargarPrecios();
          }}
        />
      )}
    </div>
  );
};
