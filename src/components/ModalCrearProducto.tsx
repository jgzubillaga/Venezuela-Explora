/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Producto, dataService } from '../services/dataService';
import { esCodigoVenezolano } from '../services/productService';
import { X, PlusCircle, AlertTriangle, Package, Tag, Layers, Check } from 'lucide-react';

interface ModalCrearProductoProps {
  codigoInicial: string;
  onCerrar: () => void;
  onProductoCreado: (nuevoProducto: Producto) => void;
}

export const ModalCrearProducto: React.FC<ModalCrearProductoProps> = ({
  codigoInicial,
  onCerrar,
  onProductoCreado,
}) => {
  const [nombre, setNombre] = useState('');
  const [marca, setMarca] = useState('');
  const [cantidad, setCantidad] = useState('');
  const [imagenUrl, setImagenUrl] = useState('');
  const [guardando, setGuardando] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const esVzla = esCodigoVenezolano(codigoInicial);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nombre.trim()) {
      setErrorMsg('Por favor indica al menos el nombre o descripción del producto.');
      return;
    }

    setGuardando(true);
    setErrorMsg(null);

    try {
      const nuevo: Producto = {
        codigo: codigoInicial.trim(),
        nombre: nombre.trim(),
        marca: marca.trim() || undefined,
        cantidad: cantidad.trim() || undefined,
        imagenUrl: imagenUrl.trim() || undefined,
        fuente: 'comunidad',
        creadoEn: new Date().toISOString(),
      };

      await dataService.guardarProducto(nuevo);
      onProductoCreado(nuevo);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Error al guardar el producto.');
      setGuardando(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="bg-white rounded-2xl max-w-sm w-full p-5 shadow-2xl border border-slate-200 space-y-4 max-h-[92vh] overflow-y-auto">
        {/* Cabecera */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-blue-50 text-[#00277A]">
              <PlusCircle className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-base text-slate-900">Registrar producto</h3>
              <p className="text-[11px] font-mono text-slate-500">Código: {codigoInicial}</p>
            </div>
          </div>
          <button
            onClick={onCerrar}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Aviso especial para códigos venezolanos 759 */}
        {esVzla ? (
          <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-950 text-xs space-y-1">
            <div className="flex items-center gap-1.5 font-bold text-amber-900">
              <span className="text-base">🇻🇪</span>
              <span>Código nacional venezolano (Prefijo 759)</span>
            </div>
            <p className="text-[11px] text-amber-900/90 leading-relaxed">
              Es muy habitual que los productos de elaboración venezolana aún no figuren en bases de datos internacionales abiertas. Al registrarlo aquí, quedará disponible de inmediato para toda la comunidad.
            </p>
          </div>
        ) : (
          <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-[11px] text-slate-600">
            Este código de barras no fue hallado en bases públicas. Puedes crearlo para comenzar a registrar sus precios.
          </div>
        )}

        {/* Formulario */}
        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
              <Package className="w-3.5 h-3.5 text-[#0050B8]" />
              <span>Nombre del producto *</span>
            </label>
            <input
              type="text"
              value={nombre}
              onChange={(e) => {
                setNombre(e.target.value);
                setErrorMsg(null);
              }}
              placeholder="Ej: Harina de Maíz Amarillo, Café..."
              className="w-full min-h-[44px] px-3.5 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs sm:text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-[#00277A] focus:border-[#00277A] transition"
              autoFocus
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
              <Tag className="w-3.5 h-3.5 text-[#0050B8]" />
              <span>Marca (opcional)</span>
            </label>
            <input
              type="text"
              value={marca}
              onChange={(e) => setMarca(e.target.value)}
              placeholder="Ej: P.A.N., Primor, Mavesa..."
              className="w-full min-h-[44px] px-3.5 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs sm:text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-[#00277A] focus:border-[#00277A] transition"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 text-[#0050B8]" />
              <span>Contenido o peso neto (opcional)</span>
            </label>
            <input
              type="text"
              value={cantidad}
              onChange={(e) => setCantidad(e.target.value)}
              placeholder="Ej: 1 kg, 500 g, 900 ml..."
              className="w-full min-h-[44px] px-3.5 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs sm:text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-[#00277A] focus:border-[#00277A] transition"
            />
          </div>

          {errorMsg && (
            <p className="text-xs text-rose-600 font-medium">{errorMsg}</p>
          )}

          {/* Acciones */}
          <div className="grid grid-cols-2 gap-2 pt-2">
            <button
              type="button"
              onClick={onCerrar}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={guardando}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-[#00277A] text-white text-xs font-semibold hover:bg-[#0050B8] transition shadow-xs flex items-center justify-center gap-1.5"
            >
              <Check className="w-4 h-4 text-[#F8D800]" />
              <span>{guardando ? 'Guardando...' : 'Crear y continuar'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
