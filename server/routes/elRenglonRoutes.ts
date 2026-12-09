import { Router, Request, Response } from 'express';
import {
  consultarTasasBcvActual,
  consultarTasasBcvHistorico,
  consultarTasaAplicable,
  convertirMonedaBcv,
  consultarRifRenglon,
  consultarArancel,
  consultarCalendarioTributario,
  consultarComparadorPrecios,
  consultarClasificacionIva,
} from '../adapters/elRenglon/servicios';
import { ElRenglonClient } from '../adapters/elRenglon/elRenglonClient';

export const elRenglonRouter = Router();

// Estado general de conexión de El Renglón (8 estados normalizados)
elRenglonRouter.get('/estado', async (req: Request, res: Response) => {
  const client = ElRenglonClient.getInstance();
  const estadoInfo = await client.obtenerEstado();
  res.json(estadoInfo);
});

// 1. Tasas Oficiales BCV (Vigente o para fecha valor determinada)
elRenglonRouter.get('/bcv', async (req: Request, res: Response) => {
  const fecha = req.query.fecha as string | undefined;
  const resultado = await consultarTasasBcvActual(fecha);
  res.json(resultado);
});

// 1b. Histórico de Tasas BCV (Cobertura documentada desde 2025)
elRenglonRouter.get('/bcv/historico', async (req: Request, res: Response) => {
  const moneda = (req.query.moneda as string) || 'USD';
  const desde = (req.query.desde as string) || '2025-01-01';
  const hasta = req.query.hasta as string | undefined;
  const resultado = await consultarTasasBcvHistorico(moneda, desde, hasta);
  res.json(resultado);
});

// 1c. Tasa Aplicable según Art. 25 Ley IVA
elRenglonRouter.get('/bcv/tasa-aplicable', async (req: Request, res: Response) => {
  const fecha = req.query.fecha as string | undefined;
  const moneda = (req.query.moneda as string) || 'USD';
  const resultado = await consultarTasaAplicable(fecha, moneda);
  res.json(resultado);
});

// 1d. Conversión Oficial
elRenglonRouter.get('/bcv/convertir', async (req: Request, res: Response) => {
  const monto = req.query.monto as string;
  const de = req.query.de as string;
  const a = (req.query.a as string) || 'VES';
  const fecha = req.query.fecha as string | undefined;

  if (!monto || !de) {
    return res.status(400).json({
      error: 'Parámetros obligatorios: monto y de (moneda origen)',
    });
  }

  const resultado = await convertirMonedaBcv(monto, de, a, fecha);
  res.json(resultado);
});

// 2. Consulta RIF Empresas
elRenglonRouter.get('/rif/:rif', async (req: Request, res: Response) => {
  const { rif } = req.params;
  if (!rif) {
    return res.status(400).json({ error: 'Número de RIF requerido' });
  }
  const resultado = await consultarRifRenglon(rif);
  res.json(resultado);
});

// 3. Arancel de Aduanas
elRenglonRouter.get('/arancel', async (req: Request, res: Response) => {
  const q = req.query.q as string | undefined;
  const resultado = await consultarArancel(q);
  res.json(resultado);
});

// 4. Calendario Tributario SENIAT
elRenglonRouter.get('/calendario-tributario', async (req: Request, res: Response) => {
  const resultado = await consultarCalendarioTributario();
  res.json(resultado);
});

// 5. Comparador de Precios
elRenglonRouter.get('/comparador', async (req: Request, res: Response) => {
  const cat = req.query.cat as string | undefined;
  const resultado = await consultarComparadorPrecios(cat);
  res.json(resultado);
});

// 6. Noticias Nacionales (Módulo desactivado según especificación de requerimientos)
elRenglonRouter.get('/noticias', (req: Request, res: Response) => {
  res.status(404).json({
    error: 'Módulo de noticias desactivado según especificación de proyecto.',
  });
});

// 7. Clasificación del IVA
elRenglonRouter.get('/iva', async (req: Request, res: Response) => {
  const q = req.query.q as string | undefined;
  const resultado = await consultarClasificacionIva(q);
  res.json(resultado);
});
