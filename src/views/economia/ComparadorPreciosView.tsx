/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { Producto, PrecioReportado, dataService } from '../../services/dataService';
import { TasaCambio, getRate, convertirUsdABs, convertirBsAUsd, formatearMoneda } from '../../services/rateService';
import { buscarProducto, esCodigoVenezolano, normalizarCodigoBarras } from '../../services/productService';
import { ScannerController } from '../../services/scannerService';
import { FichaProducto } from '../../components/FichaProducto';
import { ModalCrearProducto } from '../../components/ModalCrearProducto';
import {
  AMANO_BTN_PRIMARY,
  AMANO_CARD_CLASS,
  AMANO_INPUT_CLASS,
  AMANO_SUBCARD_CLASS,
  EmptyState,
  FeedbackNotice,
} from '../../components/ui/DesignSystem';
import {
  IconAlimentos,
  IconBuscar,
  IconCalendarioOrg,
  IconCamara,
  IconCerrar,
  IconEscaner,
  IconEscudo,
  IconFlechaDerecha,
  IconInfo,
  IconMas,
  IconMercados,
  IconTasasBcv,
  IconUbicacion,
} from '../../components/brand/AManoIcons';

interface ComparadorPreciosViewProps {
  seccionInicial?: 'escaner' | 'comparar' | 'catalogo';
}

export const ComparadorPreciosView: React.FC<ComparadorPreciosViewProps> = ({
  seccionInicial = 'escaner',
}) => {
  const [subpestana, setSubpestana] = useState<'escaner' | 'comparar' | 'catalogo'>(seccionInicial);
  const [tasa, setTasa] = useState<TasaCambio>({
    tasaBsPorUsd: 901.62,
    ultimaActualizacion: new Date().toISOString(),
    fuente: 'Banco Central de Venezuela (BCV)',
    esManual: false,
  });

  const [codigoManual, setCodigoManual] = useState('');
  const [buscando, setBuscando] = useState(false);
  const [escaneandoCamara, setEscaneandoCamara] = useState(false);
  const [errorCamara, setErrorCamara] = useState<string | null>(null);
  const [errorBusqueda, setErrorBusqueda] = useState<string | null>(null);
  const [motorCamara, setMotorCamara] = useState<string | null>(null);

  const [productoActivo, setProductoActivo] = useState<Producto | null>(null);
  const [modalCrearAbierto, setModalCrearAbierto] = useState(false);
  const [codigoParaCrear, setCodigoParaCrear] = useState('');

  const [preciosTotales, setPreciosTotales] = useState<Array<PrecioReportado & { producto?: Producto }>>([]);
  const [filtroCiudad, setFiltroCiudad] = useState<string>('todas');
  const [filtroTienda, setFiltroTienda] = useState<string>('');

  const [catalogo, setCatalogo] = useState<Producto[]>([]);
  const [conteoPrecios, setConteoPrecios] = useState<Record<string, number>>({});
  const [filtroBusquedaCatalogo, setFiltroBusquedaCatalogo] = useState('');

  const scannerRef = useRef<ScannerController | null>(null);

  useEffect(() => {
    const sincronizarSeccion = () => {
      const hash = window.location.hash;
      if (hash.includes('seccion=')) {
        const query = hash.split('?')[1];
        if (query) {
          const params = new URLSearchParams(query);
          const sec = params.get('seccion') as 'escaner' | 'comparar' | 'catalogo';
          if (['escaner', 'comparar', 'catalogo'].includes(sec)) {
            setSubpestana(sec);
            setProductoActivo(null);
          }
        }
      }
    };

    sincronizarSeccion();
    window.addEventListener('hashchange', sincronizarSeccion);
    return () => window.removeEventListener('hashchange', sincronizarSeccion);
  }, []);

  useEffect(() => {
    if (seccionInicial && ['escaner', 'comparar', 'catalogo'].includes(seccionInicial)) {
      setSubpestana(seccionInicial);
      setProductoActivo(null);
    }
  }, [seccionInicial]);

  useEffect(() => {
    getRate().then(setTasa);
    cargarCatalogo();
    cargarPreciosGenerales();

    return () => {
      if (scannerRef.current) {
        scannerRef.current.detener();
      }
    };
  }, []);

  const cargarCatalogo = async () => {
    const prods = await dataService.listarProductos();
    setCatalogo(prods);

    const conteos: Record<string, number> = {};
    for (const p of prods) {
      const precios = await dataService.obtenerPrecios(p.codigo);
      conteos[p.codigo] = precios.length;
    }
    setConteoPrecios(conteos);
  };

  const cargarPreciosGenerales = async () => {
    try {
      const prods = await dataService.listarProductos();
      const todosPrecios: Array<PrecioReportado & { producto?: Producto }> = [];

      for (const p of prods) {
        const precios = await dataService.obtenerPrecios(p.codigo);
        precios.forEach((pr) => {
          todosPrecios.push({
            ...pr,
            producto: p,
          });
        });
      }

      todosPrecios.sort((a, b) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime());
      setPreciosTotales(todosPrecios);
    } catch {
      // Continuar con lista previa
    }
  };

  const iniciarCamara = async () => {
    setErrorCamara(null);
    setEscaneandoCamara(true);

    setTimeout(async () => {
      try {
        const controller = new ScannerController();
        scannerRef.current = controller;

        const motor = await controller.iniciar(
          'comparador-scanner-viewport',
          (codigoDetectado) => {
            detenerCamara();
            procesarCodigo(codigoDetectado);
          },
          (err) => {
            setErrorCamara(err.message);
          }
        );

        setMotorCamara(motor);
      } catch (err: any) {
        setErrorCamara(
          err?.name === 'NotAllowedError'
            ? 'Permiso de cámara denegado. Por favor autoriza el acceso a la cámara en tu navegador.'
            : err?.message || 'No fue posible acceder a la cámara del dispositivo.'
        );
        setEscaneandoCamara(false);
      }
    }, 150);
  };

  const detenerCamara = async () => {
    if (scannerRef.current) {
      await scannerRef.current.detener();
      scannerRef.current = null;
    }
    setEscaneandoCamara(false);
  };

  const procesarCodigo = async (codigoRaw: string) => {
    const limpio = normalizarCodigoBarras(codigoRaw);
    if (!limpio) return;

    setBuscando(true);
    setErrorBusqueda(null);

    try {
      const res = await buscarProducto(limpio);
      if (res.encontrado && res.producto) {
        setProductoActivo(res.producto);
        setSubpestana('escaner');
      } else {
        setCodigoParaCrear(limpio);
        setModalCrearAbierto(true);
      }
    } catch (err: any) {
      setErrorBusqueda(err?.message || 'Error durante la búsqueda del producto.');
    } finally {
      setBuscando(false);
    }
  };

  const handleBuscarManual = (e: React.FormEvent) => {
    e.preventDefault();
    if (!codigoManual.trim()) return;
    procesarCodigo(codigoManual);
  };

  const catalogoFiltrado = catalogo.filter((p) => {
    const q = filtroBusquedaCatalogo.toLowerCase().trim();
    if (!q) return true;
    return (
      p.nombre.toLowerCase().includes(q) ||
      (p.marca && p.marca.toLowerCase().includes(q)) ||
      p.codigo.includes(q)
    );
  });

  const preciosComparativaFiltrados = preciosTotales.filter((pr) => {
    if (filtroCiudad !== 'todas' && pr.ciudad.toLowerCase() !== filtroCiudad.toLowerCase()) {
      return false;
    }
    if (filtroTienda.trim()) {
      const q = filtroTienda.toLowerCase().trim();
      const coincideTienda = pr.tienda.toLowerCase().includes(q);
      const coincideProd = pr.producto?.nombre.toLowerCase().includes(q);
      if (!coincideTienda && !coincideProd) return false;
    }
    return true;
  });

  return (
    <div className="space-y-6">
      {/* 1. ENCABEZADO */}
      <div className={`${AMANO_CARD_CLASS} p-5`}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-black text-[#1456A0] dark:text-[#63A4FF] uppercase tracking-wider mb-1">
              <span className="w-2.5 h-2.5 rounded-full bg-[#1456A0] dark:bg-[#63A4FF]" />
              <span>Economía y Finanzas</span>
              <span className="opacity-40">·</span>
              <span className="text-[#1456A0] dark:text-[#63A4FF] font-bold">Precios Comunitarios Reales</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-black text-[#102A43] dark:text-[#F5F7FA]">
              Comparador de Precios y Escáner
            </h2>
            <p className="text-xs text-[#334E68] dark:text-[#CBD5E1] mt-1 max-w-2xl leading-relaxed">
              Consulta productos y compara precios reportados por la comunidad en comercios de toda Venezuela mediante la cámara o ingresando el código de barras.
            </p>
          </div>

          <div className={`${AMANO_SUBCARD_CLASS} p-3 flex items-center gap-3 self-start sm:self-auto shrink-0`}>
            <div className="p-2 rounded-lg bg-[#1456A0]/12 dark:bg-[#3979C9]/22 text-[#1456A0] dark:text-[#63A4FF]">
              <IconTasasBcv className="w-4 h-4" />
            </div>
            <div className="text-right tabular-nums">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#627D98] dark:text-[#8EA4BE] block">
                Tasa BCV Referencial
              </span>
              <span className="text-sm font-black text-[#102A43] dark:text-[#F5F7FA]">
                1 USD = {formatearMoneda(tasa.tasaBsPorUsd, 'Bs')}
              </span>
            </div>
          </div>
        </div>

        {/* 2. NAVEGACIÓN INTERNA */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 border-t border-[#E2E7EE] dark:border-[#233854] pt-4 mt-4">
          <button
            type="button"
            onClick={() => {
              setSubpestana('escaner');
              setProductoActivo(null);
              window.location.hash = '#economia?tab=comparador&seccion=escaner';
            }}
            className={`min-h-[46px] px-3.5 py-2.5 rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 ${
              subpestana === 'escaner'
                ? 'bg-[#1456A0] dark:bg-[#3979C9] text-white shadow-xs amano-icon-on-accent'
                : 'bg-[#F1F3F6] dark:bg-[#0D1726] text-[#334E68] dark:text-[#CBD5E1] border border-[#E2E7EE] dark:border-[#233854] hover:border-[#1456A0] dark:hover:border-[#63A4FF]'
            }`}
          >
            <IconEscaner className="w-4 h-4" />
            <span>Escanear producto</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setSubpestana('comparar');
              setProductoActivo(null);
              cargarPreciosGenerales();
              window.location.hash = '#economia?tab=comparador&seccion=comparar';
            }}
            className={`min-h-[46px] px-3.5 py-2.5 rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 ${
              subpestana === 'comparar'
                ? 'bg-[#1456A0] dark:bg-[#3979C9] text-white shadow-xs amano-icon-on-accent'
                : 'bg-[#F1F3F6] dark:bg-[#0D1726] text-[#334E68] dark:text-[#CBD5E1] border border-[#E2E7EE] dark:border-[#233854] hover:border-[#1456A0] dark:hover:border-[#63A4FF]'
            }`}
          >
            <IconMercados className="w-4 h-4" />
            <span>Comparar precios</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setSubpestana('catalogo');
              setProductoActivo(null);
              cargarCatalogo();
              window.location.hash = '#economia?tab=comparador&seccion=catalogo';
            }}
            className={`min-h-[46px] px-3.5 py-2.5 rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 ${
              subpestana === 'catalogo'
                ? 'bg-[#1456A0] dark:bg-[#3979C9] text-white shadow-xs amano-icon-on-accent'
                : 'bg-[#F1F3F6] dark:bg-[#0D1726] text-[#334E68] dark:text-[#CBD5E1] border border-[#E2E7EE] dark:border-[#233854] hover:border-[#1456A0] dark:hover:border-[#63A4FF]'
            }`}
          >
            <IconAlimentos className="w-4 h-4" />
            <span>Catálogo de productos</span>
          </button>
        </div>
      </div>

      {/* 3. ESCANEAR PRODUCTO */}
      {subpestana === 'escaner' && (
        <div className="space-y-4">
          {productoActivo ? (
            <FichaProducto
              producto={productoActivo}
              tasa={tasa}
              onVolver={() => setProductoActivo(null)}
            />
          ) : (
            <div className="space-y-4">
              <div className="p-4 rounded-2xl bg-[#1456A0]/8 dark:bg-[#3979C9]/18 border border-[#1456A0]/25 dark:border-[#3979C9]/40 text-xs text-[#102A43] dark:text-[#F5F7FA] flex items-start gap-3">
                <IconInfo className="w-5 h-5 shrink-0 mt-0.5 text-[#1456A0] dark:text-[#63A4FF]" />
                <div className="space-y-1">
                  <p className="font-black">Información de permisos y funcionamiento</p>
                  <p className="text-[11px] leading-relaxed text-[#334E68] dark:text-[#CBD5E1]">
                    Para usar el escaneo por cámara, autoriza el permiso de video cuando el navegador lo solicite (requiere conexión HTTPS). Si tu dispositivo no cuenta con cámara o prefieres ingresar el código manualmente, utiliza el campo inferior.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Cámara */}
                <div className={`${AMANO_CARD_CLASS} p-6 flex flex-col justify-between space-y-4`}>
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-black uppercase tracking-wider text-[#1456A0] dark:text-[#63A4FF] bg-[#1456A0]/10 dark:bg-[#3979C9]/20 px-2.5 py-0.5 rounded-lg">
                        EAN-13 · EAN-8 · UPC-A
                      </span>
                      <span className="text-xs text-[#627D98] dark:text-[#8EA4BE]">BarcodeDetector + html5-qrcode</span>
                    </div>
                    <h3 className="font-black text-lg text-[#102A43] dark:text-[#F5F7FA] leading-snug">
                      Escanear con Cámara
                    </h3>
                    <p className="text-xs text-[#334E68] dark:text-[#CBD5E1] leading-relaxed">
                      Apunta hacia el código de barras del empaque para consultar la base comunitaria y Open Food Facts.
                    </p>
                  </div>

                  <div className="space-y-2">
                    <button
                      type="button"
                      onClick={iniciarCamara}
                      disabled={escaneandoCamara || buscando}
                      className="w-full min-h-[54px] py-3.5 px-6 rounded-2xl bg-[#1456A0] dark:bg-[#3979C9] hover:opacity-92 text-white amano-icon-on-accent font-black text-sm shadow-sm active:scale-98 transition flex items-center justify-center gap-2.5 disabled:opacity-50"
                    >
                      <IconCamara className="w-5 h-5" />
                      <span>Escanear producto</span>
                    </button>

                    {errorCamara && <FeedbackNotice tipo="alerta" texto={errorCamara} />}
                  </div>
                </div>

                {/* Manual */}
                <div className={`${AMANO_CARD_CLASS} p-6 flex flex-col justify-between space-y-4`}>
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-black uppercase tracking-wider text-[#627D98] dark:text-[#8EA4BE] bg-[#F1F3F6] dark:bg-[#1B2F4A] px-2.5 py-0.5 rounded-lg">
                        Alternativa Manual
                      </span>
                      <span className="text-xs text-[#627D98] dark:text-[#8EA4BE]">Sin cámara requerida</span>
                    </div>
                    <h3 className="font-black text-lg text-[#102A43] dark:text-[#F5F7FA] leading-snug">
                      Introducir código a mano
                    </h3>
                    <p className="text-xs text-[#334E68] dark:text-[#CBD5E1] leading-relaxed">
                      Escribe los números impresos debajo de las barras (admite códigos venezolanos con prefijo 759).
                    </p>
                  </div>

                  <form onSubmit={handleBuscarManual} className="space-y-2">
                    <div className="flex gap-2">
                      <div className="relative flex-1">
                        <input
                          type="text"
                          inputMode="numeric"
                          value={codigoManual}
                          onChange={(e) => {
                            setCodigoManual(e.target.value);
                            setErrorBusqueda(null);
                          }}
                          placeholder="Ej: 7591011000045"
                          className={`${AMANO_INPUT_CLASS} font-bold tabular-nums pr-8`}
                        />
                        {codigoManual && (
                          <button
                            type="button"
                            onClick={() => setCodigoManual('')}
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#627D98] dark:text-[#8EA4BE] hover:text-[#102A43] dark:hover:text-[#F5F7FA] text-xs font-bold"
                          >
                            ✕
                          </button>
                        )}
                      </div>

                      <button type="submit" disabled={buscando || !codigoManual.trim()} className={AMANO_BTN_PRIMARY}>
                        <IconBuscar className="w-4 h-4" />
                        <span>{buscando ? 'Buscando...' : 'Buscar'}</span>
                      </button>
                    </div>

                    {errorBusqueda && (
                      <p className="text-xs text-[#D7263D] dark:text-[#E34A59] font-bold">{errorBusqueda}</p>
                    )}
                  </form>
                </div>

                {/* Prueba rápida 759 */}
                <div className={`md:col-span-2 ${AMANO_SUBCARD_CLASS} p-4 space-y-2`}>
                  <div className="flex items-center justify-between text-xs font-bold text-[#102A43] dark:text-[#F5F7FA]">
                    <span>Códigos de prueba inmediata (Prefijo GS1 Venezuela 759):</span>
                    <span className="text-[10px] text-[#627D98] dark:text-[#8EA4BE]">Toca para consultar</span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    {[
                      { nombre: 'Harina P.A.N. 1 kg', codigo: '7591011000045', marca: 'P.A.N.' },
                      { nombre: 'Arroz Primor 1 kg', codigo: '7591031000124', marca: 'Primor' },
                      { nombre: 'Café Fama 500 g', codigo: '7591008000218', marca: 'Fama de América' },
                    ].map((p) => (
                      <button
                        type="button"
                        key={p.codigo}
                        onClick={() => {
                          setCodigoManual(p.codigo);
                          procesarCodigo(p.codigo);
                        }}
                        className="p-3 rounded-xl bg-white dark:bg-[#14243A] border border-[#E2E7EE] dark:border-[#233854] hover:border-[#1456A0] dark:hover:border-[#63A4FF] text-left transition shadow-2xs group flex items-center justify-between"
                      >
                        <div>
                          <span className="text-[10px] font-black text-[#1456A0] dark:text-[#63A4FF] uppercase block">
                            {p.marca}
                          </span>
                          <span className="text-xs font-black text-[#102A43] dark:text-[#F5F7FA]">
                            {p.nombre}
                          </span>
                        </div>
                        <IconFlechaDerecha className="w-4 h-4 text-[#627D98] dark:text-[#8EA4BE] group-hover:translate-x-0.5 transition shrink-0 ml-2" />
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Visor de Cámara */}
          {escaneandoCamara && (
            <div className="fixed inset-0 z-50 bg-[#0D1726]/95 flex flex-col items-center justify-between p-4">
              <div className="w-full max-w-md flex items-center justify-between text-white pt-2">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#F5C928] animate-pulse" />
                  <span className="text-xs font-bold">
                    Cámara activa {motorCamara ? `(${motorCamara})` : ''}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={detenerCamara}
                  className="p-2 rounded-full bg-white/15 hover:bg-white/25 text-white amano-icon-on-accent transition"
                  aria-label="Cerrar escáner"
                >
                  <IconCerrar className="w-6 h-6" />
                </button>
              </div>

              <div className="relative w-full max-w-xs aspect-square rounded-3xl overflow-hidden border-2 border-[#F5C928]/60 shadow-2xl flex items-center justify-center">
                <div id="comparador-scanner-viewport" className="w-full h-full bg-black" />
                <div className="absolute inset-4 pointer-events-none border-2 border-[#F5C928] rounded-2xl flex items-center justify-center">
                  <div className="w-full h-0.5 bg-[#F5C928] animate-pulse" />
                </div>
              </div>

              <div className="w-full max-w-md pb-6 text-center space-y-2">
                <p className="text-xs text-white/90 font-medium">
                  Centra el código de barras dentro del recuadro
                </p>
                <button
                  type="button"
                  onClick={detenerCamara}
                  className="px-6 py-2.5 rounded-xl bg-white/15 text-white text-xs font-bold hover:bg-white/25 transition"
                >
                  Cancelar y escribir a mano
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 4. COMPARAR PRECIOS */}
      {subpestana === 'comparar' && (
        <div className="space-y-4">
          <div className={`${AMANO_CARD_CLASS} p-4 space-y-3`}>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex-1 relative">
                <IconBuscar className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#627D98] dark:text-[#8EA4BE]" />
                <input
                  type="text"
                  value={filtroTienda}
                  onChange={(e) => setFiltroTienda(e.target.value)}
                  placeholder="Filtrar por comercio o rubro (ej. Plaza's, Gama, Harina)..."
                  className={`${AMANO_INPUT_CLASS} pl-10`}
                />
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <IconUbicacion className="w-4 h-4 text-[#627D98] dark:text-[#8EA4BE]" />
                <select
                  value={filtroCiudad}
                  onChange={(e) => setFiltroCiudad(e.target.value)}
                  className={`${AMANO_INPUT_CLASS} w-auto font-bold`}
                >
                  <option value="todas">Todas las ciudades</option>
                  <option value="Caracas">Caracas</option>
                  <option value="Valencia">Valencia</option>
                  <option value="Maracaibo">Maracaibo</option>
                  <option value="Barquisimeto">Barquisimeto</option>
                </select>
              </div>
            </div>

            <div className="flex items-center justify-between text-[11px] text-[#627D98] dark:text-[#8EA4BE] pt-2 border-t border-[#E2E7EE] dark:border-[#233854]">
              <span>
                Mostrando <strong className="text-[#102A43] dark:text-[#F5F7FA]">{preciosComparativaFiltrados.length}</strong> precios reportados por la comunidad
              </span>
              <span className="tabular-nums text-[#1456A0] dark:text-[#63A4FF] font-bold">
                Tasa activa: {formatearMoneda(tasa.tasaBsPorUsd, 'Bs')}
              </span>
            </div>
          </div>

          {preciosComparativaFiltrados.length === 0 ? (
            <EmptyState
              titulo="No se encontraron precios para los filtros seleccionados"
              descripcion="Prueba cambiando la ciudad o el comercio buscado."
              icono={IconMercados}
              etiquetaAccion="Ver todos"
              onAccion={() => {
                setFiltroCiudad('todas');
                setFiltroTienda('');
              }}
              compacto
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {preciosComparativaFiltrados.map((item) => {
                const ahora = Date.now();
                const fechaMs = new Date(item.fecha).getTime();
                const diasTranscurridos = Math.floor((ahora - fechaMs) / (24 * 60 * 60 * 1000));
                const esDesactualizado = diasTranscurridos > 30;

                const precioUsd = item.moneda === 'USD' ? item.precio : convertirBsAUsd(item.precio, tasa.tasaBsPorUsd);
                const precioBs = item.moneda === 'Bs' ? item.precio : convertirUsdABs(item.precio, tasa.tasaBsPorUsd);

                return (
                  <div
                    key={item.id}
                    className={`${AMANO_CARD_CLASS} p-4 hover:border-[#1456A0] dark:hover:border-[#63A4FF] transition space-y-2.5 flex flex-col justify-between`}
                  >
                    <div className="space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-black text-xs text-[#102A43] dark:text-[#F5F7FA] truncate">
                          {item.tienda}
                        </span>
                        <span className="text-[10px] text-[#627D98] dark:text-[#8EA4BE] flex items-center gap-0.5 shrink-0">
                          <IconUbicacion className="w-3 h-3" />
                          <span>{item.ciudad}</span>
                        </span>
                      </div>

                      {item.producto && (
                        <button
                          type="button"
                          onClick={() => {
                            setProductoActivo(item.producto || null);
                            setSubpestana('escaner');
                          }}
                          className="text-left text-xs font-black text-[#1456A0] dark:text-[#63A4FF] hover:underline block truncate"
                        >
                          {item.producto.nombre}
                        </button>
                      )}

                      <div className="flex items-center gap-2 text-[10px] text-[#627D98] dark:text-[#8EA4BE]">
                        <IconCalendarioOrg className="w-3 h-3" />
                        <span>
                          {diasTranscurridos === 0
                            ? 'Reportado hoy'
                            : diasTranscurridos === 1
                            ? 'Reportado ayer'
                            : `Hace ${diasTranscurridos} días`}
                        </span>
                        {esDesactualizado && (
                          <span className="text-[#102A43] dark:text-[#F5C928] bg-[#F5C928]/22 dark:bg-[#F5C928]/16 px-1.5 py-0.5 rounded font-bold">
                            Posiblemente desactualizado
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="pt-2 border-t border-[#E2E7EE] dark:border-[#233854] flex items-baseline justify-between">
                      <span className="text-[10px] text-[#627D98] dark:text-[#8EA4BE]">Reportado en {item.moneda}</span>
                      <div className="text-right tabular-nums">
                        <span className="font-black text-base text-[#1456A0] dark:text-[#63A4FF] block">
                          {formatearMoneda(precioUsd, 'USD')}
                        </span>
                        <span className="text-xs font-medium text-[#334E68] dark:text-[#CBD5E1] block">
                          ≈ {formatearMoneda(precioBs, 'Bs')}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <div className={`${AMANO_SUBCARD_CLASS} p-4 text-xs space-y-2`}>
            <div className="flex items-center gap-2 text-[#102A43] dark:text-[#F5F7FA] font-black">
              <IconEscudo className="w-4 h-4" />
              <span>Transparencia Técnica y Cero Scraping No Autorizado</span>
            </div>
            <p className="text-[11px] text-[#334E68] dark:text-[#CBD5E1] leading-relaxed">
              Las cadenas comerciales en Venezuela no disponen de APIs abiertas para extracción automatizada. A mano aplica el modelo colaborativo: los precios provienen de reportes reales de ciudadanos.
            </p>
          </div>
        </div>
      )}

      {/* 5. CATÁLOGO DE PRODUCTOS */}
      {subpestana === 'catalogo' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1">
              <IconBuscar className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#627D98] dark:text-[#8EA4BE]" />
              <input
                type="text"
                value={filtroBusquedaCatalogo}
                onChange={(e) => setFiltroBusquedaCatalogo(e.target.value)}
                placeholder="Buscar por nombre, marca o código..."
                className={`${AMANO_INPUT_CLASS} pl-10`}
              />
            </div>

            <button
              type="button"
              onClick={() => {
                setCodigoParaCrear('');
                setModalCrearAbierto(true);
              }}
              className={AMANO_BTN_PRIMARY}
            >
              <IconMas className="w-4 h-4" />
              <span>Registrar producto nuevo</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {catalogoFiltrado.map((prod) => {
              const numPrecios = conteoPrecios[prod.codigo] || 0;
              const esVzla = esCodigoVenezolano(prod.codigo);

              return (
                <button
                  type="button"
                  key={prod.codigo}
                  onClick={() => {
                    setProductoActivo(prod);
                    setSubpestana('escaner');
                  }}
                  className={`${AMANO_CARD_CLASS} p-4 hover:border-[#1456A0] dark:hover:border-[#63A4FF] transition text-left flex items-start justify-between gap-3 group`}
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2">
                      {prod.marca && (
                        <span className="text-[10px] font-black uppercase tracking-wider text-[#1456A0] dark:text-[#63A4FF] truncate">
                          {prod.marca}
                        </span>
                      )}
                      {esVzla && (
                        <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-[#F5C928]/25 text-[#102A43] dark:text-[#F5C928] shrink-0">
                          759 VE
                        </span>
                      )}
                    </div>

                    <h4 className="font-black text-xs text-[#102A43] dark:text-[#F5F7FA] group-hover:text-[#1456A0] dark:group-hover:text-[#63A4FF] truncate">
                      {prod.nombre}
                    </h4>

                    {prod.cantidad && (
                      <p className="text-[11px] text-[#627D98] dark:text-[#8EA4BE]">Contenido: {prod.cantidad}</p>
                    )}

                    <div className="flex items-center gap-2 text-[10px] text-[#627D98] dark:text-[#8EA4BE] pt-1 tabular-nums">
                      <span>{prod.codigo}</span>
                      <span>·</span>
                      <span className="font-bold text-[#1456A0] dark:text-[#63A4FF] flex items-center gap-0.5">
                        <IconMercados className="w-3 h-3" />
                        <span>{numPrecios} {numPrecios === 1 ? 'precio' : 'precios'}</span>
                      </span>
                    </div>
                  </div>

                  <IconFlechaDerecha className="w-4 h-4 text-[#627D98] dark:text-[#8EA4BE] group-hover:translate-x-0.5 transition shrink-0 mt-1" />
                </button>
              );
            })}
          </div>
        </div>
      )}

      {modalCrearAbierto && (
        <ModalCrearProducto
          codigoInicial={codigoParaCrear}
          onCerrar={() => setModalCrearAbierto(false)}
          onProductoCreado={(nuevo) => {
            setModalCrearAbierto(false);
            setProductoActivo(nuevo);
            setSubpestana('escaner');
            cargarCatalogo();
          }}
        />
      )}
    </div>
  );
};
