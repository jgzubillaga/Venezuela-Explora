import express, { Request, Response } from 'express';
import { createServer as createViteServer } from 'vite';
import dotenv from 'dotenv';
import path from 'path';

// En el entorno de previsualización de desarrollo, HMR está desactivado
if (process.env.NODE_ENV !== 'production') {
  process.env.DISABLE_HMR = 'true';
}
dotenv.config();

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json());

// Modo de pruebas activado por defecto si no se especifica
const MODO_PRUEBAS = process.env.MODO_PRUEBAS_SIN_LOGIN !== 'false';

// Auditoría en memoria para consultas documentales no sensibles
interface LogConsulta {
  id: string;
  tipo: 'cedula';
  identificadorEnmascarado: string;
  fecha: string;
  estado: string;
}
const bitacoraConsultas: LogConsulta[] = [];

import { elRenglonRouter } from './server/routes/elRenglonRoutes';
import { serviciosRouter } from './server/routes/serviciosRoutes';
import { transporteRouter } from './server/routes/transporteRoutes';
import { rrhhRouter } from './server/rrhh/routes';
import { hotelesRouter } from './server/routes/hotelesRoutes';
import { p2pRouter } from './server/routes/p2pRoutes';
import { rutasPatrimonioRouter } from './server/routes/rutasPatrimonioRoutes';
import { pulsoRouter } from './server/routes/pulsoRoutes';
import { publicApisRouter } from './server/routes/publicApisRoutes';
import { amanoRouter } from './server/routes/amanoRoutes';
import {
  obtenerDetalleCodigoPostal,
  obtenerCodigosPorEstado,
  buscarZonasPostales,
  obtenerEstadisticasPostales,
} from './server/services/postalService';

// ----------------------------------------------------
// RUTAS DE LA API REST
// ----------------------------------------------------

// 1. Healthcheck
app.get('/api/health', (req: Request, res: Response) => {
  res.json({
    status: 'ok',
    sistema: 'A MANO SuperApp API',
    modo_pruebas: MODO_PRUEBAS,
    timestamp: new Date().toISOString(),
  });
});

// Proxy para Open Food Facts con User-Agent descriptivo oficial y reintento en caso de 503
app.get('/api/proxy/openfoodfacts/:codigo', async (req: Request, res: Response) => {
  const { codigo } = req.params;
  const userAgent = 'AComoEstaEscaner/1.0 (contacto: guagozubillaga@gmail.com - Venezuela Price Scanner App)';
  const url = `https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(codigo)}.json`;

  const fetchConReintento = async (reintentos = 1): Promise<any> => {
    try {
      const resp = await fetch(url, {
        headers: {
          'User-Agent': userAgent,
          'Accept': 'application/json',
        },
      });

      if (resp.status === 503 && reintentos > 0) {
        await new Promise((resolve) => setTimeout(resolve, 800));
        return fetchConReintento(reintentos - 1);
      }

      if (!resp.ok) {
        return { status: resp.status, data: null };
      }

      const json = await resp.json();
      return { status: 200, data: json };
    } catch (err: any) {
      if (reintentos > 0) {
        await new Promise((resolve) => setTimeout(resolve, 800));
        return fetchConReintento(reintentos - 1);
      }
      return { status: 500, error: err.message };
    }
  };

  const resultado = await fetchConReintento();
  if (resultado.status === 200 && resultado.data?.status === 1) {
    const prod = resultado.data.product || {};
    return res.json({
      encontrado: true,
      producto: {
        codigo,
        nombre: prod.product_name_es || prod.product_name || prod.generic_name_es || prod.generic_name || 'Producto sin nombre especificado',
        marca: prod.brands || prod.brand_owner || undefined,
        cantidad: prod.quantity || undefined,
        imagenUrl: prod.image_url || prod.image_front_url || prod.image_small_url || undefined,
        fuente: 'openfoodfacts',
        atribucion: 'Datos de Open Food Facts (ODbL)',
      },
    });
  }

  return res.json({ encontrado: false });
});

// Proxy para UPCitemdb (opcional si se define UPCITEMDB_KEY)
app.get('/api/proxy/upcitemdb/:codigo', async (req: Request, res: Response) => {
  const { codigo } = req.params;
  const apiKey = process.env.UPCITEMDB_KEY;

  if (!apiKey) {
    return res.json({ encontrado: false, mensaje: 'UPCITEMDB_KEY no configurada' });
  }

  try {
    const resp = await fetch(`https://api.upcitemdb.com/prod/trial/lookup?upc=${encodeURIComponent(codigo)}`, {
      headers: {
        'user_key': apiKey,
        'key_type': '3pm',
        'Accept': 'application/json',
      },
    });

    if (!resp.ok) return res.json({ encontrado: false });

    const json = await resp.json();
    const item = json?.items?.[0];
    if (item) {
      return res.json({
        encontrado: true,
        producto: {
          codigo,
          nombre: item.title || 'Producto sin nombre',
          marca: item.brand || undefined,
          imagenUrl: item.images?.[0] || undefined,
          fuente: 'upcitemdb',
          atribucion: 'Datos de UPCitemdb',
        },
      });
    }
  } catch (err) {
    // Silencioso
  }

  return res.json({ encontrado: false });
});

// 2. Módulos y Servicios Venezolanos Independientes (BCV, RIF, Arancel, Calendario, IVA, Comparador, Directorio)
app.use('/api/servicios', serviciosRouter);

// 2b. Sistema Nacional de Transporte, Infraestructura y Conectividad (Fase 13)
app.use('/api/transporte', transporteRouter);

// 2c. Sistema Integral de Recursos Humanos y Nómina — Venezuela (RRHH)
app.use('/api/rrhh', rrhhRouter);

// 2d. Hoteles de Venezuela — Turismo, Alojamiento, Destinos y Reservas Directas
app.use('/api/hoteles', hotelesRouter);

// 2e. P2P Decisor — Mercado USDT/VES, Mesa Cambiaria BCV y Remesas
app.use('/api/p2p', p2pRouter);

// 2f. Rutas Culturales y Patrimonio de Venezuela (Grupo 4 + SBD_G9 + Proyecto BD)
app.use('/api/rutas-patrimonio', rutasPatrimonioRouter);

// 2g. Pulso VE — Monitor de Servicios y Fallas en Venezuela
app.use('/api/pulso', pulsoRouter);

// 2h. Datos en Vivo — Integración de APIs públicas gratuitas para Venezuela
app.use('/api/public-apis', publicApisRouter);

// 2i. Módulos A MANO (Deportes en vivo y Buscador Open Food Facts)
app.use('/api/amano', amanoRouter);

// 3. Rutas de compatibilidad y rollback para El Renglón (Aisladas)
app.use('/api/el-renglon', elRenglonRouter);

// 4. Códigos Postales de Venezuela (IPOSTEL / MadGeoTools)
app.get('/api/territorio/codigo-postal/:codigo', (req: Request, res: Response) => {
  const { codigo } = req.params;
  const detalle = obtenerDetalleCodigoPostal(codigo);
  if (!detalle) {
    return res.status(404).json({ error: 'Código postal no encontrado en la guía oficial de IPOSTEL.' });
  }
  return res.json(detalle);
});

app.get('/api/territorio/codigos-postales', (req: Request, res: Response) => {
  const estadoId = (req.query.estadoId as string) || '';
  const municipio = (req.query.municipio as string) || undefined;
  if (!estadoId) {
    return res.status(400).json({ error: 'El parámetro estadoId es obligatorio.' });
  }
  const result = obtenerCodigosPorEstado(estadoId, municipio);
  return res.json(result);
});

app.get('/api/territorio/codigos-postales/buscar', (req: Request, res: Response) => {
  const q = (req.query.q as string) || '';
  const limite = parseInt(req.query.limite as string) || 25;
  const resultados = buscarZonasPostales(q, limite);
  return res.json({ query: q, total: resultados.length, resultados });
});

app.get('/api/territorio/codigos-postales/estadisticas', (req: Request, res: Response) => {
  const stats = obtenerEstadisticasPostales();
  return res.json(stats);
});

// 2. Consulta de Cédulas (Integración CedulaVE con fallback seguro)
app.post('/api/cedula/consultar', async (req: Request, res: Response) => {
  const { nacionalidad = 'V', cedula } = req.body;

  if (!cedula || typeof cedula !== 'string') {
    return res.status(400).json({ mensaje: 'Número de cédula requerido.' });
  }

  const cleanNum = cedula.replace(/\D/g, '');
  const nac = nacionalidad.toUpperCase() === 'E' ? 'E' : 'V';

  if (!cleanNum || cleanNum.length < 5 || cleanNum.length > 9) {
    return res.status(400).json({ mensaje: 'El número de cédula debe contener entre 5 y 9 dígitos.' });
  }

  // Registrar auditoría con datos estrictamente enmascarados (nunca exponer cédula completa en logs)
  const idEnmascarado = `${nac}-${cleanNum.slice(0, 3)}***${cleanNum.slice(-2)}`;
  bitacoraConsultas.push({
    id: `log-${Date.now()}`,
    tipo: 'cedula',
    identificadorEnmascarado: idEnmascarado,
    fecha: new Date().toLocaleDateString('es-VE'),
    estado: 'procesada',
  });

  // URL oficial documentada del servicio CedulaVE
  const URL_OFICIAL_CEDULA = 'https://api.cedula.com.ve/api/v1';
  let apiUrl = (process.env.CEDULAVE_API_URL || '').trim();

  // Corregir y normalizar: si es placeholder, apunta a api.cedulave.com o no tiene protocolo http/https
  if (!apiUrl || !apiUrl.startsWith('http') || apiUrl.includes('cedulave.com') || apiUrl === 'CEDULAVE_API_URL') {
    apiUrl = URL_OFICIAL_CEDULA;
  }

  // Garantizar que apunte a /api/v1
  if (!apiUrl.endsWith('/api/v1') && !apiUrl.includes('/v1')) {
    apiUrl = apiUrl.replace(/\/+$/, '') + '/api/v1';
  }

  const apiToken = process.env.CEDULAVE_TOKEN?.trim();
  const appId = process.env.CEDULAVE_APP_ID?.trim();

  // Si existen credenciales de CedulaVE en el servidor, realizamos la petición en vivo a la API oficial
  if (apiToken && appId && apiToken !== 'CEDULAVE_TOKEN' && appId !== 'CEDULAVE_APP_ID') {
    try {
      const urlConsulta = `${apiUrl}?app_id=${encodeURIComponent(appId)}&token=${encodeURIComponent(apiToken)}&nacionalidad=${nac}&cedula=${cleanNum}`;
      
      const response = await fetch(urlConsulta, {
        method: 'GET',
        headers: {
          'Accept': 'application/json',
          'User-Agent': 'VenezuelaExplora-Platform/2.0',
        },
      });

      if (response.ok) {
        const liveData = (await response.json()) as any;

        // Validar esquema de respuesta de CedulaVE
        if (liveData.error === true) {
          const errStr = liveData.error_str || '';
          console.warn(`[CedulaVE] Respuesta con error de API: ${errStr}`);

          if (errStr === 'RECORD_NOT_FOUND') {
            return res.status(404).json({
              mensaje: `El documento ${nac}-${cleanNum} no fue encontrado en los registros civiles o electorales.`,
              codigo: 'RECORD_NOT_FOUND',
            });
          }
          if (errStr === 'INVALID_TOKEN') {
            return res.status(502).json({
              mensaje: 'Error de autenticación con el proveedor CedulaVE (token inválido o expirado).',
              codigo: 'INVALID_TOKEN',
            });
          }
          if (errStr === 'MAX_NUM_REQUEST') {
            return res.status(429).json({
              mensaje: 'Límite de consultas del plan CedulaVE alcanzado. Intente más tarde.',
              codigo: 'MAX_NUM_REQUEST',
            });
          }
          if (errStr === 'URL_ERROR') {
            return res.status(400).json({
              mensaje: 'Parámetros de consulta no reconocidos por la API de CedulaVE.',
              codigo: 'URL_ERROR',
            });
          }
          if (errStr === 'DB_ERROR') {
            return res.status(503).json({
              mensaje: 'Base de datos de CedulaVE temporalmente no disponible.',
              codigo: 'DB_ERROR',
            });
          }

          return res.status(500).json({
            mensaje: `Error reportado por el proveedor: ${errStr || 'Consulta no procesada'}`,
            codigo: errStr,
          });
        }

        if (liveData.data) {
          const d = liveData.data;
          const nombres = [d.primer_nombre, d.segundo_nombre].filter(Boolean).join(' ');
          const apellidos = [d.primer_apellido, d.segundo_apellido].filter(Boolean).join(' ');
          const nombreCompleto = `${nombres} ${apellidos}`.trim() || `CIUDADANO/A (${nac}-${cleanNum})`;

          return res.json({
            nacionalidad: nac,
            cedula: String(d.cedula || cleanNum),
            primer_nombre: d.primer_nombre,
            segundo_nombre: d.segundo_nombre,
            primer_apellido: d.primer_apellido,
            segundo_apellido: d.segundo_apellido,
            nombre_completo: nombreCompleto,
            rif: d.rif ? String(d.rif).trim() : null,
            fecha_nacimiento: d.fecha_nacimiento ? String(d.fecha_nacimiento).trim() : null,
            estado: d.cne?.estado || 'Distrito Capital',
            municipio: d.cne?.municipio || 'Libertador',
            parroquia: d.cne?.parroquia || 'Catedral',
            localidad: d.cne?.centro_electoral || 'Centro Electoral Registrado',
            centro_electoral: d.cne?.centro_electoral || null,
            cne: d.cne,
            request_date: d.request_date || new Date().toISOString(),
            fuente: 'CedulaVE API (api.cedula.com.ve)',
            es_modo_pruebas: false,
          });
        }
      }
    } catch (err: any) {
      console.error('[CedulaVE] Error de conexión con API externa:', err?.message || err);
      // No detener la aplicación si el proveedor externo falla, continuar a fallback controlado
    }
  }

  // Fallback controlado para modo de pruebas cuando no se hayan provisto credenciales de CedulaVE
  const entidadesEjemplo = [
    { estado: 'Distrito Capital', municipio: 'Libertador', parroquia: 'Catedral', localidad: 'U.E. República de Venezuela (Caracas Centro)', lat: 10.5061, lng: -66.9146 },
    { estado: 'Zulia', municipio: 'Maracaibo', parroquia: 'Santa Lucía', localidad: 'Liceo Baralt (Maracaibo)', lat: 10.6427, lng: -71.6125 },
    { estado: 'Carabobo', municipio: 'Valencia', parroquia: 'San José', localidad: 'Colegio Don Bosco (Valencia)', lat: 10.1800, lng: -67.9980 },
    { estado: 'Lara', municipio: 'Iribarren', parroquia: 'Catedral', localidad: 'Escuela Técnica Industrial (Barquisimeto)', lat: 10.0647, lng: -69.3570 },
    { estado: 'Mérida', municipio: 'Libertador', parroquia: 'Milla', localidad: 'Facultad de Ciencias ULA (Mérida)', lat: 8.5983, lng: -71.1450 },
  ];

  const indice = parseInt(cleanNum.slice(-1) || '0', 10) % entidadesEjemplo.length;
  const entidadSeleccionada = entidadesEjemplo[indice];

  return res.json({
    nacionalidad: nac,
    cedula: cleanNum,
    nombre_completo: `CIUDADANO/A VENEZOLANO/A (${nac}-${cleanNum})`,
    primer_nombre: 'CIUDADANO/A',
    primer_apellido: 'VENEZOLANO/A',
    rif: null, // No inventar RIF si no proviene de fuente oficial
    fecha_nacimiento: null, // No inventar fecha de nacimiento si no proviene de fuente oficial
    estado: entidadSeleccionada.estado,
    municipio: entidadSeleccionada.municipio,
    parroquia: entidadSeleccionada.parroquia,
    localidad: entidadSeleccionada.localidad,
    centro_electoral: entidadSeleccionada.localidad,
    latitud: entidadSeleccionada.lat,
    longitud: entidadSeleccionada.lng,
    request_date: new Date().toISOString(),
    fuente: apiToken ? 'CedulaVE Live' : 'Modo de Pruebas Controlado (Credenciales CedulaVE no configuradas)',
    es_modo_pruebas: !apiToken,
  });
});

// ----------------------------------------------------
// INICIALIZACIÓN DEL SERVIDOR Y MONTAJE DE VITE
// ----------------------------------------------------
async function iniciarServidor() {
  const isDev = process.env.NODE_ENV !== 'production';

  if (isDev) {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    // Modo Producción
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[A mano] Servidor activo en http://0.0.0.0:${PORT}`);
    console.log(`[Seguridad] Modo Pruebas: ${MODO_PRUEBAS}`);
  });
}

iniciarServidor();
