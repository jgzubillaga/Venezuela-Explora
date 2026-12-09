/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Rutas públicas de referencia legal para el módulo RRHH — Venezuela Explora.
 *
 * ARQUITECTURA PRIVADA SIN INICIO DE SESIÓN:
 * Los expedientes laborales, recibos de nómina y configuraciones de empresa se almacenan
 * exclusivamente en el navegador del usuario (IndexedDB / localStorage) para garantizar
 * aislamiento total entre usuarios sin requerir login ni exponer datos personales en el servidor.
 *
 * Este router expone únicamente el catálogo público de referencia del marco legal venezolano.
 */

import { Router, Request, Response } from 'express';
import {
  FERIADOS_VENEZUELA_2026,
  MARCO_LEGAL_VENEZUELA,
  PARAMETROS_LEGALES_INICIALES,
} from '../../src/rrhh/legalFramework';

export const rrhhRouter = Router();

rrhhRouter.get('/marco-legal', (_req: Request, res: Response) => {
  return res.json({
    almacenamiento_privado: 'navegador_local_indexeddb',
    marco_legal: MARCO_LEGAL_VENEZUELA,
    parametros_referencia: PARAMETROS_LEGALES_INICIALES,
    feriados_referencia: FERIADOS_VENEZUELA_2026,
  });
});
