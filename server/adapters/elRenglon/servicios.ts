import { ElRenglonClient } from './elRenglonClient';
import {
  RespuestaServicioRenglon,
  RespuestaBcvActual,
  RespuestaBcvHistorico,
  RespuestaConversionBcv,
  EmpresaRifRenglon,
  ArancelItem,
  ObligacionFiscalCalendario,
  ItemComparador,
  ClasificacionIvaItem,
} from './types';

const client = ElRenglonClient.getInstance();

// 1. Servicio BCV (Tasas oficiales de cambio del Banco Central de Venezuela)
// Endpoint oficial OpenAPI: GET /api/v1/bcv/tasas/actual (Parámetro opcional: fecha YYYY-MM-DD)
export async function consultarTasasBcvActual(fecha?: string): Promise<RespuestaServicioRenglon<RespuestaBcvActual>> {
  const params: Record<string, string> = {};
  if (fecha) params.fecha = fecha;
  return client.consultarServicio<RespuestaBcvActual>('bcv', 'api/v1/bcv/tasas/actual', params);
}

// Histórico de tasas del BCV: GET /api/v1/bcv/tasas (desde, hasta, moneda)
export async function consultarTasasBcvHistorico(
  moneda: string = 'USD',
  desde: string = '2025-01-01',
  hasta?: string
): Promise<RespuestaServicioRenglon<RespuestaBcvHistorico>> {
  const params: Record<string, string> = { moneda, desde };
  if (hasta) params.hasta = hasta;
  return client.consultarServicio<RespuestaBcvHistorico>('bcv', 'api/v1/bcv/tasas', params);
}

// Tasa aplicable art. 25 Ley IVA: GET /api/v1/bcv/tasa-aplicable
export async function consultarTasaAplicable(
  fecha?: string,
  moneda: string = 'USD'
): Promise<RespuestaServicioRenglon<any>> {
  const params: Record<string, string> = { moneda };
  if (fecha) params.fecha = fecha;
  return client.consultarServicio<any>('bcv', 'api/v1/bcv/tasa-aplicable', params);
}

// Conversor oficial BCV: GET /api/v1/bcv/convertir (monto, de, a, fecha)
export async function convertirMonedaBcv(
  monto: string,
  de: string,
  a: string = 'VES',
  fecha?: string
): Promise<RespuestaServicioRenglon<RespuestaConversionBcv>> {
  const params: Record<string, string> = { monto, de, a };
  if (fecha) params.fecha = fecha;
  return client.consultarServicio<RespuestaConversionBcv>('bcv', 'api/v1/bcv/convertir', params);
}

// Monedas disponibles BCV: GET /api/v1/bcv/monedas
export async function consultarMonedasBcv(): Promise<RespuestaServicioRenglon<any>> {
  return client.consultarServicio<any>('bcv', 'api/v1/bcv/monedas');
}

// 2. Servicio RIF: GET /api/v1/rif/validar?rif={rif} (OpenAPI 0.1.0)
export async function consultarRifRenglon(rif: string): Promise<RespuestaServicioRenglon<EmpresaRifRenglon>> {
  const cleanRif = rif.trim().toUpperCase().replace(/[\s-]/g, '');
  return client.consultarServicio<EmpresaRifRenglon>('rif', 'api/v1/rif/validar', { rif: cleanRif });
}

// 3. Servicio Aranceles: GET /api/v1/arancel/buscar?q={q} o GET /api/v1/arancel/{codigo}
export async function consultarArancel(busqueda?: string): Promise<RespuestaServicioRenglon<ArancelItem[]>> {
  const endpoint = busqueda && /^\d{4}(\.\d{2})?/.test(busqueda.trim())
    ? `api/v1/arancel/${encodeURIComponent(busqueda.trim())}`
    : 'api/v1/arancel/buscar';
  const params: Record<string, string> = {};
  if (busqueda && !endpoint.includes(busqueda.trim())) params.q = busqueda;
  return client.consultarServicio<ArancelItem[]>('arancel', endpoint, params);
}

// 4. Servicio Calendario Tributario SENIAT: GET /api/v1/calendario/proximos (OpenAPI 0.1.0)
export async function consultarCalendarioTributario(): Promise<RespuestaServicioRenglon<ObligacionFiscalCalendario[]>> {
  return client.consultarServicio<ObligacionFiscalCalendario[]>('calendario', 'api/v1/calendario/proximos');
}

// 5. Servicio Comparador de Precios: GET /api/v1/comparador/buscar?q={q} (OpenAPI 0.1.0)
export async function consultarComparadorPrecios(categoria?: string): Promise<RespuestaServicioRenglon<ItemComparador[]>> {
  const endpoint = 'api/v1/comparador/buscar';
  const params: Record<string, string> = categoria ? { q: categoria } : { q: 'alimentos' };
  return client.consultarServicio<ItemComparador[]>('comparador', endpoint, params);
}

// 6. Servicio IVA: GET /api/v1/iva/reglas o GET /api/v1/iva/alicuotas
export async function consultarClasificacionIva(busqueda?: string): Promise<RespuestaServicioRenglon<ClasificacionIvaItem[]>> {
  return client.consultarServicio<ClasificacionIvaItem[]>('iva', 'api/v1/iva/reglas', busqueda ? { q: busqueda } : {});
}
