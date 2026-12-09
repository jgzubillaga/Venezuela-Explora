/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Campo de entrada monetario con formato venezolano en vivo:
 * - Punto (.) separador de miles, coma (,) separador decimal.
 * - Preserva la posición del cursor al escribir o borrar cifras.
 * - Acepta pegado desde portapapeles (formato venezolano, anglosajón o con prefijo Bs./US$).
 * - Emite el valor numérico canónico limpio (sin separadores) para los cálculos matemáticos.
 */

import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  canonicoAVisualVenezolano,
  formatearEntradaVenezolana,
  formatearNumeroVenezolano,
  parsearMontoVenezolano,
  visualVenezolanoACanonico,
} from '../../rrhh/venezuelanNumberFormat';

interface MontoVenezolanoInputProps {
  value: string; // Valor numérico canónico ("325000", "1250000.5", "")
  onChange: (valorCanonico: string) => void;
  placeholder?: string;
  className?: string;
  required?: boolean;
  disabled?: boolean;
  id?: string;
  'aria-label'?: string;
  maxDecimales?: number;
}

function contarSignificativosAntes(texto: string, pos: number): number {
  let cuenta = 0;
  const limite = Math.min(pos, texto.length);
  for (let i = 0; i < limite; i++) {
    const ch = texto[i];
    if ((ch >= '0' && ch <= '9') || ch === ',') {
      cuenta++;
    }
  }
  return cuenta;
}

function encontrarPosicionTrasSignificativos(texto: string, objetivo: number): number {
  if (objetivo <= 0) return 0;
  let cuenta = 0;
  for (let i = 0; i < texto.length; i++) {
    const ch = texto[i];
    if ((ch >= '0' && ch <= '9') || ch === ',') {
      cuenta++;
      if (cuenta === objetivo) {
        return i + 1;
      }
    }
  }
  return texto.length;
}

export const MontoVenezolanoInput: React.FC<MontoVenezolanoInputProps> = ({
  value,
  onChange,
  placeholder = 'Ej. 325.000',
  className = '',
  required = false,
  disabled = false,
  id,
  'aria-label': ariaLabel,
  maxDecimales = 2,
}) => {
  const [textoVisual, setTextoVisual] = useState<string>(() => canonicoAVisualVenezolano(value));
  const inputRef = useRef<HTMLInputElement>(null);
  const caretPendienteRef = useRef<number | null>(null);
  const ultimoCanonicoEmitidoRef = useRef<string>(value);

  // Sincronizar cuando el valor cambia externamente (ej. limpiar formulario, cargar ejemplo o reutilizar cálculo)
  useEffect(() => {
    if (value !== ultimoCanonicoEmitidoRef.current) {
      ultimoCanonicoEmitidoRef.current = value;
      setTextoVisual(canonicoAVisualVenezolano(value));
    }
  }, [value]);

  // Restaurar posición exacta del cursor tras actualizar separadores de miles
  useLayoutEffect(() => {
    if (caretPendienteRef.current !== null && inputRef.current) {
      const pos = Math.min(caretPendienteRef.current, textoVisual.length);
      try {
        inputRef.current.setSelectionRange(pos, pos);
      } catch {
        // Ignorar en entornos sin soporte de selección
      }
      caretPendienteRef.current = null;
    }
  }, [textoVisual]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    // Si el usuario presiona "." (punto del teclado numérico) cuando aún no hay coma decimal,
    // permitir insertarlo como coma decimal venezolana si se presiona al final o donde corresponde.
    if (e.key === '.' && !textoVisual.includes(',') && maxDecimales > 0) {
      e.preventDefault();
      const input = e.currentTarget;
      const inicio = input.selectionStart ?? textoVisual.length;
      const fin = input.selectionEnd ?? textoVisual.length;
      const combinado = `${textoVisual.slice(0, inicio)},${textoVisual.slice(fin)}`;
      const sigAntes = contarSignificativosAntes(textoVisual, inicio) + 1;
      const formateado = formatearEntradaVenezolana(combinado, maxDecimales);
      caretPendienteRef.current = encontrarPosicionTrasSignificativos(formateado, sigAntes);
      setTextoVisual(formateado);
      const canonico = visualVenezolanoACanonico(formateado);
      ultimoCanonicoEmitidoRef.current = canonico;
      onChange(canonico);
      return;
    }

    // Si el usuario presiona Backspace justo después de un punto separador de miles,
    // borrar el dígito inmediatamente anterior al punto en lugar de quedar atrapado en el separador.
    if (e.key === 'Backspace') {
      const input = e.currentTarget;
      const inicio = input.selectionStart ?? 0;
      const fin = input.selectionEnd ?? 0;
      if (inicio === fin && inicio > 1 && textoVisual[inicio - 1] === '.') {
        e.preventDefault();
        const nuevoCrudo = `${textoVisual.slice(0, inicio - 2)}${textoVisual.slice(inicio)}`;
        const sigAntes = Math.max(0, contarSignificativosAntes(textoVisual, inicio - 2));
        const formateado = formatearEntradaVenezolana(nuevoCrudo, maxDecimales);
        caretPendienteRef.current = encontrarPosicionTrasSignificativos(formateado, sigAntes);
        setTextoVisual(formateado);
        const canonico = visualVenezolanoACanonico(formateado);
        ultimoCanonicoEmitidoRef.current = canonico;
        onChange(canonico);
      }
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const crudo = e.target.value;
    const caretOriginal = e.target.selectionStart ?? crudo.length;
    const sigAntes = contarSignificativosAntes(crudo, caretOriginal);

    const formateado = formatearEntradaVenezolana(crudo, maxDecimales);
    caretPendienteRef.current = encontrarPosicionTrasSignificativos(formateado, sigAntes);

    setTextoVisual(formateado);
    const canonico = visualVenezolanoACanonico(formateado);
    ultimoCanonicoEmitidoRef.current = canonico;
    onChange(canonico);
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pegado = e.clipboardData.getData('text');
    if (!pegado || !pegado.trim()) return;

    const num = Math.max(0, parsearMontoVenezolano(pegado));
    const tieneDec = Math.abs(num - Math.trunc(num)) > 1e-9;
    const formateado =
      num === 0 && !/\d/.test(pegado)
        ? ''
        : formatearNumeroVenezolano(num, tieneDec ? maxDecimales : 0, false);

    caretPendienteRef.current = formateado.length;
    setTextoVisual(formateado);
    const canonico = formateado ? String(num) : '';
    ultimoCanonicoEmitidoRef.current = canonico;
    onChange(canonico);
  };

  const handleBlur = () => {
    if (!textoVisual) return;
    // Si terminó con coma suelta ("325.000,") limpiarla; si tiene 1 decimal ("9.850,5") completar a 2 ("9.850,50")
    if (textoVisual.endsWith(',')) {
      const sinComa = textoVisual.slice(0, -1);
      setTextoVisual(sinComa);
      const canonico = visualVenezolanoACanonico(sinComa);
      ultimoCanonicoEmitidoRef.current = canonico;
      onChange(canonico);
      return;
    }
    if (textoVisual.includes(',') && maxDecimales === 2) {
      const [ent, dec] = textoVisual.split(',');
      if (dec.length === 1) {
        setTextoVisual(`${ent},${dec}0`);
      }
    }
  };

  return (
    <input
      ref={inputRef}
      id={id}
      type="text"
      inputMode="decimal"
      autoComplete="off"
      value={textoVisual}
      onChange={handleChange}
      onKeyDown={handleKeyDown}
      onPaste={handlePaste}
      onBlur={handleBlur}
      placeholder={placeholder}
      required={required}
      disabled={disabled}
      aria-label={ariaLabel}
      className={className}
    />
  );
};
