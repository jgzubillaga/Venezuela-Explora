import { Router, Request, Response } from 'express';
import {
  obtenerTasasBcvActuales,
  obtenerHistoricoBcv,
  obtenerTasaPorFecha,
  convertirMoneda,
} from '../services/bcvService';
import { consultarRifEmpresa, validarEstructuraRif } from '../services/rifService';
import {
  buscarNomenclaturaArancelaria,
  obtenerArancelPorCodigo,
  CAPITULOS_ARANCELARIOS,
} from '../services/arancelService';
import {
  consultarCalendarioTributario,
  TipoContribuyenteTributario,
  TipoTributo,
} from '../services/calendarioService';
import { buscarReglasIva, TratamientoIva } from '../services/ivaService';
import { consultarComparadorPrecios } from '../services/comparadorService';
import { CotizaVEService } from '../services/cotizaveService';
import { DatosVEService } from '../services/datosveService';
import { ElRenglonClient } from '../adapters/elRenglon/elRenglonClient';
import { directorioRouter } from './directorioRoutes';

export const serviciosRouter = Router();

// --------------------------------------------------------------------
// 0. DIRECTORIO NACIONAL DE SERVICIOS (Fase 12)
// --------------------------------------------------------------------
serviciosRouter.use('/', directorioRouter);

// --------------------------------------------------------------------
// 1. MÓDULO BCV (Tasas Oficiales y Conversión)
// --------------------------------------------------------------------
serviciosRouter.get('/bcv', async (req: Request, res: Response) => {
  const fecha = req.query.fecha as string | undefined;

  try {
    if (fecha) {
      const historicoRes = await obtenerTasaPorFecha(fecha);
      return res.json(historicoRes);
    }

    const tasas = await obtenerTasasBcvActuales();
    return res.json(tasas);
  } catch (err: any) {
    console.error('[API Servicios / BCV] Error:', err.message);
    return res.status(503).json({
      error: 'Servicio BCV temporalmente no disponible.',
      mensaje: err.message,
    });
  }
});

serviciosRouter.get('/bcv/historico', async (req: Request, res: Response) => {
  try {
    const historico = await obtenerHistoricoBcv();
    return res.json({
      fuente: 'BCV Today (Histórico de Mesas de Cambio del BCV)',
      total_registros: historico.length,
      registros: historico,
    });
  } catch (err: any) {
    return res.status(503).json({ error: 'No fue posible recuperar el histórico de tasas.' });
  }
});

serviciosRouter.get('/bcv/convertir', async (req: Request, res: Response) => {
  const montoStr = req.query.monto as string;
  const de = (req.query.de as string) || 'USD';
  const a = (req.query.a as string) || 'VES';

  const monto = parseFloat(montoStr);
  if (isNaN(monto) || monto <= 0) {
    return res.status(400).json({ error: 'El parámetro monto debe ser un número positivo.' });
  }

  try {
    const actual = await obtenerTasasBcvActuales();
    const resultado = convertirMoneda(monto, de, a, actual.tasas);
    return res.json({
      ...resultado,
      fecha_referencia: actual.fecha_efectiva,
      fuente: actual.fuente,
    });
  } catch (err: any) {
    return res.status(400).json({ error: err.message });
  }
});

// --------------------------------------------------------------------
// 2. MÓDULO RIF (Validación de Formato y Consulta Empresarial)
// --------------------------------------------------------------------
serviciosRouter.get('/rif/validar', async (req: Request, res: Response) => {
  const rif = (req.query.rif as string) || '';

  if (!rif.trim()) {
    return res.status(400).json({ error: 'El parámetro rif es obligatorio.' });
  }

  const resultado = await consultarRifEmpresa(rif);
  return res.json(resultado);
});

// --------------------------------------------------------------------
// 3. MÓDULO ARANCELES DE ADUANAS (Decreto 4.944 / Reformas 2026)
// --------------------------------------------------------------------
serviciosRouter.get('/arancel', (req: Request, res: Response) => {
  const q = (req.query.q as string) || '';
  const capitulo = req.query.capitulo as string | undefined;

  const resultado = buscarNomenclaturaArancelaria(q, capitulo);
  return res.json(resultado);
});

serviciosRouter.get('/arancel/capitulos', (req: Request, res: Response) => {
  return res.json({ capitulos: CAPITULOS_ARANCELARIOS });
});

serviciosRouter.get('/arancel/codigo/:codigo', (req: Request, res: Response) => {
  const codigo = req.params.codigo;
  const item = obtenerArancelPorCodigo(codigo);
  if (!item) {
    return res.status(404).json({ error: `Código arancelario ${codigo} no encontrado.` });
  }
  return res.json(item);
});

// --------------------------------------------------------------------
// 4. MÓDULO CALENDARIO TRIBUTARIO (SENIAT 2026)
// --------------------------------------------------------------------
serviciosRouter.get('/calendario', (req: Request, res: Response) => {
  const tipo = req.query.tipo as TipoContribuyenteTributario | undefined;
  const terminalStr = req.query.terminal as string | undefined;
  const tributo = req.query.tributo as TipoTributo | undefined;

  const terminal = terminalStr !== undefined ? parseInt(terminalStr, 10) : undefined;

  const resultado = consultarCalendarioTributario({
    tipoContribuyente: tipo,
    terminalRif: terminal,
    tributo,
  });

  return res.json(resultado);
});

// --------------------------------------------------------------------
// 5. MÓDULO IVA (Clasificación, Alícuotas y Exenciones Ley de IVA)
// --------------------------------------------------------------------
serviciosRouter.get('/iva', (req: Request, res: Response) => {
  const q = (req.query.q as string) || '';
  const tratamiento = req.query.tratamiento as TratamientoIva | undefined;

  const resultado = buscarReglasIva(q, tratamiento);
  return res.json(resultado);
});

// --------------------------------------------------------------------
// 6. MÓDULO COMPARADOR DE PRECIOS (Arquitectura de Adaptadores)
// --------------------------------------------------------------------
serviciosRouter.get('/comparador', async (req: Request, res: Response) => {
  const q = req.query.q as string | undefined;
  const categoria = req.query.categoria as string | undefined;

  const resultado = await consultarComparadorPrecios(q, categoria);
  return res.json(resultado);
});

// --------------------------------------------------------------------
// 7. MÓDULO COTIZAVE (Tasas de Divisas v2)
// --------------------------------------------------------------------
serviciosRouter.get('/cotizave/estado', async (req: Request, res: Response) => {
  const cotizaService = CotizaVEService.getInstance();
  const estado = await cotizaService.obtenerEstado();
  return res.json(estado);
});

serviciosRouter.get('/cotizave/tasas', async (req: Request, res: Response) => {
  const cotizaService = CotizaVEService.getInstance();
  const resultado = await cotizaService.obtenerTasas();
  return res.json(resultado);
});

// --------------------------------------------------------------------
// 8. MÓDULO DATOSVE (Directorio Empresarial y Registros Mercantiles)
// --------------------------------------------------------------------
serviciosRouter.get('/datosve/estado', async (req: Request, res: Response) => {
  const datosService = DatosVEService.getInstance();
  const estado = await datosService.obtenerEstado();
  return res.json(estado);
});

serviciosRouter.get('/datosve/consultar', async (req: Request, res: Response) => {
  const q = (req.query.q as string) || '';
  if (!q.trim()) {
    return res.status(400).json({ error: 'Parámetro de búsqueda q (RIF o razón social) requerido.' });
  }
  const datosService = DatosVEService.getInstance();
  const resultado = await datosService.consultarEmpresa(q);
  return res.json(resultado);
});

// --------------------------------------------------------------------
// 9. ESTADOS CONSOLIDADOS DE TODOS LOS SERVICIOS EXTERNOS
// --------------------------------------------------------------------
serviciosRouter.get('/estados-todos', async (req: Request, res: Response) => {
  const ahora = new Date().toISOString();
  const cotizaService = CotizaVEService.getInstance();
  const datosService = DatosVEService.getInstance();
  const renglonClient = ElRenglonClient.getInstance();

  const [estadoCotizave, estadoDatosve, estadoRenglon] = await Promise.all([
    cotizaService.obtenerEstado(),
    datosService.obtenerEstado(),
    renglonClient.obtenerEstado(),
  ]);

  // Estado de CedulaVE
  const cedulaToken = process.env.CEDULAVE_TOKEN?.trim();
  const cedulaAppId = process.env.CEDULAVE_APP_ID?.trim();
  const cedulaConfigurada = !!(cedulaToken && cedulaAppId && cedulaToken !== 'CEDULAVE_TOKEN');

  const estadoCedulave = {
    id: 'cedulave',
    nombre: 'CedulaVE (Identificación y Registro Civil/Electoral)',
    proveedor: 'CedulaVE (api.cedula.com.ve)',
    estado: cedulaConfigurada ? 'CONECTADO' : 'CREDENCIAL PENDIENTE',
    mensaje: cedulaConfigurada
      ? 'Credenciales oficiales de CedulaVE configuradas y operativas en el servidor.'
      : 'Credenciales de CedulaVE pendientes en el servidor. Se encuentra activo el modo de pruebas controlado.',
    descripcion: 'Servicio oficial de consulta de identidad ciudadana, verificación electoral (CNE) y formato documental venezolano.',
    variableRequerida: 'CEDULAVE_APP_ID / CEDULAVE_TOKEN',
    configurado: cedulaConfigurada,
    planesYPrecios: 'Plan de consultas oficial de CedulaVE según cuota asignada.',
    enlaceOficial: 'https://cedula.com.ve/',
    capacidades: [
      'Consulta en vivo de nombres, apellidos y cédula',
      'Verificación de centro electoral y parroquia de votación',
      'Protección de datos personales y enmascaramiento estricto',
    ],
    timestamp: ahora,
    ultimaVerificacion: ahora,
  };

  // BCV Today
  const estadoBcv = {
    id: 'bcv-today',
    nombre: 'BCV Today (Tasas Oficiales Banco Central de Venezuela)',
    proveedor: 'BCV / Sistema Cambiario Oficial',
    estado: 'CONECTADO',
    mensaje: 'Servicio operativo con conexión a mesas de cambio y tasas oficiales publicadas por el BCV.',
    descripcion: 'Tasas de cambio oficiales para USD, EUR, CNY, TRY, RUB con actualización diaria según mesa de cambio.',
    variableRequerida: 'Ninguna (Acceso público con caché en servidor)',
    configurado: true,
    planesYPrecios: 'Servicio público oficial gratuito.',
    enlaceOficial: 'https://www.bcv.org.ve/',
    capacidades: [
      'Tasa oficial ponderada USD/VES y EUR/VES',
      'Histórico de cotizaciones oficiales',
      'Conversión de divisas con tipo de cambio oficial',
    ],
    timestamp: ahora,
    ultimaVerificacion: ahora,
  };

  return res.json({
    timestamp: ahora,
    servicios: [
      estadoBcv,
      estadoCedulave,
      estadoCotizave,
      estadoDatosve,
      estadoRenglon,
    ],
  });
});

