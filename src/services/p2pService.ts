/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Motores financieros deterministas y cliente de mercado en vivo para P2P Decisor
 * (Integración de hommel862-a11y/proyecto-p2p en Venezuela Explora).
 */

export interface OfertaP2P {
  id: string;
  anunciante: string;
  verificado: boolean;
  precio: number;
  disponibleUsdt: number;
  minBs: number;
  maxBs: number;
  tasaCompletacionPct: number;
  ordenesMes: number;
  tiempoLimiteMin: number;
  metodosPago: string[];
}

export interface MercadoP2PRespuesta {
  par: string;
  metodoFiltro: string;
  disponibleP2P: boolean;
  mejorCompraUsdt: number | null;
  mejorVentaUsdt: number | null;
  precioMedioP2P: number | null;
  spreadBs: number | null;
  spreadPct: number | null;
  ofertasCompra: OfertaP2P[];
  ofertasVenta: OfertaP2P[];
  bcvUsd: number | null;
  bcvEur: number | null;
  paraleloUsd: number | null;
  brechaBcvP2pPct: number | null;
  fechaBcv: string | null;
  actualizadoEn: string;
  fuentes: string[];
  desdeCacheLocal?: boolean;
}

export interface CorredorRemesa {
  id: string;
  nombre: string;
  monedaOrigen: string;
  metodoOrigen: string;
  metodoDestino: string;
  comisionBancariaPct: number;
  comisionFijaOrigen: number;
  margenOperadorPct: number;
  tasaOrigenPorUsdt: number;
}

export const CORREDORES_REMESAS: CorredorRemesa[] = [
  {
    id: 'COP_TO_VES',
    nombre: 'Colombia (Bancolombia / Nequi) → Venezuela',
    monedaOrigen: 'COP',
    metodoOrigen: 'Bancolombia / Nequi',
    metodoDestino: 'Pago Móvil / Transferencia',
    comisionBancariaPct: 0.4,
    comisionFijaOrigen: 0,
    margenOperadorPct: 2.5,
    tasaOrigenPorUsdt: 4190,
  },
  {
    id: 'USD_ZELLE_TO_VES',
    nombre: 'Estados Unidos (Zelle) → Venezuela',
    monedaOrigen: 'USD',
    metodoOrigen: 'Zelle',
    metodoDestino: 'Pago Móvil Interbancario',
    comisionBancariaPct: 0,
    comisionFijaOrigen: 0,
    margenOperadorPct: 3.0,
    tasaOrigenPorUsdt: 1.0,
  },
  {
    id: 'EUR_SEPA_TO_VES',
    nombre: 'Europa (SEPA / Revolut) → Venezuela',
    monedaOrigen: 'EUR',
    metodoOrigen: 'SEPA Instant / Revolut',
    metodoDestino: 'Pago Móvil / Banco',
    comisionBancariaPct: 0,
    comisionFijaOrigen: 1.0,
    margenOperadorPct: 3.0,
    tasaOrigenPorUsdt: 0.92,
  },
  {
    id: 'CLP_TO_VES',
    nombre: 'Chile (Cuenta RUT / Bancos) → Venezuela',
    monedaOrigen: 'CLP',
    metodoOrigen: 'Cuenta RUT / Transferencia',
    metodoDestino: 'Pago Móvil / Banco',
    comisionBancariaPct: 0,
    comisionFijaOrigen: 300,
    margenOperadorPct: 3.5,
    tasaOrigenPorUsdt: 975,
  },
  {
    id: 'BRL_PIX_TO_VES',
    nombre: 'Brasil (Pix) → Venezuela',
    monedaOrigen: 'BRL',
    metodoOrigen: 'Pix',
    metodoDestino: 'Pago Móvil / Banco',
    comisionBancariaPct: 0,
    comisionFijaOrigen: 0,
    margenOperadorPct: 3.0,
    tasaOrigenPorUsdt: 5.75,
  },
  {
    id: 'PEN_TO_VES',
    nombre: 'Perú (Yape / BCP / Plin) → Venezuela',
    monedaOrigen: 'PEN',
    metodoOrigen: 'Yape / BCP / Interbank',
    metodoDestino: 'Pago Móvil / Banco',
    comisionBancariaPct: 0,
    comisionFijaOrigen: 0,
    margenOperadorPct: 3.0,
    tasaOrigenPorUsdt: 3.74,
  },
];

export interface BancoMesaBcv {
  id: string;
  nombre: string;
  sector: 'Público' | 'Privado';
  comisionDefaultPct: number;
  modalidad: string;
}

export const BANCOS_MESA_BCV: BancoMesaBcv[] = [
  { id: 'BDV', nombre: 'Banco de Venezuela', sector: 'Público', comisionDefaultPct: 0.5, modalidad: 'Menudeo / Intervención BCV' },
  { id: 'BANESCO', nombre: 'Banesco', sector: 'Privado', comisionDefaultPct: 0.5, modalidad: 'Mesa de Cambio / Menudeo' },
  { id: 'BANCAMIGA', nombre: 'Bancamiga', sector: 'Privado', comisionDefaultPct: 0.5, modalidad: 'Mesa de Cambio / Cash' },
  { id: 'MERCANTIL', nombre: 'Mercantil', sector: 'Privado', comisionDefaultPct: 0.5, modalidad: 'Menudeo / Mesa de Cambio' },
  { id: 'PROVINCIAL', nombre: 'BBVA Provincial', sector: 'Privado', comisionDefaultPct: 0.5, modalidad: 'Menudeo / Intervención BCV' },
  { id: 'BNC', nombre: 'Banco Nacional de Crédito (BNC)', sector: 'Privado', comisionDefaultPct: 0.5, modalidad: 'Mesa de Cambio / Menudeo' },
  { id: 'BANCARIBE', nombre: 'Bancaribe', sector: 'Privado', comisionDefaultPct: 0.5, modalidad: 'Menudeo BCV' },
  { id: 'BANPLUS', nombre: 'Banplus', sector: 'Privado', comisionDefaultPct: 0.5, modalidad: 'Mesa de Cambio' },
  { id: 'TESORO', nombre: 'Banco del Tesoro', sector: 'Público', comisionDefaultPct: 0.5, modalidad: 'Intervención / Menudeo' },
  { id: 'EXTERIOR', nombre: 'Banco Exterior', sector: 'Privado', comisionDefaultPct: 0.5, modalidad: 'Mesa de Cambio' },
  { id: 'PLAZA', nombre: 'Banco Plaza', sector: 'Privado', comisionDefaultPct: 0.5, modalidad: 'Menudeo / Mesa' },
  { id: 'BFC', nombre: 'BFC Banco Fondo Común', sector: 'Privado', comisionDefaultPct: 0.5, modalidad: 'Menudeo BCV' },
  { id: 'CIEN_BANCO', nombre: '100% Banco', sector: 'Privado', comisionDefaultPct: 0.5, modalidad: 'Menudeo BCV' },
  { id: 'BICENTENARIO', nombre: 'Banco Digital de los Trabajadores', sector: 'Público', comisionDefaultPct: 0.5, modalidad: 'Intervención BCV' },
];

export interface RielSalidaMesa {
  id: 'INTL_DEBIT_CARD' | 'INTERNAL_USD_P2P' | 'CASH_WITHDRAWAL_OTC';
  etiqueta: string;
  friccionPct: number;
  aplicaIgtfPorDefecto: boolean;
}

export const RIELES_SALIDA_MESA: RielSalidaMesa[] = [
  { id: 'INTL_DEBIT_CARD', etiqueta: 'Tarjeta Débito Internacional → USDT (1,5% + IGTF)', friccionPct: 1.5, aplicaIgtfPorDefecto: true },
  { id: 'INTERNAL_USD_P2P', etiqueta: 'Liquidación Interna / P2P Bancario (0,8%)', friccionPct: 0.8, aplicaIgtfPorDefecto: false },
  { id: 'CASH_WITHDRAWAL_OTC', etiqueta: 'Retiro Taquilla Efectivo / OTC (3,0% IGTF)', friccionPct: 0.5, aplicaIgtfPorDefecto: true },
];

export interface OperacionFifo {
  id: string;
  fechaIso: string;
  tipo: 'COMPRA' | 'VENTA';
  montoUsdt: number;
  tasaBs: number;
  comisionPct: number;
  nota?: string;
}

const CACHE_MERCADO_KEY = 'vzla_explora_p2p_mercado_v1';
const LEDGER_FIFO_KEY = 'vzla_explora_p2p_fifo_ledger_v1';

export async function obtenerMercadoP2P(
  metodo = 'todos',
  forzar = false
): Promise<MercadoP2PRespuesta> {
  const params = new URLSearchParams();
  if (metodo && metodo !== 'todos') params.set('metodo', metodo);
  if (forzar) params.set('recargar', 'true');
  const query = params.toString() ? `?${params.toString()}` : '';

  try {
    const resp = await fetch(`/api/p2p/mercado${query}`, {
      headers: { Accept: 'application/json' },
    });
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    const data = (await resp.json()) as MercadoP2PRespuesta;
    try {
      window.localStorage.setItem(CACHE_MERCADO_KEY, JSON.stringify(data));
    } catch {
      // Ignorar
    }
    return data;
  } catch (err) {
    try {
      const raw = window.localStorage.getItem(CACHE_MERCADO_KEY);
      if (raw) {
        return { ...(JSON.parse(raw) as MercadoP2PRespuesta), desdeCacheLocal: true };
      }
    } catch {
      // Ignorar
    }
    throw err;
  }
}

export function evaluarVentanaHorariaVet(fecha: Date = new Date()): {
  abierta: boolean;
  etiqueta: string;
  horaVet: string;
} {
  // Hora legal de Venezuela (VET = UTC-4)
  const vetMs = fecha.getTime() - 4 * 60 * 60 * 1000;
  const vet = new Date(vetMs);
  const dia = vet.getUTCDay(); // 0 dom - 6 sab
  const hora = vet.getUTCHours();
  const min = vet.getUTCMinutes();
  const hh = String(hora).padStart(2, '0');
  const mm = String(min).padStart(2, '0');
  const horaVet = `${hh}:${mm} VET`;

  if (dia === 0 || dia === 6) {
    return { abierta: false, etiqueta: 'Fin de semana · Mesa bancaria cerrada', horaVet };
  }
  if (hora >= 9 && hora < 13) {
    return { abierta: true, etiqueta: 'Ventana activa · Intervención y Menudeo BCV', horaVet };
  }
  if (hora >= 13 && hora < 16) {
    return { abierta: true, etiqueta: 'Extensión vespertina · Pacto / Mesa de Cambio', horaVet };
  }
  if (hora >= 8 && hora < 9) {
    return { abierta: false, etiqueta: 'Pre-apertura bancaria (inicia 09:00 VET)', horaVet };
  }
  return { abierta: false, etiqueta: 'Fuera de horario bancario (09:00–16:00 VET)', horaVet };
}

/**
 * Fórmula exacta de proyecto-p2p (income.ts):
 * annual = targetDailyUsd * 365; requiredCapital = annual / aprDecimal
 */
export function calcularCapitalPorMetaDiaria(metaDiariaUsd: number, aprPct: number): {
  ingresoAnualUsd: number;
  capitalRequeridoUsd: number;
  ingresoMensualUsd: number;
} {
  const meta = Math.max(0, metaDiariaUsd);
  const aprDecimal = Math.max(0.001, aprPct / 100);
  const ingresoAnualUsd = meta * 365;
  const capitalRequeridoUsd = ingresoAnualUsd / aprDecimal;
  const ingresoMensualUsd = meta * 30;
  return { ingresoAnualUsd, capitalRequeridoUsd, ingresoMensualUsd };
}

export function leerOperacionesFifo(): OperacionFifo[] {
  try {
    const raw = window.localStorage.getItem(LEDGER_FIFO_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function guardarOperacionesFifo(ops: OperacionFifo[]): OperacionFifo[] {
  const ordenadas = [...ops].sort((a, b) => a.fechaIso.localeCompare(b.fechaIso));
  try {
    window.localStorage.setItem(LEDGER_FIFO_KEY, JSON.stringify(ordenadas));
  } catch {
    // Ignorar
  }
  return ordenadas;
}

/**
 * Motor contable FIFO determinista (cost basis y PnL realizado en Bs y USD equivalente).
 */
export function calcularResumenFifo(operaciones: OperacionFifo[]): {
  inventarioUsdt: number;
  costoPromedioBs: number;
  pnlRealizadoBs: number;
  volumenTotalUsdt: number;
  totalCompras: number;
  totalVentas: number;
} {
  const ordenadas = [...operaciones].sort((a, b) => a.fechaIso.localeCompare(b.fechaIso));
  const colaLotes: Array<{ qty: number; costoUnitarioBs: number }> = [];
  let pnlRealizadoBs = 0;
  let volumenTotalUsdt = 0;
  let totalCompras = 0;
  let totalVentas = 0;

  for (const op of ordenadas) {
    const qty = Math.max(0, Number(op.montoUsdt) || 0);
    const tasa = Math.max(0, Number(op.tasaBs) || 0);
    const feeFactor = (Number(op.comisionPct) || 0) / 100;
    if (qty <= 0 || tasa <= 0) continue;

    volumenTotalUsdt += qty;

    if (op.tipo === 'COMPRA') {
      totalCompras += 1;
      const costoUnitarioEfectivo = tasa * (1 + feeFactor);
      colaLotes.push({ qty, costoUnitarioBs: costoUnitarioEfectivo });
    } else {
      totalVentas += 1;
      let restante = qty;
      const ingresoUnitarioNeto = tasa * (1 - feeFactor);
      while (restante > 1e-8 && colaLotes.length > 0) {
        const lote = colaLotes[0];
        const consumido = Math.min(lote.qty, restante);
        pnlRealizadoBs += consumido * (ingresoUnitarioNeto - lote.costoUnitarioBs);
        lote.qty -= consumido;
        restante -= consumido;
        if (lote.qty <= 1e-8) {
          colaLotes.shift();
        }
      }
    }
  }

  const inventarioUsdt = colaLotes.reduce((s, l) => s + l.qty, 0);
  const costoTotalInv = colaLotes.reduce((s, l) => s + l.qty * l.costoUnitarioBs, 0);
  const costoPromedioBs = inventarioUsdt > 0 ? costoTotalInv / inventarioUsdt : 0;

  return {
    inventarioUsdt,
    costoPromedioBs,
    pnlRealizadoBs,
    volumenTotalUsdt,
    totalCompras,
    totalVentas,
  };
}
