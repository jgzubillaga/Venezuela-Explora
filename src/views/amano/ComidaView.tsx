/**
 * Módulo 3: Comida A MANO
 * - Recetario en español filtrable por ingredientes disponibles + escalador de porciones + modo cocina interactivo con temporizador
 * - Buscador nutricional en vivo (Open Food Facts vía backend cacheado)
 * - Lista de compras persistente por categorías + básicos en 1 toque (localStorage + copiar para WhatsApp)
 * - Acceso directo al Conversor de cocina y horno unificado en Calculadora A MANO
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeftRight,
  ArrowRight,
  Camera,
  Check,
  ChefHat,
  Clock,
  Copy,
  History,
  Loader2,
  Minus,
  Pause,
  Pencil,
  Play,
  Plus,
  RotateCcw,
  Scale,
  ScanBarcode,
  Search,
  ShoppingBasket,
  Timer,
  Trash2,
  UtensilsCrossed,
  Video,
  Wheat,
  X,
} from 'lucide-react';
import {
  INGREDIENTES_FILTRO,
  RECETAS_AMANO,
  RecetaAMano,
} from '../../data/recetasAmanoData';
import { VistaActiva } from '../../config/toolRegistry';
import { ScannerController } from '../../services/scannerService';
import { buscarProducto, normalizarCodigoBarras } from '../../services/productService';
import {
  BottomSheetModal,
  EmptyState,
  FeedbackNotice,
  OfflineStatusPill,
  PageHeader,
} from '../../components/ui/DesignSystem';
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
    { id: 'nutricion', label: 'Escáner', icono: ScanBarcode },
    { id: 'recetas', label: 'Recetas', icono: UtensilsCrossed },
    { id: 'lista', label: `Lista (${listaCompras.filter((i) => !i.comprado).length})`, icono: ShoppingBasket },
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
    <div className="space-y-5">
      <PageHeader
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
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-2">
          {tabs.map((t) => {
            const Icono = t.icono;
            const activo = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`min-h-[44px] px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition flex items-center gap-2 border ${
                  activo
                    ? 'bg-[#2563EB] dark:bg-[#3B82F6] text-white border-[#2563EB] dark:border-[#3B82F6]'
                    : 'bg-white dark:bg-[#1E293B] text-[#0F172A] dark:text-[#F8FAFC] border-[#E2E8F0] dark:border-[#334155] hover:border-[#2563EB]'
                }`}
              >
                <Icono className="w-4 h-4" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>

        {onCambiarVista && (
          <button
            type="button"
            onClick={() => onCambiarVista('calculadora', 'tab=unidades')}
            className="min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-bold border border-[#E2E8F0] dark:border-[#334155] bg-[#F1F5F9] dark:bg-[#0F172A] text-[#2563EB] dark:text-[#60A5FA] hover:border-[#2563EB] inline-flex items-center gap-1.5 transition"
          >
            <Scale className="w-3.5 h-3.5" />
            <span>Conversor cocina y horno</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* TAB 1: RECETARIO POR INGREDIENTES */}
      {tab === 'recetas' && (
        <div className="space-y-4">
          <div className="bg-white dark:bg-[#1E293B] rounded-2xl border border-[#E2E8F0] dark:border-[#334155] p-4 space-y-3">
            <div className="flex flex-col sm:flex-row gap-2.5">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-[#2563EB] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={busquedaReceta}
                  onChange={(e) => setBusquedaReceta(e.target.value)}
                  placeholder="Busca una receta o ingrediente (ej. arepa, pollo, pasta)..."
                  className="w-full min-h-[44px] pl-10 pr-4 rounded-xl bg-[#F1F5F9] dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#334155] text-sm text-[#0F172A] dark:text-[#F8FAFC]"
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
                        ? 'bg-[#2563EB] dark:bg-[#3B82F6] text-white border-[#2563EB]'
                        : 'bg-[#F1F5F9] dark:bg-[#0F172A] text-[#0F172A] dark:text-[#F8FAFC] border-[#E2E8F0] dark:border-[#334155]'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[#475569] dark:text-[#CBD5E1]">
                  ¿Qué ingredientes tienes a mano? (toca para filtrar)
                </span>
                {ingredientesActivos.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setIngredientesActivos([])}
                    className="text-xs font-bold text-[#2563EB] dark:text-[#60A5FA] hover:underline"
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
                          ? 'bg-[#2563EB] text-white border-[#2563EB]'
                          : 'bg-transparent text-[#0F172A] dark:text-[#F8FAFC] border-[#E2E8F0] dark:border-[#334155] hover:border-[#2563EB]'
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
                  className="text-left bg-white dark:bg-[#1E293B] rounded-2xl border border-[#E2E8F0] dark:border-[#334155] hover:border-[#2563EB] dark:hover:border-[#60A5FA] p-4 transition flex flex-col justify-between gap-3 group"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-[11px] font-bold text-[#2563EB] dark:text-[#60A5FA]">
                      <span>{receta.categoria}</span>
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <Clock className="w-3.5 h-3.5" />
                        {receta.tiempoMin} min
                      </span>
                    </div>
                    <h3 className="text-base font-black text-[#0F172A] dark:text-[#F8FAFC] group-hover:text-[#2563EB] dark:group-hover:text-[#60A5FA] transition-colors">
                      {receta.nombre}
                    </h3>
                    <p className="text-xs text-[#475569] dark:text-[#CBD5E1] leading-relaxed line-clamp-2">
                      {receta.resumen}
                    </p>
                  </div>

                  <div className="pt-2.5 border-t border-[#F1F5F9] dark:border-[#334155] flex items-center justify-between text-xs text-[#475569] dark:text-[#CBD5E1] tabular-nums">
                    <span>
                      {receta.porcionesBase} porc. · ~{receta.caloriasPorcion} kcal
                    </span>
                    {coincidencias > 0 ? (
                      <span className="font-bold text-[#2563EB] dark:text-[#60A5FA]">
                        {coincidencias}/{receta.ingredientes.length} ing.
                      </span>
                    ) : (
                      <span className="font-bold text-[#2563EB] dark:text-[#60A5FA]">Cocinar →</span>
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
        <div className="space-y-4">
          {/* Tarjeta principal destacada del Escáner */}
          <div className="bg-white dark:bg-[#1E293B] rounded-2xl border border-[#E2E8F0] dark:border-[#334155] shadow-sm p-4 sm:p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="w-12 h-12 rounded-2xl bg-[#F59E0B]/15 text-[#D97706] dark:text-[#FBBF24] flex items-center justify-center shrink-0">
                  <ScanBarcode className="w-6 h-6" />
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-base sm:text-lg font-black text-[#0F172A] dark:text-[#F8FAFC] leading-tight">
                      Escáner de productos
                    </h2>
                    <OfflineStatusPill compacto />
                  </div>
                  <p className="text-xs sm:text-sm text-[#475569] dark:text-[#CBD5E1] mt-0.5">
                    Escanea un código de barras con la cámara o escribe el nombre para ver ingredientes, calorías y Nutri-Score.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => (escaneandoCamara ? detenerCamara() : iniciarCamara())}
                className={`min-h-[46px] px-4 py-2.5 rounded-xl font-black text-sm inline-flex items-center justify-center gap-2 shrink-0 active:scale-[0.98] transition-all duration-150 ${
                  escaneandoCamara
                    ? 'bg-rose-600 hover:bg-rose-700 text-white'
                    : 'bg-[#F59E0B] hover:bg-[#D97706] text-slate-950 shadow-sm'
                }`}
              >
                {escaneandoCamara ? (
                  <>
                    <X className="w-4 h-4" />
                    <span>Detener cámara</span>
                  </>
                ) : (
                  <>
                    <Camera className="w-4 h-4" />
                    <span>Escanear con cámara</span>
                  </>
                )}
              </button>
            </div>

            {/* Visor de cámara en vivo (BarcodeDetector + html5-qrcode) */}
            {escaneandoCamara && (
              <div className="rounded-2xl overflow-hidden border border-[#F59E0B]/40 bg-[#0F172A] space-y-2 p-3">
                <div className="flex items-center justify-between text-xs text-slate-200 px-1">
                  <span className="inline-flex items-center gap-1.5 font-bold">
                    <Video className="w-3.5 h-3.5 text-[#FBBF24]" />
                    <span>Apunta al código de barras del empaque</span>
                  </span>
                  {motorCamara && (
                    <span className="text-[11px] font-bold text-slate-400">{motorCamara}</span>
                  )}
                </div>
                <div
                  id="comida-barcode-scanner"
                  className="w-full min-h-[240px] max-h-[320px] rounded-xl overflow-hidden bg-black flex items-center justify-center"
                />
              </div>
            )}

            {errorCamara && (
              <div className="rounded-xl border border-[#F59E0B]/40 bg-[#F59E0B]/10 p-3 text-xs text-[#92400E] dark:text-[#FDE68A] flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-[#F59E0B] shrink-0 mt-0.5" />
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
                <Search className="w-4 h-4 text-[#2563EB] dark:text-[#60A5FA] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  ref={inputFoodRef}
                  type="search"
                  value={queryFood}
                  onChange={(e) => setQueryFood(e.target.value)}
                  placeholder="Código de barras o nombre (ej. Harina PAN, 7591011000045)..."
                  className="w-full min-h-[46px] pl-10 pr-4 rounded-xl bg-[#F1F5F9] dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#334155] focus:border-[#2563EB] dark:focus:border-[#60A5FA] focus:outline-none text-base sm:text-sm text-[#0F172A] dark:text-[#F8FAFC]"
                />
              </div>
              <button
                type="submit"
                disabled={buscandoFood || queryFood.trim().length < 2}
                className="min-h-[46px] px-5 rounded-xl bg-[#2563EB] dark:bg-[#3B82F6] hover:bg-[#1D4ED8] text-white font-black text-sm flex items-center justify-center gap-2 disabled:opacity-50 active:scale-[0.98] transition"
              >
                {buscandoFood ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
                <span>Consultar</span>
              </button>
            </form>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-[#F1F5F9] dark:border-[#334155]">
              <div className="flex flex-wrap items-center gap-1.5 text-xs">
                <span className="text-[#475569] dark:text-[#CBD5E1] font-bold">Pruebas rápidas:</span>
                {['Harina PAN', 'Avena', 'Atún', 'Yogurt', 'Chocolate'].map((ej) => (
                  <button
                    key={ej}
                    type="button"
                    onClick={() => buscarAlimentos(ej)}
                    className="min-h-[34px] px-2.5 rounded-lg bg-[#F1F5F9] dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#334155] font-bold text-[#0F172A] dark:text-[#F8FAFC] hover:border-[#2563EB] transition"
                  >
                    {ej}
                  </button>
                ))}
              </div>

              {onCambiarVista && (
                <button
                  type="button"
                  onClick={() => onCambiarVista('economia', 'tab=comparador&seccion=escaner')}
                  className="text-xs font-bold text-[#2563EB] dark:text-[#60A5FA] hover:underline inline-flex items-center gap-1"
                >
                  <span>Comparar precios comunitarios</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Historial offline de los últimos 5 productos escaneados + comparador rápido */}
          {historialEscaneados.length > 0 && (
            <section className="bg-white dark:bg-[#1E293B] rounded-2xl border border-[#E2E8F0] dark:border-[#334155] p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <History className="w-4 h-4 text-[#D97706] dark:text-[#FBBF24]" />
                  <h3 className="text-xs sm:text-sm font-black text-[#0F172A] dark:text-[#F8FAFC]">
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
                          ? 'bg-[#2563EB] dark:bg-[#3B82F6] text-white border-transparent'
                          : 'bg-[#F1F5F9] dark:bg-[#0F172A] text-[#0F172A] dark:text-[#F8FAFC] border-[#E2E8F0] dark:border-[#334155] hover:border-[#2563EB]'
                      }`}
                    >
                      <ArrowLeftRight className="w-3.5 h-3.5" />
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
                    className="text-[11px] font-bold text-[#64748B] dark:text-[#94A3B8] hover:text-rose-600 inline-flex items-center gap-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Limpiar</span>
                  </button>
                </div>
              </div>

              <div className="flex gap-2 overflow-x-auto scrollbar-none pb-1">
                {historialEscaneados.map((item, idx) => (
                  <div
                    key={`${item.codigo}-${item.nombre}-${idx}`}
                    className="min-w-[180px] max-w-[220px] shrink-0 p-2.5 rounded-xl bg-[#F8FAFC] dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#334155] hover:border-[#2563EB] dark:hover:border-[#60A5FA] transition flex items-start justify-between gap-2"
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
                      <div className="text-xs font-black text-[#0F172A] dark:text-[#F8FAFC] truncate">
                        {item.nombre}
                      </div>
                      <div className="text-[11px] text-[#64748B] dark:text-[#94A3B8] truncate">
                        {item.marca}
                      </div>
                      <div className="mt-1 flex items-center gap-1.5 text-[10px] font-bold tabular-nums">
                        <span className="text-[#2563EB] dark:text-[#60A5FA]">
                          {item.por100g.kcal ?? '—'} kcal
                        </span>
                        {item.nutriscore && (
                          <span className="px-1.5 py-0.2 rounded bg-[#E2E8F0] dark:bg-[#1E293B] text-[#0F172A] dark:text-[#F8FAFC]">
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
                      className="w-6 h-6 rounded-md text-[#94A3B8] hover:text-rose-600 flex items-center justify-center shrink-0"
                      aria-label={`Quitar ${item.nombre} del historial`}
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>

              {/* Comparador lado a lado de 2 productos guardados */}
              {modoComparar && historialEscaneados.length >= 2 && (() => {
                const prodA = historialEscaneados[indicesComparar[0]] || historialEscaneados[0];
                const prodB = historialEscaneados[indicesComparar[1]] || historialEscaneados[1];
                return (
                  <div className="pt-3 border-t border-[#F1F5F9] dark:border-[#334155] space-y-3">
                    <div className="grid grid-cols-2 gap-2">
                      <select
                        value={indicesComparar[0]}
                        onChange={(e) =>
                          setIndicesComparar([Number(e.target.value), indicesComparar[1]])
                        }
                        className="min-h-[38px] px-2.5 rounded-xl bg-[#F1F5F9] dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#334155] text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC]"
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
                        className="min-h-[38px] px-2.5 rounded-xl bg-[#F1F5F9] dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#334155] text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC]"
                        aria-label="Segundo producto a comparar"
                      >
                        {historialEscaneados.map((p, i) => (
                          <option key={`b-${i}`} value={i}>
                            {p.nombre}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="rounded-xl border border-[#E2E8F0] dark:border-[#334155] overflow-hidden text-xs tabular-nums">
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
                          className="grid grid-cols-3 border-b last:border-b-0 border-[#E2E8F0] dark:border-[#334155]"
                        >
                          <div className="px-3 py-2 bg-[#F8FAFC] dark:bg-[#0F172A] font-bold text-[#475569] dark:text-[#CBD5E1]">
                            {fila.label}
                          </div>
                          <div className="px-3 py-2 text-center font-black text-[#0F172A] dark:text-[#F8FAFC]">
                            {fila.a}
                          </div>
                          <div className="px-3 py-2 text-center font-black text-[#2563EB] dark:text-[#60A5FA]">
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
              icono={ChefHat}
              variante="explorar"
              titulo="Escanea o busca un producto"
              descripcion="Usa tu cámara sobre el código de barras o escribe cualquier alimento para ver sus ingredientes, calorías, proteínas, carbohidratos, grasas y Nutri-Score."
              etiquetaAccion="Probar con Harina PAN"
              onAccion={() => buscarAlimentos('Harina PAN')}
            />
          )}

          {yaBuscoFood && !buscandoFood && productosFood.length === 0 && !errorFood && (
            <EmptyState
              icono={Wheat}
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
                  className="bg-white dark:bg-[#1E293B] rounded-2xl border border-[#E2E8F0] dark:border-[#334155] shadow-sm p-4 space-y-3"
                >
                  <div className="flex items-start gap-3">
                    {p.imagen ? (
                      <img
                        src={p.imagen}
                        alt={p.nombre}
                        className="w-14 h-14 rounded-xl object-cover bg-[#F1F5F9] shrink-0"
                        loading="lazy"
                      />
                    ) : (
                      <div className="w-14 h-14 rounded-xl bg-[#F59E0B]/14 text-[#D97706] dark:text-[#FBBF24] flex items-center justify-center shrink-0">
                        <Wheat className="w-5 h-5" />
                      </div>
                    )}

                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-sm font-black text-[#0F172A] dark:text-[#F8FAFC] line-clamp-2">
                          {p.nombre}
                        </h3>
                        <div className="flex items-center gap-1 shrink-0">
                          {p.nutriscore && (
                            <span
                              title={`Nutri-Score ${p.nutriscore}`}
                              className={`w-7 h-7 rounded-lg font-black text-xs flex items-center justify-center ${
                                p.nutriscore === 'A' || p.nutriscore === 'B'
                                  ? 'bg-[#10B981] text-white'
                                  : p.nutriscore === 'C'
                                  ? 'bg-[#F59E0B] text-slate-950'
                                  : 'bg-rose-600 text-white'
                              }`}
                            >
                              {p.nutriscore}
                            </span>
                          )}
                          {p.nova && (
                            <span
                              title={`Grupo NOVA ${p.nova}`}
                              className="px-1.5 h-7 rounded-lg bg-[#F1F5F9] dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#334155] text-[10px] font-black text-[#475569] dark:text-[#CBD5E1] flex items-center justify-center"
                            >
                              N{p.nova}
                            </span>
                          )}
                        </div>
                      </div>
                      <p className="text-xs text-[#475569] dark:text-[#CBD5E1] truncate">
                        {p.marca} {p.cantidad ? `· ${p.cantidad}` : ''}
                      </p>
                      {p.codigo && (
                        <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8] font-mono">
                          EAN: {p.codigo}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 text-center bg-[#F1F5F9] dark:bg-[#0F172A] rounded-xl p-2.5 tabular-nums">
                    <div>
                      <div className="text-[10px] text-[#64748B] dark:text-[#94A3B8]">Kcal</div>
                      <div className="text-xs font-black text-[#0F172A] dark:text-[#F8FAFC]">
                        {p.por100g.kcal ?? '—'}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] text-[#64748B] dark:text-[#94A3B8]">Prot.</div>
                      <div className="text-xs font-black text-[#2563EB] dark:text-[#60A5FA]">
                        {p.por100g.proteinas !== null ? `${p.por100g.proteinas}g` : '—'}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] text-[#64748B] dark:text-[#94A3B8]">Carb.</div>
                      <div className="text-xs font-black text-[#0F172A] dark:text-[#F8FAFC]">
                        {p.por100g.carbohidratos !== null ? `${p.por100g.carbohidratos}g` : '—'}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] text-[#64748B] dark:text-[#94A3B8]">Azúc.</div>
                      <div className="text-xs font-black text-[#0F172A] dark:text-[#F8FAFC]">
                        {p.por100g.azucares !== null ? `${p.por100g.azucares}g` : '—'}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] text-[#64748B] dark:text-[#94A3B8]">Grasas</div>
                      <div className="text-xs font-black text-[#0F172A] dark:text-[#F8FAFC]">
                        {p.por100g.grasas !== null ? `${p.por100g.grasas}g` : '—'}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] text-[#64748B] dark:text-[#94A3B8]">Sal</div>
                      <div className="text-xs font-black text-[#0F172A] dark:text-[#F8FAFC]">
                        {p.por100g.sal !== null ? `${p.por100g.sal}g` : '—'}
                      </div>
                    </div>
                  </div>

                  {/* Ingredientes y alérgenos */}
                  {(p.ingredientes || p.alergenos) && (
                    <div className="rounded-xl border border-[#E2E8F0] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0F172A]/70 p-3 space-y-1.5">
                      {p.ingredientes && (
                        <div>
                          <div className="text-[11px] font-black text-[#0F172A] dark:text-[#F8FAFC]">
                            Ingredientes
                          </div>
                          <p className="text-xs text-[#475569] dark:text-[#CBD5E1] leading-relaxed line-clamp-4">
                            {p.ingredientes}
                          </p>
                        </div>
                      )}
                      {p.alergenos && (
                        <div className="text-[11px] font-bold text-amber-700 dark:text-amber-300">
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
                      className="w-full min-h-[42px] rounded-xl bg-[#F1F5F9] dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#334155] hover:border-[#2563EB] dark:hover:border-[#60A5FA] text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC] flex items-center justify-center gap-1.5 transition active:scale-[0.98]"
                    >
                      <History className="w-3.5 h-3.5 text-[#D97706] dark:text-[#FBBF24]" />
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
                      className="w-full min-h-[42px] rounded-xl border border-[#E2E8F0] dark:border-[#334155] hover:border-[#2563EB] dark:hover:border-[#60A5FA] text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC] flex items-center justify-center gap-1.5 transition active:scale-[0.98]"
                    >
                      <Plus className="w-3.5 h-3.5" />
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
          <div className="bg-white dark:bg-[#1E293B] rounded-2xl border border-[#E2E8F0] dark:border-[#334155] p-4 space-y-3">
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
                className="sm:col-span-5 min-h-[44px] px-3.5 rounded-xl bg-[#F1F5F9] dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#334155] text-sm text-[#0F172A] dark:text-[#F8FAFC]"
              />
              <input
                type="text"
                value={nuevoItemCantidad}
                onChange={(e) => setNuevoItemCantidad(e.target.value)}
                placeholder="Cantidad (ej. 1 kg)"
                className="sm:col-span-2 min-h-[44px] px-3 rounded-xl bg-[#F1F5F9] dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#334155] text-sm text-[#0F172A] dark:text-[#F8FAFC]"
              />
              <select
                value={nuevoItemCat}
                onChange={(e) => setNuevoItemCat(e.target.value)}
                className="sm:col-span-3 min-h-[44px] px-3 rounded-xl bg-[#F1F5F9] dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#334155] text-sm text-[#0F172A] dark:text-[#F8FAFC]"
              >
                {CATEGORIAS_COMPRA.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <button
                type="submit"
                className="sm:col-span-2 min-h-[44px] rounded-xl bg-[#2563EB] dark:bg-[#3B82F6] text-white font-black text-sm flex items-center justify-center gap-1.5"
              >
                <Plus className="w-4 h-4" />
                <span>Añadir</span>
              </button>
            </form>

            {/* Básicos del mercado en 1 toque */}
            <div className="space-y-1.5 pt-1 border-t border-[#F1F5F9] dark:border-[#334155]">
              <span className="text-[11px] font-bold text-[#475569] dark:text-[#CBD5E1]">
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
                          ? 'bg-[#EFF6FF] dark:bg-[#3B82F6]/16 border-[#BFDBFE] dark:border-[#3B82F6]/30 text-[#2563EB] dark:text-[#60A5FA] opacity-75'
                          : 'bg-[#F1F5F9] dark:bg-[#0F172A] border-[#E2E8F0] dark:border-[#334155] text-[#0F172A] dark:text-[#F8FAFC] hover:border-[#2563EB]'
                      }`}
                    >
                      {yaEsta ? <Check className="w-3 h-3" /> : <Plus className="w-3 h-3" />}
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
                <Search className="w-4 h-4 text-[#2563EB] dark:text-[#60A5FA] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={busquedaLista}
                  onChange={(e) => setBusquedaLista(e.target.value)}
                  placeholder="Filtrar lista de compras mientras escribes..."
                  className="w-full min-h-[42px] pl-10 pr-9 rounded-xl bg-white dark:bg-[#1E293B] border border-[#E2E8F0] dark:border-[#334155] text-sm text-[#0F172A] dark:text-[#F8FAFC]"
                />
                {busquedaLista && (
                  <button
                    type="button"
                    onClick={() => setBusquedaLista('')}
                    className="absolute right-2 top-1/2 -translate-y-1/2 w-7 h-7 rounded-lg flex items-center justify-center text-[#475569] dark:text-[#CBD5E1]"
                    aria-label="Limpiar búsqueda"
                  >
                    <X className="w-3.5 h-3.5" />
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
                      className={`min-h-[36px] px-3 rounded-xl text-xs font-bold border tabular-nums ${
                        filtroLista === f.id
                          ? 'bg-[#2563EB] text-white border-[#2563EB]'
                          : 'bg-white dark:bg-[#1E293B] text-[#475569] dark:text-[#CBD5E1] border-[#E2E8F0] dark:border-[#334155]'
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
                    className="min-h-[36px] px-3 rounded-xl border border-[#E2E8F0] dark:border-[#334155] text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC] flex items-center gap-1.5"
                  >
                    <Copy className="w-3.5 h-3.5" />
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
                      className="min-h-[36px] px-3 rounded-xl border border-[#E2E8F0] dark:border-[#334155] text-xs font-bold text-rose-700 dark:text-rose-400"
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
                  icono={ShoppingBasket}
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
                  icono={ShoppingBasket}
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
              <div className="bg-white dark:bg-[#1E293B] rounded-2xl border border-[#E2E8F0] dark:border-[#334155] divide-y divide-[#F1F5F9] dark:divide-[#334155] overflow-hidden">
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
                              className="flex-1 min-w-[120px] min-h-[40px] px-3 rounded-xl bg-[#F1F5F9] dark:bg-[#0F172A] border border-[#2563EB] text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]"
                            />
                            <input
                              type="text"
                              value={edicionItemCant}
                              onChange={(e) => setEdicionItemCant(e.target.value)}
                              placeholder="Cantidad"
                              className="w-24 min-h-[40px] px-2.5 rounded-xl bg-[#F1F5F9] dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#334155] text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC]"
                            />
                            <button
                              type="submit"
                              className="min-h-[40px] px-3 rounded-xl bg-[#2563EB] dark:bg-[#3B82F6] text-white text-xs font-black"
                            >
                              Guardar
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditandoItemId(null)}
                              className="min-h-[40px] min-w-[40px] rounded-xl bg-[#F1F5F9] dark:bg-[#0F172A] text-[#475569] dark:text-[#CBD5E1] flex items-center justify-center"
                              aria-label="Cancelar"
                            >
                              <X className="w-4 h-4" />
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
                                    ? 'bg-[#2563EB] border-[#2563EB] text-white amano-check-pop'
                                    : 'border-[#C7C1AE] dark:border-[#4C6552]'
                                }`}
                              >
                                {item.comprado && <Check className="w-3.5 h-3.5" />}
                              </span>
                              <div className="min-w-0">
                                <div
                                  className={`text-sm font-bold truncate ${
                                    item.comprado
                                      ? 'line-through text-[#475569]/60 dark:text-[#B6C3B3]/50'
                                      : 'text-[#0F172A] dark:text-[#F8FAFC]'
                                  }`}
                                >
                                  {item.nombre}
                                </div>
                                <div className="text-[11px] text-[#475569] dark:text-[#CBD5E1]">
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
                                className="min-h-[38px] min-w-[38px] rounded-lg text-[#475569] dark:text-[#CBD5E1] hover:text-[#0F172A] dark:hover:text-white flex items-center justify-center"
                                aria-label={`Editar ${item.nombre}`}
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={eliminarItem}
                                className="min-h-[38px] min-w-[38px] rounded-lg text-[#475569] dark:text-[#CBD5E1] hover:text-rose-600 flex items-center justify-center"
                                aria-label={`Eliminar ${item.nombre}`}
                              >
                                <Trash2 className="w-3.5 h-3.5" />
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
              <div className="flex items-center justify-between gap-2 p-3 rounded-xl bg-[#F1F5F9] dark:bg-[#0F172A]">
                <span className="text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                  Porciones
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setPorcionesDetalle((p) => Math.max(1, p - 1))}
                    className="w-9 h-9 rounded-lg bg-white dark:bg-[#1E293B] border border-[#E2E8F0] dark:border-[#334155] flex items-center justify-center text-[#0F172A] dark:text-[#F8FAFC]"
                    aria-label="Restar porción"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="w-8 text-center text-base font-black text-[#2563EB] dark:text-[#60A5FA] tabular-nums">
                    {porcionesDetalle}
                  </span>
                  <button
                    type="button"
                    onClick={() => setPorcionesDetalle((p) => Math.min(20, p + 1))}
                    className="w-9 h-9 rounded-lg bg-white dark:bg-[#1E293B] border border-[#E2E8F0] dark:border-[#334155] flex items-center justify-center text-[#0F172A] dark:text-[#F8FAFC]"
                    aria-label="Sumar porción"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 p-3 rounded-xl bg-[#0F172A] dark:bg-[#0B1120] text-[#F8FAFC] border border-[#1E293B] dark:border-[#334155]">
                <div className="flex items-center gap-2 min-w-0">
                  <Timer className="w-4 h-4 text-[#60A5FA] shrink-0" />
                  <span className="text-lg font-black tabular-nums">
                    {formatearTimer(timerSeg)}
                  </span>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setTimerSeg((s) => s + 60)}
                    className="h-8 px-2 rounded-lg bg-[#2563EB] text-[11px] font-bold text-white"
                    title="Añadir 1 minuto"
                  >
                    +1m
                  </button>
                  <button
                    type="button"
                    onClick={() => setTimerActivo((a) => !a)}
                    className="w-8 h-8 rounded-lg bg-[#2563EB] text-white flex items-center justify-center"
                    aria-label={timerActivo ? 'Pausar temporizador' : 'Iniciar temporizador'}
                  >
                    {timerActivo ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setTimerActivo(false);
                      setTimerSeg(recetaDetalle.tiempoMin * 60);
                    }}
                    className="w-8 h-8 rounded-lg bg-white/10 text-white flex items-center justify-center"
                    aria-label="Reiniciar temporizador"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>

            {/* Ingredientes interactivos (tocar para marcar listo) */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-black uppercase tracking-wider text-[#2563EB] dark:text-[#60A5FA]">
                  Ingredientes (toca para tachar)
                </h4>
                <span className="text-[11px] font-bold text-[#475569] dark:text-[#CBD5E1] tabular-nums">
                  {ingMarcados.size}/{recetaDetalle.ingredientes.length}
                </span>
              </div>
              <ul className="divide-y divide-[#F1F5F9] dark:divide-[#334155]">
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
                                ? 'bg-[#2563EB] border-[#2563EB] text-white'
                                : 'border-[#C7C1AE] dark:border-[#4C6552]'
                            }`}
                          >
                            {listo && <Check className="w-3 h-3" />}
                          </span>
                          <span
                            className={
                              listo
                                ? 'line-through text-[#475569]/60 dark:text-[#B6C3B3]/50'
                                : 'text-[#0F172A] dark:text-[#F8FAFC]'
                            }
                          >
                            {ing.nombre}
                          </span>
                        </span>
                        <span className="font-bold text-[#2563EB] dark:text-[#60A5FA] tabular-nums shrink-0">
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
                <h4 className="text-xs font-black uppercase tracking-wider text-[#2563EB] dark:text-[#60A5FA]">
                  Preparación paso a paso
                </h4>
                <span className="text-[11px] font-bold text-[#475569] dark:text-[#CBD5E1] tabular-nums">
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
                            ? 'bg-[#EFF6FF] dark:bg-[#3B82F6]/16 border-[#BFDBFE] dark:border-[#3B82F6]/30 text-[#475569] dark:text-[#CBD5E1]'
                            : 'bg-white dark:bg-[#1E293B] border-[#F1F5F9] dark:border-[#334155] text-[#0F172A] dark:text-[#F8FAFC]'
                        }`}
                      >
                        <span
                          className={`w-6 h-6 rounded-lg text-xs font-black flex items-center justify-center shrink-0 mt-0.5 tabular-nums ${
                            hecho
                              ? 'bg-[#2563EB] text-white'
                              : 'bg-[#2563EB] dark:bg-[#3B82F6] text-white'
                          }`}
                        >
                          {hecho ? <Check className="w-3.5 h-3.5" /> : idx + 1}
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
              className="w-full min-h-[48px] rounded-xl bg-[#2563EB] dark:bg-[#3B82F6] text-white font-black text-sm flex items-center justify-center gap-2"
            >
              <ShoppingBasket className="w-4 h-4" />
              <span>Enviar ingredientes a Lista de Compras</span>
            </button>
          </div>
        )}
      </BottomSheetModal>
    </div>
  );
};
