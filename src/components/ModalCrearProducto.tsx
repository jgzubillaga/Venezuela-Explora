/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Producto, dataService } from '../services/dataService';
import { esCodigoVenezolano } from '../services/productService';
import {
  AMANO_BTN_PRIMARY,
  AMANO_BTN_SECONDARY,
  AMANO_INPUT_CLASS,
  AMANO_SUBCARD_CLASS,
} from './ui/DesignSystem';
import {
  IconAgregarCuadro,
  IconAlimentos,
  IconCerrar,
  IconCheck,
  IconComparadorPrecios,
  IconHojaCalculo,
} from './brand/AManoIcons';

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
  const [imagenUrl] = useState('');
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
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0D1726]/65 backdrop-blur-xs amano-backdrop-enter"
      role="dialog"
      aria-modal="true"
      aria-label="Registrar producto"
      onClick={onCerrar}
    >
      <div
        className="bg-white dark:bg-[#14243A] rounded-2xl max-w-sm w-full p-5 shadow-2xl border border-[#E2E7EE] dark:border-[#233854] space-y-4 max-h-[92vh] overflow-y-auto vx-sheet-enter"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Cabecera */}
        <div className="flex items-center justify-between pb-3 border-b border-[#E2E7EE] dark:border-[#233854]">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-[#F1F3F6] dark:bg-[#1B2F4A] text-[#1456A0] dark:text-[#63A4FF]">
              <IconAgregarCuadro className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-black text-base text-[#102A43] dark:text-[#F5F7FA]">
                Registrar producto
              </h3>
              <p className="text-[11px] font-mono tabular-nums text-[#627D98] dark:text-[#8EA4BE]">
                Código: {codigoInicial}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCerrar}
            aria-label="Cerrar"
            className="min-h-[38px] min-w-[38px] rounded-xl text-[#627D98] dark:text-[#8EA4BE] hover:text-[#102A43] dark:hover:text-[#F5F7FA] hover:bg-[#F1F3F6] dark:hover:bg-[#1B2F4A] flex items-center justify-center transition"
          >
            <IconCerrar className="w-5 h-5" />
          </button>
        </div>

        {/* Aviso especial para códigos venezolanos 759 */}
        {esVzla ? (
          <div className="p-3 rounded-xl bg-[#F5C928]/14 dark:bg-[#F5C928]/16 border border-[#F5C928]/40 text-[#102A43] dark:text-[#F5F7FA] text-xs space-y-1">
            <div className="flex items-center gap-1.5 font-black text-[#8F6A00] dark:text-[#F5C928]">
              <span>Código nacional venezolano (Prefijo 759)</span>
            </div>
            <p className="text-[11px] leading-relaxed text-[#334E68] dark:text-[#CBD5E1]">
              Es muy habitual que los productos de elaboración venezolana aún no figuren en bases de datos internacionales abiertas. Al registrarlo aquí, quedará disponible de inmediato para toda la comunidad.
            </p>
          </div>
        ) : (
          <div className={`${AMANO_SUBCARD_CLASS} p-3 text-[11px] text-[#334E68] dark:text-[#CBD5E1]`}>
            Este código de barras no fue hallado en bases públicas. Puedes crearlo para comenzar a registrar sus precios.
          </div>
        )}

        {/* Formulario */}
        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div className="space-y-1">
            <label className="text-xs font-bold text-[#102A43] dark:text-[#F5F7FA] flex items-center gap-1.5">
              <IconAlimentos className="w-3.5 h-3.5 text-[#1456A0] dark:text-[#63A4FF]" />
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
              className={AMANO_INPUT_CLASS}
              autoFocus
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold text-[#102A43] dark:text-[#F5F7FA] flex items-center gap-1.5">
              <IconComparadorPrecios className="w-3.5 h-3.5 text-[#1456A0] dark:text-[#63A4FF]" />
              <span>Marca (opcional)</span>
            </label>
            <input
              type="text"
              value={marca}
              onChange={(e) => setMarca(e.target.value)}
              placeholder="Ej: P.A.N., Primor, Mavesa..."
              className={AMANO_INPUT_CLASS}
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold text-[#102A43] dark:text-[#F5F7FA] flex items-center gap-1.5">
              <IconHojaCalculo className="w-3.5 h-3.5 text-[#1456A0] dark:text-[#63A4FF]" />
              <span>Contenido o peso neto (opcional)</span>
            </label>
            <input
              type="text"
              value={cantidad}
              onChange={(e) => setCantidad(e.target.value)}
              placeholder="Ej: 1 kg, 500 g, 900 ml..."
              className={AMANO_INPUT_CLASS}
            />
          </div>

          {errorMsg && (
            <p className="text-xs text-[#D7263D] dark:text-[#E34A59] font-bold">{errorMsg}</p>
          )}

          {/* Acciones */}
          <div className="grid grid-cols-2 gap-2 pt-2">
            <button
              type="button"
              onClick={onCerrar}
              className={AMANO_BTN_SECONDARY}
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={guardando}
              className={AMANO_BTN_PRIMARY}
            >
              <IconCheck className="w-4 h-4" />
              <span>{guardando ? 'Guardando...' : 'Crear y continuar'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
