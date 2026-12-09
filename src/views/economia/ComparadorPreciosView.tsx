/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * Comparador de Precios y Escáner Colaborativo de Venezuela Explora.
 * Presenta 3 opciones claramente diferenciadas:
 * 1. Escanear producto (cámara con BarcodeDetector/html5-qrcode y entrada manual).
 * 2. Comparar precios (precios comunitarios en USD y Bs, mejor precio reciente y alertas).
 * 3. Catálogo de productos (directorio de rubros registrados).
 */

import React, { useState, useEffect, useRef } from 'react';
import {
  TrendingUp,
  Camera,
  Barcode,
  ScanBarcode,
  Search,
  Plus,
  Store,
  MapPin,
  Calendar,
  AlertTriangle,
  Award,
  ShieldCheck,
  Info,
  DollarSign,
  Package,
  Layers,
  Sparkles,
  ArrowRight,
  ExternalLink,
  CheckCircle2,
  Filter,
  Check,
  Video,
  X,
  Zap,
} from 'lucide-react';
import { Producto, PrecioReportado, dataService } from '../../services/dataService';
import { TasaCambio, getRate, convertirUsdABs, convertirBsAUsd, formatearMoneda } from '../../services/rateService';
import { buscarProducto, esCodigoVenezolano, normalizarCodigoBarras } from '../../services/productService';
import { ScannerController } from '../../services/scannerService';
import { FichaProducto } from '../../components/FichaProducto';
import { ModalCrearProducto } from '../../components/ModalCrearProducto';
import { ModalReportarPrecio } from '../../components/ModalReportarPrecio';

interface ComparadorPreciosViewProps {
  seccionInicial?: 'escaner' | 'comparar' | 'catalogo';
}

export const ComparadorPreciosView: React.FC<ComparadorPreciosViewProps> = ({
  seccionInicial = 'escaner',
}) => {
  // Las tres opciones claramente diferenciadas (el escáner es la primera opción y pantalla inicial)
  const [subpestana, setSubpestana] = useState<'escaner' | 'comparar' | 'catalogo'>(seccionInicial);
  const [tasa, setTasa] = useState<TasaCambio>({
    tasaBsPorUsd: 901.62,
    ultimaActualizacion: new Date().toISOString(),
    fuente: 'Banco Central de Venezuela (BCV)',
    esManual: false,
  });

  // Estado del Escáner y Búsqueda
  const [codigoManual, setCodigoManual] = useState('');
  const [buscando, setBuscando] = useState(false);
  const [escaneandoCamara, setEscaneandoCamara] = useState(false);
  const [errorCamara, setErrorCamara] = useState<string | null>(null);
  const [errorBusqueda, setErrorBusqueda] = useState<string | null>(null);
  const [motorCamara, setMotorCamara] = useState<string | null>(null);

  // Producto Activo / Ficha
  const [productoActivo, setProductoActivo] = useState<Producto | null>(null);
  const [modalCrearAbierto, setModalCrearAbierto] = useState(false);
  const [codigoParaCrear, setCodigoParaCrear] = useState('');

  // Comparativa de Precios
  const [preciosTotales, setPreciosTotales] = useState<Array<PrecioReportado & { producto?: Producto }>>([]);
  const [filtroCiudad, setFiltroCiudad] = useState<string>('todas');
  const [filtroTienda, setFiltroTienda] = useState<string>('');
  const [modalReportarAbierto, setModalReportarAbierto] = useState(false);
  const [productoParaReportar, setProductoParaReportar] = useState<Producto | null>(null);

  // Catálogo Comunitario
  const [catalogo, setCatalogo] = useState<Producto[]>([]);
  const [conteoPrecios, setConteoPrecios] = useState<Record<string, number>>({});
  const [filtroBusquedaCatalogo, setFiltroBusquedaCatalogo] = useState('');
  const [cargandoCatalogo, setCargandoCatalogo] = useState(false);

  // Auditoría Técnica de Comercios
  const [comerciosEvaluados, setComerciosEvaluados] = useState<any[]>([]);

  const scannerRef = useRef<ScannerController | null>(null);

  // Sincronización con el parámetro de URL (#economia?tab=comparador&seccion=...)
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

  // Sincronizar cuando cambia la prop seccionInicial
  useEffect(() => {
    if (seccionInicial && ['escaner', 'comparar', 'catalogo'].includes(seccionInicial)) {
      setSubpestana(seccionInicial);
      setProductoActivo(null);
    }
  }, [seccionInicial]);

  // Cargar tasa BCV y datos iniciales
  useEffect(() => {
    getRate().then(setTasa);
    cargarCatalogo();
    cargarPreciosGenerales();

    fetch('/api/servicios/comparador')
      .then((r) => r.json())
      .then((data) => {
        if (data.comerciosEvaluados) {
          setComerciosEvaluados(data.comerciosEvaluados);
        }
      })
      .catch(() => {});

    return () => {
      if (scannerRef.current) {
        scannerRef.current.detener();
      }
    };
  }, []);

  const cargarCatalogo = async () => {
    setCargandoCatalogo(true);
    try {
      const prods = await dataService.listarProductos();
      setCatalogo(prods);

      const conteos: Record<string, number> = {};
      for (const p of prods) {
        const precios = await dataService.obtenerPrecios(p.codigo);
        conteos[p.codigo] = precios.length;
      }
      setConteoPrecios(conteos);
    } finally {
      setCargandoCatalogo(false);
    }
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

      // Ordenar por fecha más reciente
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
      {/* 1. ENCABEZADO INSTITUCIONAL */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold text-[#00277A] uppercase tracking-wider mb-1">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
              <span>Economía y Finanzas</span>
              <span className="text-slate-300">·</span>
              <span className="text-emerald-700 font-semibold">Precios Comunitarios Reales</span>
            </div>
            <h2 className="font-marmelad text-2xl sm:text-3xl font-bold text-[#00277A]">
              Comparador de Precios y Escáner
            </h2>
            <p className="text-xs text-slate-500 mt-1 max-w-2xl leading-relaxed">
              Consulta productos y compara precios reportados por la comunidad en comercios de toda Venezuela mediante la cámara o ingresando el código de barras.
            </p>
          </div>

          {/* Widget de Tasa BCV Referencial */}
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center gap-3 self-start sm:self-auto shrink-0 shadow-2xs">
            <div className="p-2 rounded-lg bg-blue-50 text-[#00277A]">
              <DollarSign className="w-4 h-4" />
            </div>
            <div className="text-right">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
                Tasa BCV Referencial
              </span>
              <span className="font-mono text-sm font-bold text-slate-900">
                1 USD = {formatearMoneda(tasa.tasaBsPorUsd, 'Bs')}
              </span>
            </div>
          </div>
        </div>

        {/* 2. NAVEGACIÓN INTERNA: TRES BOTONES DE NAVEGACIÓN CLAROS */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 border-t border-slate-100 pt-4 mt-4">
          {/* Opción 1: Escanear producto (Pantalla inicial y predeterminada) */}
          <button
            onClick={() => {
              setSubpestana('escaner');
              setProductoActivo(null);
              window.location.hash = '#economia?tab=comparador&seccion=escaner';
            }}
            className={`min-h-[46px] px-3.5 py-2.5 rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 ${
              subpestana === 'escaner'
                ? 'bg-[#00277A] text-white shadow-xs ring-2 ring-[#00277A]/20'
                : 'bg-slate-50 text-slate-700 hover:bg-slate-100 border border-slate-200'
            }`}
          >
            <ScanBarcode className={`w-4 h-4 ${subpestana === 'escaner' ? 'text-[#F8D800]' : 'text-[#00277A]'}`} />
            <span>Escanear producto</span>
          </button>

          {/* Opción 2: Comparar precios */}
          <button
            onClick={() => {
              setSubpestana('comparar');
              setProductoActivo(null);
              cargarPreciosGenerales();
              window.location.hash = '#economia?tab=comparador&seccion=comparar';
            }}
            className={`min-h-[46px] px-3.5 py-2.5 rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 ${
              subpestana === 'comparar'
                ? 'bg-[#00277A] text-white shadow-xs ring-2 ring-[#00277A]/20'
                : 'bg-slate-50 text-slate-700 hover:bg-slate-100 border border-slate-200'
            }`}
          >
            <TrendingUp className={`w-4 h-4 ${subpestana === 'comparar' ? 'text-[#F8D800]' : 'text-indigo-600'}`} />
            <span>Comparar precios</span>
          </button>

          {/* Opción 3: Catálogo de productos */}
          <button
            onClick={() => {
              setSubpestana('catalogo');
              setProductoActivo(null);
              cargarCatalogo();
              window.location.hash = '#economia?tab=comparador&seccion=catalogo';
            }}
            className={`min-h-[46px] px-3.5 py-2.5 rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 ${
              subpestana === 'catalogo'
                ? 'bg-[#00277A] text-white shadow-xs ring-2 ring-[#00277A]/20'
                : 'bg-slate-50 text-slate-700 hover:bg-slate-100 border border-slate-200'
            }`}
          >
            <Package className={`w-4 h-4 ${subpestana === 'catalogo' ? 'text-[#F8D800]' : 'text-emerald-700'}`} />
            <span>Catálogo de productos</span>
          </button>
        </div>
      </div>

      {/* 3. CONTENIDO DE LA OPCIÓN 1: ESCANEAR PRODUCTO (PANTALLA INICIAL) */}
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
              {/* Indicación de Permisos de Cámara y Alternativa Manual */}
              <div className="p-4 rounded-2xl bg-blue-50/80 border border-blue-200 text-xs text-[#00277A] flex items-start gap-3">
                <Info className="w-5 h-5 text-[#0050B8] shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <p className="font-bold">Información de permisos y funcionamiento</p>
                  <p className="text-[11px] leading-relaxed text-slate-700">
                    Para usar el escaneo por cámara, autoriza el permiso de video cuando el navegador lo solicite (requiere conexión HTTPS). Si tu dispositivo no cuenta con cámara o prefieres ingresar el código manualmente, utiliza el campo de entrada inferior.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* 1. Botón Grande «Escanear producto» */}
                <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs flex flex-col justify-between space-y-4">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[#0050B8] bg-blue-50 px-2.5 py-0.5 rounded-full">
                        EAN-13 · EAN-8 · UPC-A
                      </span>
                      <span className="text-xs text-slate-400">BarcodeDetector + html5-qrcode</span>
                    </div>
                    <h3 className="font-bold text-lg text-slate-900 leading-snug">
                      Escanear con Cámara
                    </h3>
                    <p className="text-xs text-slate-500 leading-relaxed">
                      Apunta hacia el código de barras del empaque para consultar la base comunitaria y Open Food Facts.
                    </p>
                  </div>

                  <div className="space-y-2">
                    <button
                      onClick={iniciarCamara}
                      disabled={escaneandoCamara || buscando}
                      className="w-full min-h-[54px] py-3.5 px-6 rounded-2xl bg-linear-to-r from-[#00277A] to-[#003B99] text-white font-bold text-sm shadow-md hover:bg-[#001D5C] active:scale-98 transition flex items-center justify-center gap-2.5 disabled:opacity-50"
                    >
                      <Camera className="w-5 h-5 text-[#F8D800]" />
                      <span>Escanear producto</span>
                    </button>

                    {errorCamara && (
                      <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-950 text-xs">
                        <p className="font-bold mb-0.5">Permiso o acceso a cámara</p>
                        <p className="text-[11px] leading-relaxed">{errorCamara}</p>
                      </div>
                    )}
                  </div>
                </div>

                {/* 2. Campo Manual para Introducir el Código de Barras y Botón «Buscar producto» */}
                <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs flex flex-col justify-between space-y-4">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 bg-slate-100 px-2.5 py-0.5 rounded-full">
                        Alternativa Manual
                      </span>
                      <span className="text-xs text-slate-400">Sin cámara requerida</span>
                    </div>
                    <h3 className="font-bold text-lg text-slate-900 leading-snug">
                      Introducir código a mano
                    </h3>
                    <p className="text-xs text-slate-500 leading-relaxed">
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
                          className="w-full min-h-[46px] px-3.5 bg-slate-50 border border-slate-300 rounded-xl font-mono text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-[#00277A] focus:border-[#00277A] transition"
                        />
                        {codigoManual && (
                          <button
                            type="button"
                            onClick={() => setCodigoManual('')}
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-xs font-bold"
                          >
                            ✕
                          </button>
                        )}
                      </div>

                      <button
                        type="submit"
                        disabled={buscando || !codigoManual.trim()}
                        className="min-h-[46px] px-5 rounded-xl bg-[#00277A] text-white text-xs font-bold hover:bg-[#001D5C] transition shadow-xs flex items-center justify-center gap-1.5 disabled:opacity-50 shrink-0"
                      >
                        <Search className="w-4 h-4 text-[#F8D800]" />
                        <span>{buscando ? 'Buscando...' : 'Buscar producto'}</span>
                      </button>
                    </div>

                    {errorBusqueda && (
                      <p className="text-xs text-rose-600 font-medium">{errorBusqueda}</p>
                    )}
                  </form>
                </div>

                {/* 3. Chips de Prueba Rápida con Productos Venezolanos (759) */}
                <div className="md:col-span-2 bg-slate-50 rounded-2xl border border-slate-200 p-4 space-y-2">
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
                    <span className="flex items-center gap-1.5">
                      <span className="text-base">🇻🇪</span>
                      <span>Códigos de prueba inmediata (Prefijo GS1 Venezuela 759):</span>
                    </span>
                    <span className="text-[10px] text-slate-400">Clic para consultar</span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    {[
                      { nombre: 'Harina P.A.N. 1 kg', codigo: '7591011000045', marca: 'P.A.N.' },
                      { nombre: 'Arroz Primor 1 kg', codigo: '7591031000124', marca: 'Primor' },
                      { nombre: 'Café Fama 500 g', codigo: '7591008000218', marca: 'Fama de América' },
                    ].map((p) => (
                      <button
                        key={p.codigo}
                        onClick={() => {
                          setCodigoManual(p.codigo);
                          procesarCodigo(p.codigo);
                        }}
                        className="p-3 rounded-xl bg-white border border-slate-200 hover:border-[#00277A] text-left transition shadow-2xs group flex items-center justify-between active:scale-[0.99]"
                      >
                        <div>
                          <span className="text-[10px] font-bold text-[#0050B8] uppercase block">
                            {p.marca}
                          </span>
                          <span className="text-xs font-bold text-slate-900 group-hover:text-[#00277A]">
                            {p.nombre}
                          </span>
                        </div>
                        <ArrowRight className="w-4 h-4 text-slate-300 group-hover:text-[#00277A] group-hover:translate-x-0.5 transition shrink-0 ml-2" />
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Modal del Visor de Cámara */}
          {escaneandoCamara && (
            <div className="fixed inset-0 z-50 bg-black/90 flex flex-col items-center justify-between p-4 animate-in fade-in duration-200">
              <div className="w-full max-w-md flex items-center justify-between text-white pt-2">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse"></span>
                  <span className="text-xs font-semibold">
                    Cámara activa {motorCamara ? `(${motorCamara})` : ''}
                  </span>
                </div>
                <button
                  onClick={detenerCamara}
                  className="p-2 rounded-full bg-white/20 hover:bg-white/30 text-white transition"
                  aria-label="Cerrar escáner"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>

              {/* Área para visualizar la cámara */}
              <div className="relative w-full max-w-xs aspect-square rounded-3xl overflow-hidden border-2 border-white/40 shadow-2xl flex items-center justify-center">
                <div id="comparador-scanner-viewport" className="w-full h-full bg-black"></div>
                <div className="absolute inset-4 pointer-events-none border-2 border-[#F8D800]/80 rounded-2xl flex items-center justify-center">
                  <div className="w-full h-0.5 bg-[#F8D800] shadow-[0_0_8px_#F8D800] animate-pulse"></div>
                </div>
              </div>

              <div className="w-full max-w-md pb-6 text-center space-y-2">
                <p className="text-xs text-white/90 font-medium">
                  Centra el código de barras dentro del recuadro
                </p>
                <button
                  onClick={detenerCamara}
                  className="px-6 py-2 rounded-xl bg-white/20 text-white text-xs font-semibold hover:bg-white/30 transition"
                >
                  Cancelar y escribir a mano
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 4. CONTENIDO DE LA OPCIÓN 2: COMPARAR PRECIOS */}
      {subpestana === 'comparar' && (
        <div className="space-y-4">
          {/* Barra de Filtros y Acciones */}
          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex-1 relative">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  value={filtroTienda}
                  onChange={(e) => setFiltroTienda(e.target.value)}
                  placeholder="Filtrar por comercio o rubro (ej. Plaza's, Gama, Harina)..."
                  className="w-full min-h-[42px] pl-10 pr-4 bg-slate-50 border border-slate-300 rounded-xl text-xs sm:text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-[#00277A] transition"
                />
              </div>

              {/* Selector de Ciudad */}
              <div className="flex items-center gap-2 shrink-0">
                <MapPin className="w-4 h-4 text-slate-400" />
                <select
                  value={filtroCiudad}
                  onChange={(e) => setFiltroCiudad(e.target.value)}
                  className="min-h-[42px] px-3 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-800 focus:ring-2 focus:ring-[#00277A]"
                >
                  <option value="todas">Todas las ciudades</option>
                  <option value="Caracas">Caracas</option>
                  <option value="Valencia">Valencia</option>
                  <option value="Maracaibo">Maracaibo</option>
                  <option value="Barquisimeto">Barquisimeto</option>
                </select>
              </div>
            </div>

            <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1 border-t border-slate-100">
              <span>Mostrando <strong>{preciosComparativaFiltrados.length}</strong> precios reportados por la comunidad</span>
              <span className="font-mono text-emerald-700 font-semibold">Tasa activa: {formatearMoneda(tasa.tasaBsPorUsd, 'Bs')}</span>
            </div>
          </div>

          {/* Lista Comparativa de Precios Reportados */}
          {preciosComparativaFiltrados.length === 0 ? (
            <div className="bg-white rounded-2xl p-8 border border-dashed border-slate-300 text-center space-y-2">
              <Store className="w-10 h-10 text-slate-300 mx-auto" />
              <p className="text-xs font-semibold text-slate-700">No se encontraron precios para los filtros seleccionados</p>
              <p className="text-[11px] text-slate-500">Prueba cambiando la ciudad o el comercio buscado.</p>
            </div>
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
                    className="p-4 rounded-2xl bg-white border border-slate-200 hover:border-[#00277A] transition shadow-2xs space-y-2.5 flex flex-col justify-between"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-xs text-slate-900 truncate">
                          {item.tienda}
                        </span>
                        <span className="text-[10px] text-slate-500 flex items-center gap-0.5 shrink-0">
                          <MapPin className="w-3 h-3 text-slate-400" />
                          <span>{item.ciudad}</span>
                        </span>
                      </div>

                      {item.producto && (
                        <button
                          onClick={() => {
                            setProductoActivo(item.producto || null);
                            setSubpestana('escaner');
                          }}
                          className="text-left text-xs font-semibold text-[#00277A] hover:underline block truncate"
                        >
                          {item.producto.nombre}
                        </button>
                      )}

                      <div className="flex items-center gap-2 text-[10px] text-slate-400">
                        <Calendar className="w-3 h-3 text-slate-400" />
                        <span>
                          {diasTranscurridos === 0
                            ? 'Reportado hoy'
                            : diasTranscurridos === 1
                            ? 'Reportado ayer'
                            : `Hace ${diasTranscurridos} días`}
                        </span>
                        {esDesactualizado && (
                          <span className="text-amber-800 bg-amber-50 px-1.5 py-0.2 rounded border border-amber-200 font-medium">
                            Posiblemente desactualizado
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Precios en USD y Bs */}
                    <div className="pt-2 border-t border-slate-100 flex items-baseline justify-between">
                      <span className="text-[10px] text-slate-400">Reportado en {item.moneda}</span>
                      <div className="text-right">
                        <span className="font-mono font-bold text-base text-[#00277A] block">
                          {formatearMoneda(precioUsd, 'USD')}
                        </span>
                        <span className="font-mono text-xs font-medium text-slate-600 block">
                          ≈ {formatearMoneda(precioBs, 'Bs')}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Bloque de Transparencia de Fuentes */}
          <div className="p-4 rounded-2xl bg-white border border-slate-200 text-xs space-y-2 shadow-2xs">
            <div className="flex items-center gap-2 text-[#00277A] font-bold">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              <span>Transparencia Técnica y Cero Scraping No Autorizado</span>
            </div>
            <p className="text-[11px] text-slate-600 leading-relaxed">
              Las cadenas comerciales en Venezuela no disponen de APIs abiertas para extracción automatizada. A mano prohíbe el scraping no consentido y aplica el modelo colaborativo: los precios provienen de reportes reales de ciudadanos y usuarios verificados.
            </p>
          </div>
        </div>
      )}

      {/* 5. CONTENIDO DE LA OPCIÓN 3: CATÁLOGO DE PRODUCTOS */}
      {subpestana === 'catalogo' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                value={filtroBusquedaCatalogo}
                onChange={(e) => setFiltroBusquedaCatalogo(e.target.value)}
                placeholder="Buscar por nombre, marca o código..."
                className="w-full min-h-[44px] pl-10 pr-4 bg-white border border-slate-300 rounded-xl text-xs sm:text-sm text-slate-900 focus:ring-2 focus:ring-[#00277A] focus:border-[#00277A] transition shadow-2xs"
              />
            </div>

            <button
              onClick={() => {
                setCodigoParaCrear('');
                setModalCrearAbierto(true);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#00277A] text-white text-xs font-semibold hover:bg-[#001D5C] transition shadow-xs shrink-0 self-start sm:self-auto"
            >
              <Plus className="w-4 h-4 text-[#F8D800]" />
              <span>Registrar producto nuevo</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {catalogoFiltrado.map((prod) => {
              const numPrecios = conteoPrecios[prod.codigo] || 0;
              const esVzla = esCodigoVenezolano(prod.codigo);

              return (
                <button
                  key={prod.codigo}
                  onClick={() => {
                    setProductoActivo(prod);
                    setSubpestana('escaner');
                  }}
                  className="p-4 rounded-2xl bg-white border border-slate-200 hover:border-[#00277A] transition shadow-2xs text-left flex items-start justify-between gap-3 group active:scale-[0.99]"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2">
                      {prod.marca && (
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[#0050B8] truncate">
                          {prod.marca}
                        </span>
                      )}
                      {esVzla && (
                        <span className="text-[9px] font-bold px-1.5 py-0.2 rounded-md bg-amber-50 text-amber-900 border border-amber-200 shrink-0">
                          759 VE
                        </span>
                      )}
                    </div>

                    <h4 className="font-bold text-xs text-slate-900 group-hover:text-[#00277A] truncate">
                      {prod.nombre}
                    </h4>

                    {prod.cantidad && (
                      <p className="text-[11px] text-slate-500">Contenido: {prod.cantidad}</p>
                    )}

                    <div className="flex items-center gap-2 text-[10px] text-slate-500 pt-1">
                      <span className="font-mono">{prod.codigo}</span>
                      <span>·</span>
                      <span className="font-semibold text-emerald-700 flex items-center gap-0.5">
                        <Store className="w-3 h-3" />
                        <span>{numPrecios} {numPrecios === 1 ? 'precio' : 'precios'}</span>
                      </span>
                    </div>
                  </div>

                  <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-[#00277A] group-hover:translate-x-0.5 transition shrink-0 mt-1" />
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Modales */}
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
