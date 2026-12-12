/**
 * Módulo 3: Comida A MANO
 * - Recetario en español filtrable por ingredientes disponibles + escalador de porciones + modo cocina interactivo con temporizador
 * - Buscador nutricional en vivo (Open Food Facts vía backend cacheado)
 * - Lista de compras persistente por categorías + básicos en 1 toque (localStorage + copiar para WhatsApp)
 * - Acceso directo al Conversor de cocina y horno unificado en Calculadora A MANO
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  INGREDIENTES_FILTRO,
  RECETAS_AMANO,
  RecetaAMano,
} from '../../data/recetasAmanoData';
import { VistaActiva } from '../../config/toolRegistry';
import { ScannerController } from '../../services/scannerService';
import { buscarProducto, normalizarCodigoBarras } from '../../services/productService';
import {
  AMANO_BTN_PRIMARY,
  AMANO_BTN_SECONDARY,
  AMANO_CARD_CLASS,
  AMANO_INPUT_CLASS,
  AMANO_SUBCARD_CLASS,
  BottomSheetModal,
  EmptyState,
  FeedbackNotice,
  OfflineStatusPill,
  PageHeader,
} from '../../components/ui/DesignSystem';
import {
  IconAlerta,
  IconAlimentos,
  IconBuscar,
  IconCamara,
  IconCargando,
  IconCerrar,
  IconCheck,
  IconComida,
  IconComidaEscaner,
  IconConversor,
  IconCopiar,
  IconEditar,
  IconEliminar,
  IconFlechaDerecha,
  IconHistorial,
  IconListaCompras,
  IconMas,
  IconMenos,
  IconPausa,
  IconPlay,
  IconRecetas,
  IconRecientes,
  IconReiniciar,
  IconReloj,
} from '../../components/brand/AManoIcons';
import { SwipeableRow } from '../../components/ui/SwipeableRow';
import { mostrarToast } from '../../components/ui/ToastProvider';

type TabComida = 'nutricion' | 'recetas' | 'lista';

interface ComidaViewProps {
  onCambiarVista?: (vista: VistaActiva, paramsQuery?: string) => void;
}

interface ItemCompra {
  id: string;
  nombre: string;
  cantidad: string;
  categoria: string;
  comprado: boolean;
}

interface ProductoOFF {
  codigo: string;
  nombre: string;
  marca: string;
  cantidad: string | null;
  imagen: string | null;
  ingredientes?: string | null;
  alergenos?: string | null;
  nutriscore: string | null;
  nova: number | null;
  por100g: {
    kcal: number | null;
    proteinas: number | null;
    carbohidratos: number | null;
    azucares: number | null;
    grasas: number | null;
    sal: number | null;
  };
}

const STORAGE_LISTA_COMPRAS = 'amano_lista_compras_v1';
const STORAGE_ESCANER_HISTORIAL = 'amano_escaner_historial_v1';
const MAX_HISTORIAL_ESCANER = 5;
const CATEGORIAS_COMPRA = ['Verduras y Frutas', 'Proteínas', 'Despensa', 'Lácteos', 'Otros'];

const BASICOS_RAPIDOS: Array<{ nombre: string; cantidad: string; categoria: string }> = [
  { nombre: 'Huevos', cantidad: '1 cartón', categoria: 'Proteínas' },
  { nombre: 'Pechuga de pollo', cantidad: '1 kg', categoria: 'Proteínas' },
  { nombre: 'Harina PAN', cantidad: '1 kg', categoria: 'Despensa' },
  { nombre: 'Arroz', cantidad: '1 kg', categoria: 'Despensa' },
  { nombre: 'Tomate', cantidad: '1 kg', categoria: 'Verduras y Frutas' },
  { nombre: 'Cebolla', cantidad: '500 g', categoria: 'Verduras y Frutas' },
  { nombre: 'Aguacate', cantidad: '2 und', categoria: 'Verduras y Frutas' },
  { nombre: 'Queso blanco', cantidad: '500 g', categoria: 'Lácteos' },
  { nombre: 'Leche', cantidad: '1 L', categoria: 'Lácteos' },
  { nombre: 'Café', cantidad: '250 g', categoria: 'Despensa' },
  { nombre: 'Aceite', cantidad: '1 L', categoria: 'Despensa' },
  { nombre: 'Pan', cantidad: '1 bolsa', categoria: 'Despensa' },
];

function leerTabInicial(): TabComida {
  if (typeof window === 'undefined') return 'nutricion';
  const query = window.location.hash.split('?')[1] || '';
  const tab = new URLSearchParams(query).get('tab');
  if (tab === 'recetas' || tab === 'nutricion' || tab === 'lista') {
    return tab;
  }
  if (tab === 'escaner') return 'nutricion';
  return 'nutricion';
}

function leerAutoEscanerDesdeHash(): boolean {
  if (typeof window === 'undefined') return false;
  const query = window.location.hash.split('?')[1] || '';
  return new URLSearchParams(query).get('escaner') === '1';
}

function cargarListaCompras(): ItemCompra[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_LISTA_COMPRAS);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function cargarHistorialEscaner(): ProductoOFF[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_ESCANER_HISTORIAL);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(0, MAX_HISTORIAL_ESCANER) : [];
  } catch {
    return [];
  }
}

function formatearTimer(segTotales: number): string {
  const s = Math.max(0, segTotales);
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

function sonarTimbreCocina() {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    [880, 1174, 880].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      gain.gain.value = 0.14;
      osc.connect(gain);
      gain.connect(ctx.destination);
      const start = ctx.currentTime + idx * 0.2;
      osc.start(start);
      osc.stop(start + 0.15);
    });
    window.setTimeout(() => ctx.close().catch(() => {}), 900);
  } catch {
    // silencio si el navegador bloquea audio
  }
}

export const ComidaView: React.FC<ComidaViewProps> = ({ onCambiarVista }) => {
  const [tab, setTab] = useState<TabComida>(() => leerTabInicial());
  const [solicitudAutoCamara, setSolicitudAutoCamara] = useState<boolean>(() =>
    leerAutoEscanerDesdeHash()
  );

  useEffect(() => {
    const onHash = () => {
      const query = window.location.hash.split('?')[1] || '';
      const params = new URLSearchParams(query);
      const rawTab = params.get('tab');
      if (rawTab === 'medidas' && onCambiarVista) {
        onCambiarVista('calculadora', 'tab=unidades');
        return;
      }
      setTab(leerTabInicial());
      if (params.get('escaner') === '1') {
        setSolicitudAutoCamara(true);
      }
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, [onCambiarVista]);

  // --- LISTA DE COMPRAS COMPARTIDA ---
  const [listaCompras, setListaCompras] = useState<ItemCompra[]>(() => cargarListaCompras());
  const [nuevoItemNombre, setNuevoItemNombre] = useState('');
  const [nuevoItemCantidad, setNuevoItemCantidad] = useState('');
  const [nuevoItemCat, setNuevoItemCat] = useState('Despensa');
  const [busquedaLista, setBusquedaLista] = useState('');
  const [filtroLista, setFiltroLista] = useState<'todos' | 'pendientes' | 'comprados'>('todos');
  const [editandoItemId, setEditandoItemId] = useState<string | null>(null);
  const [edicionItemNombre, setEdicionItemNombre] = useState('');
  const [edicionItemCant, setEdicionItemCant] = useState('');
  const inputCompraRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_LISTA_COMPRAS, JSON.stringify(listaCompras));
    } catch {
      // ignorar
    }
  }, [listaCompras]);

  const mostrarAviso = (msg: string) => {
    mostrarToast(msg);
  };

  const agregarALista = (items: Array<{ nombre: string; cantidad: string; categoria: string }>) => {
    setListaCompras((prev) => {
      const existentes = new Set(prev.map((i) => i.nombre.toLowerCase().trim()));
      const nuevos: ItemCompra[] = [];
      items.forEach((it) => {
        if (!existentes.has(it.nombre.toLowerCase().trim())) {
          nuevos.push({
            id: `item-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            nombre: it.nombre.trim(),
            cantidad: it.cantidad.trim(),
            categoria: it.categoria || 'Otros',
            comprado: false,
          });
        }
      });
      return [...nuevos, ...prev];
    });
  };

  // --- TAB 1: RECETARIO + MODO COCINA INTERACTIVO ---
  const [busquedaReceta, setBusquedaReceta] = useState('');
  const [categoriaReceta, setCategoriaReceta] = useState<string>('Todas');
  const [ingredientesActivos, setIngredientesActivos] = useState<string[]>([]);
  const [recetaDetalle, setRecetaDetalle] = useState<RecetaAMano | null>(null);
  const [porcionesDetalle, setPorcionesDetalle] = useState<number>(2);
  const [ingMarcados, setIngMarcados] = useState<Set<string>>(new Set());
  const [pasosMarcados, setPasosMarcados] = useState<Set<number>>(new Set());
  const [timerSeg, setTimerSeg] = useState<number>(0);
  const [timerActivo, setTimerActivo] = useState<boolean>(false);

  useEffect(() => {
    if (!timerActivo) return;
    const id = window.setInterval(() => {
      setTimerSeg((prev) => {
        if (prev <= 1) {
          setTimerActivo(false);
          sonarTimbreCocina();
          mostrarAviso('Temporizador de cocina finalizado.');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerActivo]);

  const toggleIngrediente = (clave: string) => {
    setIngredientesActivos((prev) =>
      prev.includes(clave) ? prev.filter((c) => c !== clave) : [...prev, clave]
    );
  };

  const recetasFiltradas = useMemo(() => {
    const q = busquedaReceta.toLowerCase().trim();
    return RECETAS_AMANO.map((r) => {
      const coincidencias =
        ingredientesActivos.length === 0
          ? 0
          : r.ingredientes.filter((ing) => ingredientesActivos.includes(ing.clave)).length;
      return { receta: r, coincidencias };
    })
      .filter(({ receta, coincidencias }) => {
        if (categoriaReceta !== 'Todas' && receta.categoria !== categoriaReceta) return false;
        if (ingredientesActivos.length > 0 && coincidencias === 0) return false;
        if (q) {
          const enNombre = receta.nombre.toLowerCase().includes(q);
          const enIng = receta.ingredientes.some((i) => i.nombre.toLowerCase().includes(q));
          if (!enNombre && !enIng) return false;
        }
        return true;
      })
      .sort((a, b) => b.coincidencias - a.coincidencias);
  }, [busquedaReceta, categoriaReceta, ingredientesActivos]);

  const abrirReceta = (r: RecetaAMano) => {
    setRecetaDetalle(r);
    setPorcionesDetalle(r.porcionesBase);
    setIngMarcados(new Set());
    setPasosMarcados(new Set());
    setTimerActivo(false);
    setTimerSeg(r.tiempoMin * 60);
  };

  const cerrarReceta = () => {
    setTimerActivo(false);
    setRecetaDetalle(null);
  };

  // --- TAB 1 (PRINCIPAL): ESCÁNER DE PRODUCTOS + OPEN FOOD FACTS ---
  const [queryFood, setQueryFood] = useState('');
  const [productosFood, setProductosFood] = useState<ProductoOFF[]>([]);
  const [buscandoFood, setBuscandoFood] = useState(false);
  const [errorFood, setErrorFood] = useState<string | null>(null);
  const [yaBuscoFood, setYaBuscoFood] = useState(false);
  const [escaneandoCamara, setEscaneandoCamara] = useState(false);
  const [errorCamara, setErrorCamara] = useState<string | null>(null);
  const [motorCamara, setMotorCamara] = useState<string | null>(null);
  const [historialEscaneados, setHistorialEscaneados] = useState<ProductoOFF[]>(() =>
    cargarHistorialEscaner()
  );
  const [modoComparar, setModoComparar] = useState(false);
  const [indicesComparar, setIndicesComparar] = useState<[number, number]>([0, 1]);
  const scannerRef = useRef<ScannerController | null>(null);
  const inputFoodRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        STORAGE_ESCANER_HISTORIAL,
        JSON.stringify(historialEscaneados.slice(0, MAX_HISTORIAL_ESCANER))
      );
    } catch {
      // ignorar
    }
  }, [historialEscaneados]);

  const registrarEnHistorialEscaner = useCallback((prod: ProductoOFF) => {
    setHistorialEscaneados((prev) => {
      const claveNueva = (prod.codigo || prod.nombre).toLowerCase().trim();
      const sinDuplicado = prev.filter(
        (item) => (item.codigo || item.nombre).toLowerCase().trim() !== claveNueva
      );
      return [prod, ...sinDuplicado].slice(0, MAX_HISTORIAL_ESCANER);
    });
  }, []);

  const detenerCamara = useCallback(async () => {
    if (scannerRef.current) {
      await scannerRef.current.detener();
      scannerRef.current = null;
    }
    setEscaneandoCamara(false);
    setMotorCamara(null);
  }, []);

  const consultarPorCodigoBarras = useCallback(async (codigoRaw: string) => {
    const codigo = normalizarCodigoBarras(codigoRaw);
    if (codigo.length < 6) {
      setErrorFood('El código de barras debe tener al menos 6 dígitos.');
      return;
    }
    setQueryFood(codigo);
    setBuscandoFood(true);
    setErrorFood(null);
    setYaBuscoFood(true);

    try {
      const resp = await fetch(`/api/amano/comida/producto/${encodeURIComponent(codigo)}`);
      const data = await resp.json();

      if (resp.ok && data.ok && data.encontrado && data.producto) {
        setProductosFood([data.producto]);
        registrarEnHistorialEscaner(data.producto);
        mostrarToast(`Producto encontrado y guardado: ${data.producto.nombre}`);
        return;
      }

      // Respaldo con catálogo comunitario/local de productos (incluye códigos venezolanos 759)
      const fallback = await buscarProducto(codigo);
      if (fallback.encontrado && fallback.producto) {
        const productoLocal: ProductoOFF = {
          codigo: fallback.producto.codigo,
          nombre: fallback.producto.nombre,
          marca: fallback.producto.marca || 'Marca registrada',
          cantidad: fallback.producto.cantidad || null,
          imagen: fallback.producto.imagenUrl || null,
          ingredientes: null,
          alergenos: null,
          nutriscore: null,
          nova: null,
          por100g: {
            kcal: null,
            proteinas: null,
            carbohidratos: null,
            azucares: null,
            grasas: null,
            sal: null,
          },
        };
        setProductosFood([productoLocal]);
        registrarEnHistorialEscaner(productoLocal);
        mostrarToast(`Producto identificado y guardado: ${fallback.producto.nombre}`);
        return;
      }

      setProductosFood([]);
      setErrorFood(
        data?.mensaje ||
          `No encontramos el código ${codigo} en Open Food Facts. Puedes buscarlo por nombre.`
      );
    } catch (err: any) {
      // Si está offline, buscar primero en el historial de los últimos 5 productos escaneados
      const enHistorial = historialEscaneados.find(
        (h) => normalizarCodigoBarras(h.codigo || '') === codigo
      );
      if (enHistorial) {
        setProductosFood([enHistorial]);
        setErrorFood(null);
        mostrarToast(`Cargado desde tu historial offline: ${enHistorial.nombre}`);
      } else {
        setProductosFood([]);
        setErrorFood(err?.message || 'No se pudo consultar ese código de barras sin conexión.');
      }
    } finally {
      setBuscandoFood(false);
    }
  }, [historialEscaneados, registrarEnHistorialEscaner]);

  const iniciarCamara = useCallback(async () => {
    setErrorCamara(null);
    setErrorFood(null);
    setEscaneandoCamara(true);

    // Esperar a que el contenedor DOM #comida-barcode-scanner esté montado
    await new Promise((resolve) => window.setTimeout(resolve, 120));

    try {
      if (scannerRef.current) {
        await scannerRef.current.detener();
      }
      const controller = new ScannerController();
      scannerRef.current = controller;

      const motor = await controller.iniciar(
        'comida-barcode-scanner',
        async (codigoDetectado) => {
          if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
            try {
              navigator.vibrate(70);
            } catch {
              // ignorar
            }
          }
          await detenerCamara();
          await consultarPorCodigoBarras(codigoDetectado);
        },
        (err) => {
          setErrorCamara(err.message);
          setEscaneandoCamara(false);
        }
      );

      setMotorCamara(motor);
    } catch (err: any) {
      setEscaneandoCamara(false);
      setMotorCamara(null);
      setErrorCamara(
        err?.message ||
          'No fue posible abrir la cámara. Puedes escribir el código de barras o nombre del producto.'
      );
    }
  }, [consultarPorCodigoBarras, detenerCamara]);

  // Auto-iniciar cámara si se llegó desde el botón de cámara del buscador o el chip "Escanear producto"
  useEffect(() => {
    if (tab === 'nutricion' && solicitudAutoCamara) {
      setSolicitudAutoCamara(false);
      iniciarCamara();
    }
  }, [tab, solicitudAutoCamara, iniciarCamara]);

  // Liberar cámara al cambiar de pestaña o salir del módulo
  useEffect(() => {
    if (tab !== 'nutricion') {
      detenerCamara();
    }
  }, [tab, detenerCamara]);

  useEffect(() => {
    return () => {
      if (scannerRef.current) {
        scannerRef.current.detener();
        scannerRef.current = null;
      }
    };
  }, []);

  const buscarAlimentos = async (termino?: string) => {
    const q = (termino ?? queryFood).trim();
    if (q.length < 2) return;
    if (termino !== undefined) setQueryFood(termino);

    // Si es un código de barras numérico (6 a 14 dígitos), consultar directo por código
    const soloDigitos = q.replace(/[\s-]/g, '');
    if (/^\d{6,14}$/.test(soloDigitos)) {
      await consultarPorCodigoBarras(soloDigitos);
      return;
    }

    setBuscandoFood(true);
    setErrorFood(null);
    setYaBuscoFood(true);

    try {
      const resp = await fetch(`/api/amano/comida/buscar?q=${encodeURIComponent(q)}`);
      const data = await resp.json();
      if (!resp.ok || !data.ok) {
        throw new Error(data.mensaje || 'Error al buscar en Open Food Facts.');
      }
      const encontrados: ProductoOFF[] = data.productos || [];
      setProductosFood(encontrados);
      if (encontrados.length > 0) {
        registrarEnHistorialEscaner(encontrados[0]);
      }
    } catch (err: any) {
      setProductosFood([]);
      setErrorFood(err?.message || 'No se pudo consultar Open Food Facts en este momento.');
    } finally {
      setBuscandoFood(false);
    }
  };

  const tabs: Array<{ id: TabComida; label: string; icono: React.ComponentType<{ className?: string }> }> = [
    { id: 'nutricion', label: 'Escáner', icono: IconComidaEscaner },
    { id: 'recetas', label: 'Recetas', icono: IconRecetas },
    { id: 'lista', label: `Lista (${listaCompras.filter((i) => !i.comprado).length})`, icono: IconListaCompras },
  ];

  const nombresEnLista = useMemo(
    () => new Set(listaCompras.map((i) => i.nombre.toLowerCase().trim())),
    [listaCompras]
  );

  const copiarListaTexto = async () => {
    const pendientes = listaCompras.filter((i) => !i.comprado);
    if (pendientes.length === 0) return;
    const texto = `Lista de compras (A MANO):\n${pendientes
      .map((i) => `- ${i.nombre}${i.cantidad ? ` (${i.cantidad})` : ''}`)
      .join('\n')}`;
    try {
      await navigator.clipboard.writeText(texto);
      mostrarAviso('Lista de compras copiada al portapapeles.');
    } catch {
      mostrarAviso('No se pudo copiar automáticamente.');
    }
  };

  return (
    <div className="space-y-3.5 sm:space-y-5">
      <PageHeader
        moduloId="comida"
        titulo="Comida A MANO"
        descripcion="Escáner de productos (ingredientes e información nutricional), recetas interactivas con temporizador y lista de compras rápida."
        herramientaId={
          tab === 'nutricion' ? 'com-nutricion' : tab === 'recetas' ? 'com-recetas' : 'com-lista'
        }
        estadisticas={[
          { valor: RECETAS_AMANO.length, etiqueta: 'recetas offline', acento: true },
          { valor: listaCompras.filter((i) => !i.comprado).length, etiqueta: 'por comprar' },
        ]}
      />

      {/* Tabs del módulo (Escáner primero) + acceso directo al conversor unificado */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="flex overflow-x-auto scrollbar-none gap-1.5 pb-0.5 sm:flex-wrap sm:gap-2 sm:pb-0">
          {tabs.map((t) => {
            const Icono = t.icono;
            const activo = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`min-h-[38px] sm:min-h-[44px] px-3 sm:px-4 py-1.5 sm:py-2 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap shrink-0 transition flex items-center gap-1.5 sm:gap-2 border ${
                  activo
                    ? 'bg-[#102A43] dark:bg-[#3979C9] text-white border-transparent shadow-xs'
                    : 'bg-white dark:bg-[#14243A] text-[#102A43] dark:text-[#F5F7FA] border-[#E2E7EE] dark:border-[#233854] hover:border-[#1456A0] dark:hover:border-[#63A4FF]'
                }`}
              >
                <Icono
                  className={`w-4 h-4 shrink-0 ${
                    activo
                      ? 'text-[#F5C928] amano-icon-on-accent'
                      : 'text-[#1456A0] dark:text-[#63A4FF]'
                  }`}
                />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>

        {onCambiarVista && (
          <button
            type="button"
            onClick={() => onCambiarVista('calculadora', 'tab=unidades')}
            className="self-start sm:self-auto min-h-[36px] sm:min-h-[44px] px-3 sm:px-3.5 py-1.5 sm:py-2 rounded-xl text-[11px] sm:text-xs font-bold border border-[#E2E7EE] dark:border-[#233854] bg-[#F1F3F6] dark:bg-[#0D1726] text-[#1456A0] dark:text-[#63A4FF] hover:border-[#1456A0] dark:hover:border-[#63A4FF] inline-flex items-center gap-1.5 transition shrink-0"
          >
            <IconConversor className="w-3.5 h-3.5 shrink-0" />
            <span>Conversor cocina y horno</span>
            <IconFlechaDerecha className="w-3.5 h-3.5 shrink-0" />
          </button>
        )}
      </div>

      {/* TAB 1: RECETARIO POR INGREDIENTES */}
      {tab === 'recetas' && (
        <div className="space-y-4">
          <div className={`${AMANO_CARD_CLASS} p-4 space-y-3`}>
            <div className="flex flex-col sm:flex-row gap-2.5">
              <div className="relative flex-1">
                <IconBuscar className="w-4 h-4 text-[#1456A0] dark:text-[#63A4FF] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={busquedaReceta}
                  onChange={(e) => setBusquedaReceta(e.target.value)}
                  placeholder="Busca una receta o ingrediente (ej. arepa, pollo, pasta)..."
                  className={`${AMANO_INPUT_CLASS} pl-10`}
                />
              </div>

              <div className="flex flex-wrap gap-1.5">
                {['Todas', 'Desayuno', 'Almuerzo', 'Cena', 'Rápido'].map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategoriaReceta(cat)}
                    className={`min-h-[44px] px-3 rounded-xl text-xs font-bold border transition ${
                      categoriaReceta === cat
                        ? 'bg-[#1456A0] dark:bg-[#3979C9] text-white border-transparent'
                        : 'bg-[#F1F3F6] dark:bg-[#0D1726] text-[#102A43] dark:text-[#F5F7FA] border-[#E2E7EE] dark:border-[#233854]'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[#627D98] dark:text-[#8EA4BE]">
                  ¿Qué ingredientes tienes a mano? (toca para filtrar)
                </span>
                {ingredientesActivos.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setIngredientesActivos([])}
                    className="text-xs font-bold text-[#1456A0] dark:text-[#63A4FF] hover:underline"
                  >
                    Limpiar ({ingredientesActivos.length})
                  </button>
                )}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {INGREDIENTES_FILTRO.map((ing) => {
                  const sel = ingredientesActivos.includes(ing.clave);
                  return (
                    <button
                      key={ing.clave}
                      type="button"
                      onClick={() => toggleIngrediente(ing.clave)}
                      className={`min-h-[36px] px-3 py-1 rounded-xl text-xs font-bold border transition ${
                        sel
                          ? 'bg-[#F5C928] text-[#102A43] border-transparent'
                          : 'bg-transparent text-[#102A43] dark:text-[#F5F7FA] border-[#E2E7EE] dark:border-[#233854] hover:border-[#1456A0] dark:hover:border-[#63A4FF]'
                      }`}
                    >
                      {ing.etiqueta}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {recetasFiltradas.length === 0 ? (
            <EmptyState
              icono={IconRecetas}
              titulo="No hay recetas con esa combinación"
              descripcion="Prueba quitando algún filtro de ingrediente o categoría."
              etiquetaAccion="Ver todas las recetas"
              onAccion={() => {
                setBusquedaReceta('');
                setCategoriaReceta('Todas');
                setIngredientesActivos([]);
              }}
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {recetasFiltradas.map(({ receta, coincidencias }) => (
                <button
                  key={receta.id}
                  type="button"
                  onClick={() => abrirReceta(receta)}
                  className={`text-left ${AMANO_CARD_CLASS} hover:border-[#1456A0] dark:hover:border-[#63A4FF] p-4 transition flex flex-col justify-between gap-3 group`}
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-[11px] font-bold text-[#8F6A00] dark:text-[#F5C928]">
                      <span>{receta.categoria}</span>
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <IconReloj className="w-3.5 h-3.5" />
                        {receta.tiempoMin} min
                      </span>
                    </div>
                    <h3 className="text-base font-black text-[#102A43] dark:text-[#F5F7FA] group-hover:text-[#1456A0] dark:group-hover:text-[#63A4FF] transition-colors">
                      {receta.nombre}
                    </h3>
                    <p className="text-xs text-[#334E68] dark:text-[#CBD5E1] leading-relaxed line-clamp-2">
                      {receta.resumen}
                    </p>
                  </div>

                  <div className="pt-2.5 border-t border-[#E2E7EE] dark:border-[#233854] flex items-center justify-between text-xs text-[#627D98] dark:text-[#8EA4BE] tabular-nums">
                    <span>
                      {receta.porcionesBase} porc. · ~{receta.caloriasPorcion} kcal
                    </span>
                    {coincidencias > 0 ? (
                      <span className="font-bold text-[#1456A0] dark:text-[#63A4FF]">
                        {coincidencias}/{receta.ingredientes.length} ing.
                      </span>
                    ) : (
                      <span className="font-bold text-[#1456A0] dark:text-[#63A4FF]">Cocinar →</span>
                    )}
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 1 (PRINCIPAL): ESCÁNER DE PRODUCTOS (INGREDIENTES Y NUTRICIÓN) */}
      {tab === 'nutricion' && (
        <div className="space-y-3.5 sm:space-y-4">
          {/* Tarjeta principal destacada del Escáner */}
          <div className={`${AMANO_CARD_CLASS} p-3.5 sm:p-5 space-y-3 sm:space-y-4`}>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3">
              <div className="flex items-start gap-2.5 sm:gap-3">
                <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl bg-[#F5C928]/20 dark:bg-[#F5C928]/15 text-[#8F6A00] dark:text-[#F5C928] flex items-center justify-center shrink-0">
                  <IconComidaEscaner className="w-5 h-5 sm:w-6 sm:h-6" />
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-base sm:text-lg font-black text-[#102A43] dark:text-[#F5F7FA] leading-tight">
                      Escáner de productos
                    </h2>
                    <OfflineStatusPill compacto />
                  </div>
                  <p className="text-xs sm:text-sm text-[#334E68] dark:text-[#CBD5E1] mt-0.5 leading-snug">
                    Escanea un código de barras con la cámara o escribe el nombre para ver ingredientes, calorías y Nutri-Score.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => (escaneandoCamara ? detenerCamara() : iniciarCamara())}
                className={`min-h-[46px] px-4 py-2.5 rounded-xl font-black text-sm inline-flex items-center justify-center gap-2 shrink-0 active:scale-[0.98] transition-all duration-150 ${
                  escaneandoCamara
                    ? 'bg-[#D7263D] hover:opacity-92 text-white'
                    : 'bg-[#1456A0] dark:bg-[#3979C9] hover:opacity-92 text-white shadow-xs'
                }`}
              >
                {escaneandoCamara ? (
                  <>
                    <IconCerrar className="w-4 h-4 amano-icon-on-accent" />
                    <span>Detener cámara</span>
                  </>
                ) : (
                  <>
                    <IconCamara className="w-4 h-4 amano-icon-on-accent" />
                    <span>Escanear con cámara</span>
                  </>
                )}
              </button>
            </div>

            {/* Visor de cámara en vivo (BarcodeDetector + html5-qrcode) */}
            {escaneandoCamara && (
              <div className="rounded-2xl overflow-hidden border border-[#233854] bg-[#102A43] dark:bg-[#0D1726] space-y-2 p-3">
                <div className="flex items-center justify-between text-xs text-white px-1">
                  <span className="inline-flex items-center gap-1.5 font-bold">
                    <IconCamara className="w-3.5 h-3.5 amano-icon-on-accent" />
                    <span>Apunta al código de barras del empaque</span>
                  </span>
                  {motorCamara && (
                    <span className="text-[11px] font-bold text-[#CBD5E1]">{motorCamara}</span>
                  )}
                </div>
                <div
                  id="comida-barcode-scanner"
                  className="w-full min-h-[240px] max-h-[320px] rounded-xl overflow-hidden bg-black flex items-center justify-center"
                />
              </div>
            )}

            {errorCamara && (
              <div className="rounded-xl border border-[#F5C928]/45 bg-[#F5C928]/14 p-3 text-xs text-[#8F6A00] dark:text-[#F5C928] flex items-start gap-2">
                <IconAlerta className="w-4 h-4 text-[#8F6A00] dark:text-[#F5C928] shrink-0 mt-0.5" />
                <span>{errorCamara}</span>
              </div>
            )}

            {/* Buscador por código de barras manual o nombre del producto */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                buscarAlimentos();
              }}
              className="flex flex-col sm:flex-row gap-2"
            >
              <div className="relative flex-1">
                <IconBuscar className="w-4 h-4 text-[#1456A0] dark:text-[#63A4FF] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  ref={inputFoodRef}
                  type="search"
                  value={queryFood}
                  onChange={(e) => setQueryFood(e.target.value)}
                  placeholder="Código de barras o nombre (ej. Harina PAN, 7591011000045)..."
                  className={`${AMANO_INPUT_CLASS} min-h-[46px] pl-10`}
                />
              </div>
              <button
                type="submit"
                disabled={buscandoFood || queryFood.trim().length < 2}
                className={`${AMANO_BTN_PRIMARY} min-h-[46px] px-5`}
              >
                {buscandoFood ? (
                  <IconCargando className="w-4 h-4 animate-spin amano-icon-on-accent" />
                ) : (
                  <IconBuscar className="w-4 h-4 amano-icon-on-accent" />
                )}
                <span>Consultar</span>
              </button>
            </form>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-[#E2E7EE] dark:border-[#233854]">
              <div className="flex flex-wrap items-center gap-1.5 text-xs">
                <span className="text-[#627D98] dark:text-[#8EA4BE] font-bold">Pruebas rápidas:</span>
                {['Harina PAN', 'Avena', 'Atún', 'Yogurt', 'Chocolate'].map((ej) => (
                  <button
                    key={ej}
                    type="button"
                    onClick={() => buscarAlimentos(ej)}
                    className="min-h-[34px] px-2.5 rounded-lg bg-[#F1F3F6] dark:bg-[#0D1726] border border-[#E2E7EE] dark:border-[#233854] font-bold text-[#102A43] dark:text-[#F5F7FA] hover:border-[#1456A0] dark:hover:border-[#63A4FF] transition"
                  >
                    {ej}
                  </button>
                ))}
              </div>

              {onCambiarVista && (
                <button
                  type="button"
                  onClick={() => onCambiarVista('economia', 'tab=comparador&seccion=escaner')}
                  className="text-xs font-bold text-[#1456A0] dark:text-[#63A4FF] hover:underline inline-flex items-center gap-1"
                >
                  <span>Comparar precios comunitarios</span>
                  <IconFlechaDerecha className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Historial offline de los últimos 5 productos escaneados + comparador rápido */}
          {historialEscaneados.length > 0 && (
            <section className={`${AMANO_CARD_CLASS} p-4 space-y-3`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <IconHistorial className="w-4 h-4 text-[#8F6A00] dark:text-[#F5C928]" />
                  <h3 className="text-xs sm:text-sm font-black text-[#102A43] dark:text-[#F5F7FA]">
                    Últimos escaneados ({historialEscaneados.length}/{MAX_HISTORIAL_ESCANER} · offline)
                  </h3>
                </div>
                <div className="flex items-center gap-2">
                  {historialEscaneados.length >= 2 && (
                    <button
                      type="button"
                      onClick={() => {
                        setIndicesComparar([0, Math.min(1, historialEscaneados.length - 1)]);
                        setModoComparar((v) => !v);
                      }}
                      className={`min-h-[32px] px-2.5 rounded-lg text-[11px] font-bold border inline-flex items-center gap-1 transition active:scale-[0.98] ${
                        modoComparar
                          ? 'bg-[#1456A0] dark:bg-[#3979C9] text-white border-transparent'
                          : 'bg-[#F1F3F6] dark:bg-[#0D1726] text-[#102A43] dark:text-[#F5F7FA] border-[#E2E7EE] dark:border-[#233854] hover:border-[#1456A0] dark:hover:border-[#63A4FF]'
                      }`}
                    >
                      <IconConversor className={`w-3.5 h-3.5 ${modoComparar ? 'amano-icon-on-accent' : ''}`} />
                      <span>{modoComparar ? 'Cerrar comparador' : 'Comparar 2'}</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      const respaldo = [...historialEscaneados];
                      setHistorialEscaneados([]);
                      setModoComparar(false);
                      mostrarToast({
                        mensaje: 'Historial del escáner borrado',
                        tipo: 'alerta',
                        deshacer: () => {
                          setHistorialEscaneados(respaldo);
                          mostrarToast('Historial restaurado');
                        },
                      });
                    }}
                    className="text-[11px] font-bold text-[#627D98] dark:text-[#8EA4BE] hover:text-[#D7263D] dark:hover:text-[#E34A59] inline-flex items-center gap-1"
                  >
                    <IconEliminar className="w-3.5 h-3.5" />
                    <span>Limpiar</span>
                  </button>
                </div>
              </div>

              <div className="flex gap-2 overflow-x-auto scrollbar-none pb-1">
                {historialEscaneados.map((item, idx) => (
                  <div
                    key={`${item.codigo}-${item.nombre}-${idx}`}
                    className={`min-w-[180px] max-w-[220px] shrink-0 p-2.5 ${AMANO_SUBCARD_CLASS} hover:border-[#1456A0] dark:hover:border-[#63A4FF] transition flex items-start justify-between gap-2`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setProductosFood([item]);
                        setYaBuscoFood(true);
                        setErrorFood(null);
                      }}
                      className="text-left min-w-0 flex-1"
                    >
                      <div className="text-xs font-black text-[#102A43] dark:text-[#F5F7FA] truncate">
                        {item.nombre}
                      </div>
                      <div className="text-[11px] text-[#627D98] dark:text-[#8EA4BE] truncate">
                        {item.marca}
                      </div>
                      <div className="mt-1 flex items-center gap-1.5 text-[10px] font-bold tabular-nums">
                        <span className="text-[#1456A0] dark:text-[#63A4FF]">
                          {item.por100g.kcal ?? '—'} kcal
                        </span>
                        {item.nutriscore && (
                          <span className="px-1.5 py-0.2 rounded bg-[#F1F3F6] dark:bg-[#1B2F4A] text-[#102A43] dark:text-[#F5F7FA]">
                            NS {item.nutriscore}
                          </span>
                        )}
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const eliminado = item;
                        setHistorialEscaneados((prev) => prev.filter((_, i) => i !== idx));
                        mostrarToast({
                          mensaje: `«${eliminado.nombre}» quitado del historial`,
                          tipo: 'alerta',
                          deshacer: () => {
                            setHistorialEscaneados((prev) =>
                              [eliminado, ...prev].slice(0, MAX_HISTORIAL_ESCANER)
                            );
                          },
                        });
                      }}
                      className="w-6 h-6 rounded-md text-[#627D98] dark:text-[#8EA4BE] hover:text-[#D7263D] dark:hover:text-[#E34A59] flex items-center justify-center shrink-0"
                      aria-label={`Quitar ${item.nombre} del historial`}
                    >
                      <IconCerrar className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>

              {/* Comparador lado a lado de 2 productos guardados */}
              {modoComparar && historialEscaneados.length >= 2 && (() => {
                const prodA = historialEscaneados[indicesComparar[0]] || historialEscaneados[0];
                const prodB = historialEscaneados[indicesComparar[1]] || historialEscaneados[1];
                return (
                  <div className="pt-3 border-t border-[#E2E7EE] dark:border-[#233854] space-y-3">
                    <div className="grid grid-cols-2 gap-2">
                      <select
                        value={indicesComparar[0]}
                        onChange={(e) =>
                          setIndicesComparar([Number(e.target.value), indicesComparar[1]])
                        }
                        className="min-h-[38px] px-2.5 rounded-xl bg-[#F1F3F6] dark:bg-[#0D1726] border border-[#E2E7EE] dark:border-[#233854] text-xs font-bold text-[#102A43] dark:text-[#F5F7FA]"
                        aria-label="Primer producto a comparar"
                      >
                        {historialEscaneados.map((p, i) => (
                          <option key={`a-${i}`} value={i}>
                            {p.nombre}
                          </option>
                        ))}
                      </select>
                      <select
                        value={indicesComparar[1]}
                        onChange={(e) =>
                          setIndicesComparar([indicesComparar[0], Number(e.target.value)])
                        }
                        className="min-h-[38px] px-2.5 rounded-xl bg-[#F1F3F6] dark:bg-[#0D1726] border border-[#E2E7EE] dark:border-[#233854] text-xs font-bold text-[#102A43] dark:text-[#F5F7FA]"
                        aria-label="Segundo producto a comparar"
                      >
                        {historialEscaneados.map((p, i) => (
                          <option key={`b-${i}`} value={i}>
                            {p.nombre}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="rounded-xl border border-[#E2E7EE] dark:border-[#233854] overflow-hidden text-xs tabular-nums">
                      {[
                        { label: 'Calorías (100g)', a: prodA.por100g.kcal !== null ? `${prodA.por100g.kcal} kcal` : '—', b: prodB.por100g.kcal !== null ? `${prodB.por100g.kcal} kcal` : '—' },
                        { label: 'Proteínas', a: prodA.por100g.proteinas !== null ? `${prodA.por100g.proteinas} g` : '—', b: prodB.por100g.proteinas !== null ? `${prodB.por100g.proteinas} g` : '—' },
                        { label: 'Carbohidratos', a: prodA.por100g.carbohidratos !== null ? `${prodA.por100g.carbohidratos} g` : '—', b: prodB.por100g.carbohidratos !== null ? `${prodB.por100g.carbohidratos} g` : '—' },
                        { label: 'Azúcares', a: prodA.por100g.azucares !== null ? `${prodA.por100g.azucares} g` : '—', b: prodB.por100g.azucares !== null ? `${prodB.por100g.azucares} g` : '—' },
                        { label: 'Grasas', a: prodA.por100g.grasas !== null ? `${prodA.por100g.grasas} g` : '—', b: prodB.por100g.grasas !== null ? `${prodB.por100g.grasas} g` : '—' },
                        { label: 'Sal', a: prodA.por100g.sal !== null ? `${prodA.por100g.sal} g` : '—', b: prodB.por100g.sal !== null ? `${prodB.por100g.sal} g` : '—' },
                        { label: 'Nutri-Score', a: prodA.nutriscore || '—', b: prodB.nutriscore || '—' },
                      ].map((fila) => (
                        <div
                          key={fila.label}
                          className="grid grid-cols-3 border-b last:border-b-0 border-[#E2E7EE] dark:border-[#233854]"
                        >
                          <div className="px-3 py-2 bg-[#F1F3F6] dark:bg-[#0D1726] font-bold text-[#334E68] dark:text-[#CBD5E1]">
                            {fila.label}
                          </div>
                          <div className="px-3 py-2 text-center font-black text-[#102A43] dark:text-[#F5F7FA]">
                            {fila.a}
                          </div>
                          <div className="px-3 py-2 text-center font-black text-[#1456A0] dark:text-[#63A4FF]">
                            {fila.b}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })()}
            </section>
          )}

          {errorFood && <FeedbackNotice tipo="error" texto={errorFood} />}

          {!yaBuscoFood && !escaneandoCamara && historialEscaneados.length === 0 && (
            <EmptyState
              icono={IconComida}
              variante="explorar"
              titulo="Escanea o busca un producto"
              descripcion="Usa tu cámara sobre el código de barras o escribe cualquier alimento para ver sus ingredientes, calorías, proteínas, carbohidratos, grasas y Nutri-Score."
              etiquetaAccion="Probar con Harina PAN"
              onAccion={() => buscarAlimentos('Harina PAN')}
            />
          )}

          {yaBuscoFood && !buscandoFood && productosFood.length === 0 && !errorFood && (
            <EmptyState
              icono={IconAlimentos}
              variante="buscar"
              titulo="Sin productos encontrados"
              descripcion="Intenta escaneando de nuevo o buscando con un nombre más general (ej. arroz, leche, avena o marca)."
              etiquetaAccion="Probar con Avena"
              onAccion={() => buscarAlimentos('Avena')}
            />
          )}

          {productosFood.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {productosFood.map((p) => (
                <article
                  key={`${p.codigo}-${p.nombre}`}
                  className={`${AMANO_CARD_CLASS} p-4 space-y-3`}
                >
                  <div className="flex items-start gap-3">
                    {p.imagen ? (
                      <img
                        src={p.imagen}
                        alt={p.nombre}
                        className="w-14 h-14 rounded-xl object-cover bg-[#F1F3F6] dark:bg-[#0D1726] shrink-0"
                        loading="lazy"
                      />
                    ) : (
                      <div className="w-14 h-14 rounded-xl bg-[#F5C928]/20 text-[#8F6A00] dark:text-[#F5C928] flex items-center justify-center shrink-0">
                        <IconAlimentos className="w-5 h-5" />
                      </div>
                    )}

                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-sm font-black text-[#102A43] dark:text-[#F5F7FA] line-clamp-2">
                          {p.nombre}
                        </h3>
                        <div className="flex items-center gap-1 shrink-0">
                          {p.nutriscore && (
                            <span
                              title={`Nutri-Score ${p.nutriscore}`}
                              className={`w-7 h-7 rounded-lg font-black text-xs flex items-center justify-center ${
                                p.nutriscore === 'A' || p.nutriscore === 'B'
                                  ? 'bg-[#1456A0] text-white'
                                  : p.nutriscore === 'C'
                                  ? 'bg-[#F5C928] text-[#102A43]'
                                  : 'bg-[#D7263D] text-white'
                              }`}
                            >
                              {p.nutriscore}
                            </span>
                          )}
                          {p.nova && (
                            <span
                              title={`Grupo NOVA ${p.nova}`}
                              className="px-1.5 h-7 rounded-lg bg-[#F1F3F6] dark:bg-[#0D1726] border border-[#E2E7EE] dark:border-[#233854] text-[10px] font-black text-[#334E68] dark:text-[#CBD5E1] flex items-center justify-center"
                            >
                              N{p.nova}
                            </span>
                          )}
                        </div>
                      </div>
                      <p className="text-xs text-[#334E68] dark:text-[#CBD5E1] truncate">
                        {p.marca} {p.cantidad ? `· ${p.cantidad}` : ''}
                      </p>
                      {p.codigo && (
                        <p className="text-[11px] text-[#627D98] dark:text-[#8EA4BE] font-mono">
                          EAN: {p.codigo}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className={`grid grid-cols-3 sm:grid-cols-6 gap-2 text-center ${AMANO_SUBCARD_CLASS} p-2.5 tabular-nums`}>
                    <div>
                      <div className="text-[10px] text-[#627D98] dark:text-[#8EA4BE]">Kcal</div>
                      <div className="text-xs font-black text-[#102A43] dark:text-[#F5F7FA]">
                        {p.por100g.kcal ?? '—'}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] text-[#627D98] dark:text-[#8EA4BE]">Prot.</div>
                      <div className="text-xs font-black text-[#1456A0] dark:text-[#63A4FF]">
                        {p.por100g.proteinas !== null ? `${p.por100g.proteinas}g` : '—'}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] text-[#627D98] dark:text-[#8EA4BE]">Carb.</div>
                      <div className="text-xs font-black text-[#102A43] dark:text-[#F5F7FA]">
                        {p.por100g.carbohidratos !== null ? `${p.por100g.carbohidratos}g` : '—'}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] text-[#627D98] dark:text-[#8EA4BE]">Azúc.</div>
                      <div className="text-xs font-black text-[#102A43] dark:text-[#F5F7FA]">
                        {p.por100g.azucares !== null ? `${p.por100g.azucares}g` : '—'}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] text-[#627D98] dark:text-[#8EA4BE]">Grasas</div>
                      <div className="text-xs font-black text-[#102A43] dark:text-[#F5F7FA]">
                        {p.por100g.grasas !== null ? `${p.por100g.grasas}g` : '—'}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] text-[#627D98] dark:text-[#8EA4BE]">Sal</div>
                      <div className="text-xs font-black text-[#102A43] dark:text-[#F5F7FA]">
                        {p.por100g.sal !== null ? `${p.por100g.sal}g` : '—'}
                      </div>
                    </div>
                  </div>

                  {/* Ingredientes y alérgenos */}
                  {(p.ingredientes || p.alergenos) && (
                    <div className={`${AMANO_SUBCARD_CLASS} p-3 space-y-1.5`}>
                      {p.ingredientes && (
                        <div>
                          <div className="text-[11px] font-black text-[#102A43] dark:text-[#F5F7FA]">
                            Ingredientes
                          </div>
                          <p className="text-xs text-[#334E68] dark:text-[#CBD5E1] leading-relaxed line-clamp-4">
                            {p.ingredientes}
                          </p>
                        </div>
                      )}
                      {p.alergenos && (
                        <div className="text-[11px] font-bold text-[#8F6A00] dark:text-[#F5C928]">
                          Alérgenos: {p.alergenos}
                        </div>
                      )}
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        registrarEnHistorialEscaner(p);
                        mostrarToast(`«${p.nombre}» guardado en tu historial offline`);
                      }}
                      className="w-full min-h-[42px] rounded-xl bg-[#F1F3F6] dark:bg-[#0D1726] border border-[#E2E7EE] dark:border-[#233854] hover:border-[#1456A0] dark:hover:border-[#63A4FF] text-xs font-bold text-[#102A43] dark:text-[#F5F7FA] flex items-center justify-center gap-1.5 transition active:scale-[0.98]"
                    >
                      <IconHistorial className="w-3.5 h-3.5 text-[#8F6A00] dark:text-[#F5C928]" />
                      <span>Guardar offline</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        agregarALista([
                          { nombre: p.nombre, cantidad: p.cantidad || '1 und', categoria: 'Despensa' },
                        ]);
                        mostrarAviso(`«${p.nombre}» añadido a tu lista de compras.`);
                      }}
                      className="w-full min-h-[42px] rounded-xl border border-[#E2E7EE] dark:border-[#233854] hover:border-[#1456A0] dark:hover:border-[#63A4FF] text-xs font-bold text-[#102A43] dark:text-[#F5F7FA] flex items-center justify-center gap-1.5 transition active:scale-[0.98]"
                    >
                      <IconMas className="w-3.5 h-3.5" />
                      <span>A Lista de Compras</span>
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: LISTA DE COMPRAS CON BÁSICOS EN 1 TOQUE */}
      {tab === 'lista' && (
        <div className="space-y-4">
          <div className={`${AMANO_CARD_CLASS} p-4 space-y-3`}>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const limpio = nuevoItemNombre.trim();
                if (!limpio) return;
                agregarALista([
                  { nombre: limpio, cantidad: nuevoItemCantidad, categoria: nuevoItemCat },
                ]);
                setNuevoItemNombre('');
                setNuevoItemCantidad('');
                mostrarToast(`«${limpio}» añadido a tu lista`);
              }}
              className="grid grid-cols-1 sm:grid-cols-12 gap-2.5"
            >
              <input
                ref={inputCompraRef}
                type="text"
                value={nuevoItemNombre}
                onChange={(e) => setNuevoItemNombre(e.target.value)}
                placeholder="Ej. Tomates, pechuga de pollo, harina..."
                className={`${AMANO_INPUT_CLASS} sm:col-span-5`}
              />
              <input
                type="text"
                value={nuevoItemCantidad}
                onChange={(e) => setNuevoItemCantidad(e.target.value)}
                placeholder="Cantidad (ej. 1 kg)"
                className={`${AMANO_INPUT_CLASS} sm:col-span-2`}
              />
              <select
                value={nuevoItemCat}
                onChange={(e) => setNuevoItemCat(e.target.value)}
                className={`${AMANO_INPUT_CLASS} sm:col-span-3`}
              >
                {CATEGORIAS_COMPRA.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <button
                type="submit"
                className={`${AMANO_BTN_PRIMARY} sm:col-span-2`}
              >
                <IconMas className="w-4 h-4 amano-icon-on-accent" />
                <span>Añadir</span>
              </button>
            </form>

            {/* Básicos del mercado en 1 toque */}
            <div className="space-y-1.5 pt-1 border-t border-[#E2E7EE] dark:border-[#233854]">
              <span className="text-[11px] font-bold text-[#627D98] dark:text-[#8EA4BE]">
                Añadir básicos en 1 toque:
              </span>
              <div className="flex flex-wrap gap-1.5">
                {BASICOS_RAPIDOS.map((b) => {
                  const yaEsta = nombresEnLista.has(b.nombre.toLowerCase());
                  return (
                    <button
                      key={b.nombre}
                      type="button"
                      disabled={yaEsta}
                      onClick={() => {
                        agregarALista([b]);
                        mostrarToast(`«${b.nombre}» agregado a tu lista`);
                      }}
                      className={`min-h-[34px] px-2.5 rounded-lg text-xs font-bold border inline-flex items-center gap-1 transition ${
                        yaEsta
                          ? 'bg-[#1456A0]/12 dark:bg-[#3979C9]/22 border-[#1456A0]/30 dark:border-[#63A4FF]/30 text-[#1456A0] dark:text-[#63A4FF] opacity-85'
                          : 'bg-[#F1F3F6] dark:bg-[#0D1726] border-[#E2E7EE] dark:border-[#233854] text-[#102A43] dark:text-[#F5F7FA] hover:border-[#1456A0] dark:hover:border-[#63A4FF]'
                      }`}
                    >
                      {yaEsta ? <IconCheck className="w-3 h-3" /> : <IconMas className="w-3 h-3" />}
                      <span>{b.nombre}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Buscador instantáneo + filtros y acciones rápidas de la lista */}
          {listaCompras.length > 0 && (
            <div className="space-y-2.5">
              <div className="relative">
                <IconBuscar className="w-4 h-4 text-[#1456A0] dark:text-[#63A4FF] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={busquedaLista}
                  onChange={(e) => setBusquedaLista(e.target.value)}
                  placeholder="Filtrar lista de compras mientras escribes..."
                  className="w-full min-h-[42px] pl-10 pr-9 rounded-xl bg-white dark:bg-[#14243A] border border-[#E2E7EE] dark:border-[#233854] text-sm text-[#102A43] dark:text-[#F5F7FA] placeholder:text-[#627D98] dark:placeholder:text-[#8EA4BE] focus:border-[#1456A0] dark:focus:border-[#63A4FF] focus:outline-none"
                />
                {busquedaLista && (
                  <button
                    type="button"
                    onClick={() => setBusquedaLista('')}
                    className="absolute right-2 top-1/2 -translate-y-1/2 w-7 h-7 rounded-lg flex items-center justify-center text-[#627D98] dark:text-[#8EA4BE]"
                    aria-label="Limpiar búsqueda"
                  >
                    <IconCerrar className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  {(
                    [
                      { id: 'todos', label: `Todos (${listaCompras.length})` },
                      {
                        id: 'pendientes',
                        label: `Por comprar (${listaCompras.filter((i) => !i.comprado).length})`,
                      },
                      {
                        id: 'comprados',
                        label: `Listos (${listaCompras.filter((i) => i.comprado).length})`,
                      },
                    ] as const
                  ).map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setFiltroLista(f.id)}
                      className={`min-h-[36px] px-3 rounded-xl text-xs font-bold border tabular-nums transition ${
                        filtroLista === f.id
                          ? 'bg-[#1456A0] dark:bg-[#3979C9] text-white border-transparent'
                          : 'bg-white dark:bg-[#14243A] text-[#334E68] dark:text-[#CBD5E1] border-[#E2E7EE] dark:border-[#233854]'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={copiarListaTexto}
                    className="min-h-[36px] px-3 rounded-xl border border-[#E2E7EE] dark:border-[#233854] text-xs font-bold text-[#102A43] dark:text-[#F5F7FA] flex items-center gap-1.5 hover:border-[#1456A0] dark:hover:border-[#63A4FF]"
                  >
                    <IconCopiar className="w-3.5 h-3.5" />
                    <span>Copiar</span>
                  </button>
                  {listaCompras.some((i) => i.comprado) && (
                    <button
                      type="button"
                      onClick={() => {
                        const respaldo = [...listaCompras];
                        const cant = listaCompras.filter((i) => i.comprado).length;
                        setListaCompras((prev) => prev.filter((i) => !i.comprado));
                        mostrarToast({
                          mensaje: `${cant} ${cant === 1 ? 'producto marcado eliminado' : 'productos marcados eliminados'}`,
                          tipo: 'alerta',
                          deshacer: () => {
                            setListaCompras(respaldo);
                            mostrarToast('Productos restaurados');
                          },
                        });
                      }}
                      className="min-h-[36px] px-3 rounded-xl border border-[#E2E7EE] dark:border-[#233854] text-xs font-bold text-[#D7263D] dark:text-[#E34A59]"
                    >
                      Limpiar marcados
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}

          {(() => {
            const q = busquedaLista.trim().toLowerCase();
            const itemsVisibles = listaCompras.filter((item) => {
              if (filtroLista === 'pendientes' && item.comprado) return false;
              if (filtroLista === 'comprados' && !item.comprado) return false;
              if (
                q &&
                !item.nombre.toLowerCase().includes(q) &&
                !item.categoria.toLowerCase().includes(q)
              ) {
                return false;
              }
              return true;
            });

            if (listaCompras.length === 0) {
              return (
                <EmptyState
                  icono={IconListaCompras}
                  variante="crear"
                  titulo="Tu lista de compras está vacía"
                  descripcion="Agrega tu primer producto, carga los básicos del mercado en un toque o envía ingredientes desde cualquier receta."
                  etiquetaAccion="Agregar primer producto"
                  onAccion={() => {
                    inputCompraRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    inputCompraRef.current?.focus();
                  }}
                  accionSecundaria={{
                    etiqueta: 'Añadir 4 básicos',
                    onClick: () => {
                      agregarALista(BASICOS_RAPIDOS.slice(0, 4));
                      mostrarToast('Se añadieron 4 productos básicos a tu lista');
                    },
                  }}
                />
              );
            }

            if (itemsVisibles.length === 0) {
              return (
                <EmptyState
                  icono={IconListaCompras}
                  variante="buscar"
                  titulo="Sin productos en este filtro"
                  descripcion="No hay elementos que coincidan con tu búsqueda o estado seleccionado."
                  etiquetaAccion="Mostrar toda la lista"
                  onAccion={() => {
                    setBusquedaLista('');
                    setFiltroLista('todos');
                  }}
                />
              );
            }

            return (
              <div className={`${AMANO_CARD_CLASS} divide-y divide-[#E2E7EE] dark:divide-[#233854] overflow-hidden`}>
                {itemsVisibles.map((item) => {
                  const editando = editandoItemId === item.id;
                  const toggleItem = () =>
                    setListaCompras((prev) =>
                      prev.map((i) => (i.id === item.id ? { ...i, comprado: !i.comprado } : i))
                    );
                  const eliminarItem = () => {
                    const idx = listaCompras.findIndex((i) => i.id === item.id);
                    setListaCompras((prev) => prev.filter((i) => i.id !== item.id));
                    mostrarToast({
                      mensaje: `«${item.nombre}» eliminado`,
                      tipo: 'alerta',
                      deshacer: () => {
                        setListaCompras((prev) => {
                          if (prev.some((x) => x.id === item.id)) return prev;
                          const pos = Math.min(Math.max(0, idx), prev.length);
                          return [...prev.slice(0, pos), item, ...prev.slice(pos)];
                        });
                        mostrarToast('Producto restaurado');
                      },
                    });
                  };

                  return (
                    <SwipeableRow
                      key={item.id}
                      onSwipeRight={editando ? undefined : toggleItem}
                      onSwipeLeft={editando ? undefined : eliminarItem}
                      etiquetaDerecha={item.comprado ? 'Pendiente' : 'Comprado'}
                      etiquetaIzquierda="Eliminar"
                    >
                      <div className="p-3.5 flex items-center justify-between gap-2.5 amano-card-enter">
                        {editando ? (
                          <form
                            onSubmit={(e) => {
                              e.preventDefault();
                              const nom = edicionItemNombre.trim();
                              if (!nom) {
                                setEditandoItemId(null);
                                return;
                              }
                              setListaCompras((prev) =>
                                prev.map((i) =>
                                  i.id === item.id
                                    ? { ...i, nombre: nom, cantidad: edicionItemCant.trim() }
                                    : i
                                )
                              );
                              setEditandoItemId(null);
                              mostrarToast('Producto actualizado');
                            }}
                            className="flex flex-wrap sm:flex-nowrap items-center gap-2 flex-1"
                          >
                            <input
                              type="text"
                              autoFocus
                              value={edicionItemNombre}
                              onChange={(e) => setEdicionItemNombre(e.target.value)}
                              className="flex-1 min-w-[120px] min-h-[40px] px-3 rounded-xl bg-[#F1F3F6] dark:bg-[#0D1726] border border-[#1456A0] dark:border-[#63A4FF] text-sm font-bold text-[#102A43] dark:text-[#F5F7FA]"
                            />
                            <input
                              type="text"
                              value={edicionItemCant}
                              onChange={(e) => setEdicionItemCant(e.target.value)}
                              placeholder="Cantidad"
                              className="w-24 min-h-[40px] px-2.5 rounded-xl bg-[#F1F3F6] dark:bg-[#0D1726] border border-[#E2E7EE] dark:border-[#233854] text-xs font-bold text-[#102A43] dark:text-[#F5F7FA]"
                            />
                            <button
                              type="submit"
                              className="min-h-[40px] px-3 rounded-xl bg-[#1456A0] dark:bg-[#3979C9] text-white text-xs font-black"
                            >
                              Guardar
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditandoItemId(null)}
                              className="min-h-[40px] min-w-[40px] rounded-xl bg-[#F1F3F6] dark:bg-[#0D1726] text-[#334E68] dark:text-[#CBD5E1] flex items-center justify-center"
                              aria-label="Cancelar"
                            >
                              <IconCerrar className="w-4 h-4" />
                            </button>
                          </form>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={toggleItem}
                              className="flex items-center gap-3 min-w-0 flex-1 text-left"
                            >
                              <span
                                className={`w-6 h-6 rounded-lg border flex items-center justify-center shrink-0 transition ${
                                  item.comprado
                                    ? 'bg-[#1456A0] dark:bg-[#3979C9] border-[#1456A0] dark:border-[#3979C9] text-white amano-check-pop'
                                    : 'border-[#CBD5E1] dark:border-[#334E68]'
                                }`}
                              >
                                {item.comprado && <IconCheck className="w-3.5 h-3.5 amano-icon-on-accent" />}
                              </span>
                              <div className="min-w-0">
                                <div
                                  className={`text-sm font-bold truncate ${
                                    item.comprado
                                      ? 'line-through text-[#627D98]/65 dark:text-[#8EA4BE]/50'
                                      : 'text-[#102A43] dark:text-[#F5F7FA]'
                                  }`}
                                >
                                  {item.nombre}
                                </div>
                                <div className="text-[11px] text-[#627D98] dark:text-[#8EA4BE]">
                                  {item.categoria} {item.cantidad ? `· ${item.cantidad}` : ''}
                                </div>
                              </div>
                            </button>

                            <div className="flex items-center gap-0.5 shrink-0">
                              <button
                                type="button"
                                onClick={() => {
                                  setEditandoItemId(item.id);
                                  setEdicionItemNombre(item.nombre);
                                  setEdicionItemCant(item.cantidad);
                                }}
                                className="min-h-[38px] min-w-[38px] rounded-lg text-[#627D98] dark:text-[#8EA4BE] hover:text-[#102A43] dark:hover:text-[#F5F7FA] flex items-center justify-center"
                                aria-label={`Editar ${item.nombre}`}
                              >
                                <IconEditar className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={eliminarItem}
                                className="min-h-[38px] min-w-[38px] rounded-lg text-[#627D98] dark:text-[#8EA4BE] hover:text-[#D7263D] dark:hover:text-[#E34A59] flex items-center justify-center"
                                aria-label={`Eliminar ${item.nombre}`}
                              >
                                <IconEliminar className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </>
                        )}
                      </div>
                    </SwipeableRow>
                  );
                })}
              </div>
            );
          })()}
        </div>
      )}

      {/* MODAL DETALLE DE RECETA CON MODO COCINA Y TEMPORIZADOR */}
      <BottomSheetModal
        abierto={Boolean(recetaDetalle)}
        onCerrar={cerrarReceta}
        titulo={recetaDetalle?.nombre || ''}
        subtitulo={
          recetaDetalle
            ? `${recetaDetalle.categoria} · ${recetaDetalle.tiempoMin} min · ~${recetaDetalle.caloriasPorcion} kcal/porción`
            : ''
        }
        maxWidthClass="sm:max-w-xl"
      >
        {recetaDetalle && (
          <div className="space-y-4">
            {/* Barra interactiva: Porciones + Temporizador de cocina */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div className={`flex items-center justify-between gap-2 p-3 ${AMANO_SUBCARD_CLASS}`}>
                <span className="text-xs font-bold text-[#102A43] dark:text-[#F5F7FA]">
                  Porciones
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setPorcionesDetalle((p) => Math.max(1, p - 1))}
                    className="w-9 h-9 rounded-lg bg-white dark:bg-[#14243A] border border-[#E2E7EE] dark:border-[#233854] flex items-center justify-center text-[#102A43] dark:text-[#F5F7FA]"
                    aria-label="Restar porción"
                  >
                    <IconMenos className="w-4 h-4" />
                  </button>
                  <span className="w-8 text-center text-base font-black text-[#1456A0] dark:text-[#63A4FF] tabular-nums">
                    {porcionesDetalle}
                  </span>
                  <button
                    type="button"
                    onClick={() => setPorcionesDetalle((p) => Math.min(20, p + 1))}
                    className="w-9 h-9 rounded-lg bg-white dark:bg-[#14243A] border border-[#E2E7EE] dark:border-[#233854] flex items-center justify-center text-[#102A43] dark:text-[#F5F7FA]"
                    aria-label="Sumar porción"
                  >
                    <IconMas className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 p-3 rounded-xl bg-[#102A43] dark:bg-[#0D1726] text-white border border-[#233854]">
                <div className="flex items-center gap-2 min-w-0">
                  <IconRecientes className="w-4 h-4 text-[#F5C928] shrink-0" />
                  <span className="text-lg font-black tabular-nums">
                    {formatearTimer(timerSeg)}
                  </span>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setTimerSeg((s) => s + 60)}
                    className="h-8 px-2 rounded-lg bg-[#1456A0] text-[11px] font-bold text-white"
                    title="Añadir 1 minuto"
                  >
                    +1m
                  </button>
                  <button
                    type="button"
                    onClick={() => setTimerActivo((a) => !a)}
                    className="w-8 h-8 rounded-lg bg-[#F5C928] text-[#102A43] flex items-center justify-center"
                    aria-label={timerActivo ? 'Pausar temporizador' : 'Iniciar temporizador'}
                  >
                    {timerActivo ? <IconPausa className="w-4 h-4" /> : <IconPlay className="w-4 h-4" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setTimerActivo(false);
                      setTimerSeg(recetaDetalle.tiempoMin * 60);
                    }}
                    className="w-8 h-8 rounded-lg bg-white/12 text-white flex items-center justify-center"
                    aria-label="Reiniciar temporizador"
                  >
                    <IconReiniciar className="w-3.5 h-3.5 amano-icon-on-accent" />
                  </button>
                </div>
              </div>
            </div>

            {/* Ingredientes interactivos (tocar para marcar listo) */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-black uppercase tracking-wider text-[#1456A0] dark:text-[#63A4FF]">
                  Ingredientes (toca para tachar)
                </h4>
                <span className="text-[11px] font-bold text-[#627D98] dark:text-[#8EA4BE] tabular-nums">
                  {ingMarcados.size}/{recetaDetalle.ingredientes.length}
                </span>
              </div>
              <ul className="divide-y divide-[#E2E7EE] dark:divide-[#233854]">
                {recetaDetalle.ingredientes.map((ing) => {
                  const factor = porcionesDetalle / recetaDetalle.porcionesBase;
                  const cant = Number((ing.cantidad * factor).toFixed(1));
                  const listo = ingMarcados.has(ing.nombre);
                  return (
                    <li key={ing.nombre}>
                      <button
                        type="button"
                        onClick={() =>
                          setIngMarcados((prev) => {
                            const next = new Set(prev);
                            if (next.has(ing.nombre)) next.delete(ing.nombre);
                            else next.add(ing.nombre);
                            return next;
                          })
                        }
                        className="w-full py-2.5 flex items-center justify-between gap-2 text-sm text-left"
                      >
                        <span className="flex items-center gap-2.5 min-w-0">
                          <span
                            className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition ${
                              listo
                                ? 'bg-[#1456A0] dark:bg-[#3979C9] border-[#1456A0] dark:border-[#3979C9] text-white'
                                : 'border-[#CBD5E1] dark:border-[#334E68]'
                            }`}
                          >
                            {listo && <IconCheck className="w-3 h-3 amano-icon-on-accent" />}
                          </span>
                          <span
                            className={
                              listo
                                ? 'line-through text-[#627D98]/65 dark:text-[#8EA4BE]/50'
                                : 'text-[#102A43] dark:text-[#F5F7FA]'
                            }
                          >
                            {ing.nombre}
                          </span>
                        </span>
                        <span className="font-bold text-[#1456A0] dark:text-[#63A4FF] tabular-nums shrink-0">
                          {cant} {ing.unidad}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>

            {/* Pasos interactivos */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-black uppercase tracking-wider text-[#1456A0] dark:text-[#63A4FF]">
                  Preparación paso a paso
                </h4>
                <span className="text-[11px] font-bold text-[#627D98] dark:text-[#8EA4BE] tabular-nums">
                  {pasosMarcados.size}/{recetaDetalle.pasos.length} hechos
                </span>
              </div>
              <ol className="space-y-2">
                {recetaDetalle.pasos.map((paso, idx) => {
                  const hecho = pasosMarcados.has(idx);
                  return (
                    <li key={idx}>
                      <button
                        type="button"
                        onClick={() =>
                          setPasosMarcados((prev) => {
                            const next = new Set(prev);
                            if (next.has(idx)) next.delete(idx);
                            else next.add(idx);
                            return next;
                          })
                        }
                        className={`w-full p-2.5 rounded-xl border text-left flex items-start gap-2.5 text-sm transition ${
                          hecho
                            ? 'bg-[#1456A0]/10 dark:bg-[#3979C9]/18 border-[#1456A0]/30 dark:border-[#63A4FF]/30 text-[#334E68] dark:text-[#CBD5E1]'
                            : 'bg-white dark:bg-[#14243A] border-[#E2E7EE] dark:border-[#233854] text-[#102A43] dark:text-[#F5F7FA]'
                        }`}
                      >
                        <span
                          className={`w-6 h-6 rounded-lg text-xs font-black flex items-center justify-center shrink-0 mt-0.5 tabular-nums ${
                            hecho
                              ? 'bg-[#1456A0] dark:bg-[#3979C9] text-white'
                              : 'bg-[#102A43] dark:bg-[#1B2F4A] text-white'
                          }`}
                        >
                          {hecho ? <IconCheck className="w-3.5 h-3.5 amano-icon-on-accent" /> : idx + 1}
                        </span>
                        <span className={`leading-relaxed ${hecho ? 'line-through opacity-75' : ''}`}>
                          {paso}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ol>
            </div>

            <button
              type="button"
              onClick={() => {
                const factor = porcionesDetalle / recetaDetalle.porcionesBase;
                agregarALista(
                  recetaDetalle.ingredientes.map((ing) => ({
                    nombre: ing.nombre,
                    cantidad: `${Number((ing.cantidad * factor).toFixed(1))} ${ing.unidad}`,
                    categoria: ing.categoriaLista,
                  }))
                );
                cerrarReceta();
                mostrarAviso(`Ingredientes de «${recetaDetalle.nombre}» agregados a tu Lista de Compras.`);
              }}
              className={`${AMANO_BTN_PRIMARY} w-full min-h-[48px]`}
            >
              <IconListaCompras className="w-4 h-4 amano-icon-on-accent" />
              <span>Enviar ingredientes a Lista de Compras</span>
            </button>
          </div>
        )}
      </BottomSheetModal>
    </div>
  );
};
