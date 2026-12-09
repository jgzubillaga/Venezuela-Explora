import React, { useRef, useState } from 'react';
import {
  Star,
  Wifi,
  WifiOff,
  RefreshCw,
  Download,
  Upload,
  Trash2,
  ArrowRight,
  CheckCircle2,
  HardDrive,
  Bookmark,
  Search,
  X,
} from 'lucide-react';
import { EmptyState, PageHeader } from '../components/ui/DesignSystem';
import { SwipeableRow } from '../components/ui/SwipeableRow';
import { mostrarToast } from '../components/ui/ToastProvider';
import { useFavoritos } from '../hooks/useFavoritos';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import {
  obtenerTasasOffline,
  guardarTasasOffline,
  exportarRespaldoLocal,
  importarRespaldoLocal,
  calcularUsoAlmacenamientoLocalKb,
  restaurarFavorito,
  ItemFavorito,
  TipoFavorito,
} from '../services/favoritosService';
import { VistaActiva } from '../components/Navbar';

interface FavoritosOfflineViewProps {
  onCambiarVista: (vista: VistaActiva, paramsQuery?: string) => void;
}

const ETIQUETAS_TIPO: Record<TipoFavorito, string> = {
  estado: 'Estado',
  municipio: 'Municipio',
  tramite: 'Trámite',
  emergencia: 'Emergencias',
  calendario: 'Calendario',
  vuelto: 'Vuelto Mixto',
  herramienta: 'Herramienta',
};

const MODULOS_OFFLINE_LISTOS = [
  'Mapa interactivo de 25 entidades y 335 municipios con capitales',
  'Guía de Trámites (SAIME, INTT, Apostilla, SAREN, IVSS) y checklists guardados',
  'Directorio nacional de líneas de emergencia (911, 171, Protección Civil, CICPC)',
  'Calendario Bancario SUDEBAN, feriados regionales y referencias SENIAT 2026',
  'Calculadora de Vuelto Mixto con última tasa BCV / P2P sincronizada',
  'Calculadoras IVA, ISLR Tarifa N° 1 y Prestaciones Laborales LOTTT',
];

export const FavoritosOfflineView: React.FC<FavoritosOfflineViewProps> = ({ onCambiarVista }) => {
  const isOnline = useOnlineStatus();
  const { favoritos, toggle, eliminar, editarNota } = useFavoritos();

  const [filtroTipo, setFiltroTipo] = useState<'todos' | TipoFavorito>('todos');
  const [busquedaFav, setBusquedaFav] = useState('');
  const [tasasCache, setTasasCache] = useState(() => obtenerTasasOffline());
  const [sincronizando, setSincronizando] = useState(false);
  const [mensajeSync, setMensajeSync] = useState<string | null>(null);
  const [usoKb, setUsoKb] = useState<number>(() => calcularUsoAlmacenamientoLocalKb());
  const [editandoNotaId, setEditandoNotaId] = useState<string | null>(null);
  const [textoNota, setTextoNota] = useState('');

  const fileInputRef = useRef<HTMLInputElement>(null);

  const qFav = busquedaFav.trim().toLowerCase();
  const favoritosFiltrados = favoritos.filter((f) => {
    if (filtroTipo !== 'todos' && f.tipo !== filtroTipo) return false;
    if (!qFav) return true;
    return (
      f.titulo.toLowerCase().includes(qFav) ||
      f.subtitulo.toLowerCase().includes(qFav) ||
      (f.nota || '').toLowerCase().includes(qFav) ||
      ETIQUETAS_TIPO[f.tipo].toLowerCase().includes(qFav)
    );
  });

  const handleEliminarFavorito = (item: ItemFavorito) => {
    const idx = favoritos.findIndex((f) => f.id === item.id);
    eliminar(item.id);
    setUsoKb(calcularUsoAlmacenamientoLocalKb());
    mostrarToast({
      mensaje: `«${item.titulo}» quitado de favoritos`,
      tipo: 'alerta',
      deshacer: () => {
        restaurarFavorito(item, idx >= 0 ? idx : 0);
        setUsoKb(calcularUsoAlmacenamientoLocalKb());
        mostrarToast('Favorito restaurado');
      },
    });
  };

  const handleAbrirFavorito = (rutaHash: string) => {
    window.location.hash = rutaHash.startsWith('#') ? rutaHash : `#${rutaHash}`;
    const clean = rutaHash.replace(/^#/, '');
    const [vista, query] = clean.split('?');
    if (vista) {
      onCambiarVista(vista as VistaActiva, query);
    }
  };

  const handleSincronizarOffline = async () => {
    setSincronizando(true);
    setMensajeSync(null);
    try {
      const [bcvResp, p2pResp] = await Promise.all([
        fetch('/api/servicios/bcv').then((r) => (r.ok ? r.json() : null)).catch(() => null),
        fetch('/api/p2p/mercado').then((r) => (r.ok ? r.json() : null)).catch(() => null),
      ]);

      const usd = Number(bcvResp?.tasas?.USD) || Number(p2pResp?.bcvUsd) || 0;
      const eur = Number(bcvResp?.tasas?.EUR) || Number(p2pResp?.bcvEur) || 0;
      const p2p = Number(p2pResp?.precioMedioP2P) || usd;

      if (usd > 0) {
        const snapshot = {
          usdBcv: usd,
          eurBcv: eur > 0 ? eur : Number((usd * 1.08).toFixed(2)),
          usdtP2p: p2p,
          fechaActualizacion:
            bcvResp?.fecha_efectiva || new Date().toLocaleDateString('es-VE'),
          fuenteBcv: bcvResp?.fuente || 'BCV Oficial',
        };
        guardarTasasOffline(snapshot);
        setTasasCache(snapshot);
        setUsoKb(calcularUsoAlmacenamientoLocalKb());
        setMensajeSync('Tasas BCV y P2P actualizadas y guardadas para uso sin conexión.');
        mostrarToast('Caché de tasas actualizada');
      } else {
        setMensajeSync('No se pudo conectar al servidor para actualizar las tasas.');
        mostrarToast({ mensaje: 'No se pudo actualizar las tasas', tipo: 'alerta' });
      }
    } catch {
      setMensajeSync('Sin conexión a internet. Se conserva la última caché local.');
      mostrarToast({ mensaje: 'Sin conexión: caché local conservada', tipo: 'info' });
    } finally {
      setSincronizando(false);
    }
  };

  const handleExportarRespaldo = () => {
    const json = exportarRespaldoLocal();
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `a-mano-respaldo-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    mostrarToast('Respaldo JSON exportado');
  };

  const handleImportarArchivo = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const res = importarRespaldoLocal(String(reader.result || ''));
      setMensajeSync(res.mensaje);
      setTasasCache(obtenerTasasOffline());
      setUsoKb(calcularUsoAlmacenamientoLocalKb());
      mostrarToast({ mensaje: res.mensaje, tipo: res.ok ? 'exito' : 'alerta' });
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-6">
      <PageHeader
        titulo="Favoritos y Modo Sin Conexión"
        descripcion="Accede a tus estados, municipios, trámites, fechas y herramientas guardadas incluso con señal débil o sin conexión a internet."
      />

      {/* Resumen de conexión y caché offline */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-1.5">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Estado de red</span>
            {isOnline ? (
              <Wifi className="w-4 h-4 text-emerald-600" />
            ) : (
              <WifiOff className="w-4 h-4 text-amber-600" />
            )}
          </div>
          <div className="text-base font-bold text-slate-900">
            {isOnline ? 'En línea' : 'Sin conexión (Modo Offline)'}
          </div>
          <p className="text-[11px] text-slate-500">
            {isOnline
              ? 'Puedes sincronizar tasas y respaldar tus datos ahora.'
              : 'Tus favoritos, checklists y herramientas locales siguen activos.'}
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-1.5">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Última tasa BCV en caché</span>
            <HardDrive className="w-4 h-4 text-[#00277A]" />
          </div>
          <div className="font-mono tabular-nums text-base font-bold text-[#00277A]">
            {tasasCache ? `Bs. ${tasasCache.usdBcv.toFixed(2)} / USD` : 'Aún sin sincronizar'}
          </div>
          <p className="text-[11px] text-slate-500">
            {tasasCache
              ? `P2P: Bs. ${tasasCache.usdtP2p.toFixed(2)} · ${tasasCache.fechaActualizacion}`
              : 'Pulsa sincronizar para guardar tasas offline.'}
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Almacenamiento local</span>
            <span className="font-mono tabular-nums font-semibold text-slate-700">{usoKb} KB</span>
          </div>
          <button
            type="button"
            onClick={handleSincronizarOffline}
            disabled={sincronizando}
            className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-[#00277A] hover:bg-[#001D5C] text-white text-xs font-semibold transition flex items-center justify-center gap-2 disabled:opacity-60"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-[#F8D800] ${sincronizando ? 'animate-spin' : ''}`} />
            <span>{sincronizando ? 'Sincronizando...' : 'Sincronizar caché offline'}</span>
          </button>
        </div>
      </section>

      {mensajeSync && (
        <div className="p-3 rounded-xl bg-blue-50 border border-blue-200 text-xs text-[#00277A] font-medium">
          {mensajeSync}
        </div>
      )}

      {/* Contenido principal: Favoritos guardados + Preparación offline y respaldos */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-8 bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h2 className="font-marmelad text-lg font-bold text-[#00277A] flex items-center gap-2">
              <Star className="w-4 h-4 fill-[#F8D800] text-[#00277A]" />
              <span>Elementos guardados ({favoritos.length})</span>
            </h2>

            <div className="flex flex-wrap gap-1.5">
              {(['todos', 'estado', 'municipio', 'tramite', 'emergencia', 'calendario', 'herramienta'] as const).map(
                (t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setFiltroTipo(t)}
                    className={`min-h-[34px] px-2.5 py-1 rounded-lg text-[11px] font-semibold transition ${
                      filtroTipo === t
                        ? 'bg-[#00277A] text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {t === 'todos' ? 'Todos' : ETIQUETAS_TIPO[t]}
                  </button>
                )
              )}
            </div>
          </div>

          {favoritos.length > 0 && (
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={busquedaFav}
                onChange={(e) => setBusquedaFav(e.target.value)}
                placeholder="Buscar en tus favoritos o notas..."
                className="w-full min-h-[42px] pl-9 pr-9 rounded-xl border border-slate-200 bg-slate-50/70 text-sm text-slate-800 placeholder:text-slate-400 focus:bg-white focus:border-[#2563EB] focus:outline-none transition"
              />
              {busquedaFav && (
                <button
                  type="button"
                  onClick={() => setBusquedaFav('')}
                  aria-label="Limpiar búsqueda"
                  className="absolute right-2 top-1/2 -translate-y-1/2 w-7 h-7 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-200/70 transition"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          )}

          {favoritosFiltrados.length === 0 ? (
            favoritos.length === 0 ? (
              <div className="space-y-3">
                <EmptyState
                  icono={Bookmark}
                  variante="crear"
                  titulo="Aún no tienes favoritos guardados"
                  descripcion="Guarda tus herramientas, trámites o estados más usados para abrirlos en un toque, incluso sin conexión."
                  etiquetaAccion="Agregar Tasas BCV como favorito"
                  onAccion={() => {
                    toggle({
                      id: 'tool-fin-bcv',
                      tipo: 'herramienta',
                      titulo: 'Tasas Oficiales BCV',
                      subtitulo: 'USD, EUR y divisas oficiales del Banco Central',
                      rutaHash: '#economia?tab=bcv',
                    });
                    setUsoKb(calcularUsoAlmacenamientoLocalKb());
                    mostrarToast('«Tasas Oficiales BCV» guardado en Favoritos');
                  }}
                  accionSecundaria={{
                    etiqueta: 'Explorar módulos',
                    onClick: () => onCambiarVista('inicio'),
                  }}
                />
                <div className="flex flex-wrap items-center justify-center gap-2 text-xs">
                  <span className="text-[#64748B] dark:text-[#94A3B8] font-bold">
                    O guarda rápido:
                  </span>
                  {[
                    {
                      id: 'tool-calc-cientifica',
                      titulo: 'Calculadora A MANO',
                      subtitulo: 'Científica, conversor, vuelto e impuestos',
                      rutaHash: '#calculadora',
                    },
                    {
                      id: 'tool-dep-marcadores',
                      titulo: 'Marcadores LVBP',
                      subtitulo: 'Resultados deportivos en vivo',
                      rutaHash: '#deportes',
                    },
                    {
                      id: 'tool-ubi-emergencias',
                      titulo: 'Emergencias 911',
                      subtitulo: 'Líneas 24h y auxilio cercano',
                      rutaHash: '#emergencias',
                    },
                  ].map((sug) => (
                    <button
                      key={sug.id}
                      type="button"
                      onClick={() => {
                        toggle({
                          id: sug.id,
                          tipo: 'herramienta',
                          titulo: sug.titulo,
                          subtitulo: sug.subtitulo,
                          rutaHash: sug.rutaHash,
                        });
                        setUsoKb(calcularUsoAlmacenamientoLocalKb());
                        mostrarToast(`«${sug.titulo}» guardado en Favoritos`);
                      }}
                      className="min-h-[38px] px-3 py-1 rounded-xl bg-[#F1F5F9] dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#334155] hover:border-[#93C5FD] dark:hover:border-[#60A5FA] hover:text-[#2563EB] dark:hover:text-[#60A5FA] font-bold text-[#0F172A] dark:text-[#F8FAFC] transition"
                    >
                      + {sug.titulo}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <EmptyState
                icono={Bookmark}
                variante="buscar"
                titulo="Sin coincidencias en favoritos"
                descripcion="No encontramos elementos guardados que coincidan con tu búsqueda o categoría."
                etiquetaAccion="Mostrar todos los favoritos"
                onAccion={() => {
                  setFiltroTipo('todos');
                  setBusquedaFav('');
                }}
              />
            )
          ) : (
            <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
              {favoritosFiltrados.map((item) => (
                <SwipeableRow
                  key={item.id}
                  onSwipeLeft={() => handleEliminarFavorito(item)}
                  etiquetaIzquierda="Quitar"
                >
                  <div className="p-3.5 bg-white hover:bg-slate-50/70 transition space-y-2">
                    <div className="flex items-start justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => handleAbrirFavorito(item.rutaHash)}
                        className="text-left min-w-0 flex-1 group"
                      >
                        <div className="text-[11px] font-semibold text-[#0050B8]">
                          {ETIQUETAS_TIPO[item.tipo]}
                        </div>
                        <div className="text-sm font-bold text-slate-900 group-hover:text-[#00277A] truncate">
                          {item.titulo}
                        </div>
                        <div className="text-xs text-slate-500 truncate">{item.subtitulo}</div>
                      </button>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleAbrirFavorito(item.rutaHash)}
                          className="min-h-[38px] px-2.5 py-1.5 rounded-lg bg-blue-50 text-[#00277A] hover:bg-[#00277A] hover:text-white text-xs font-semibold transition flex items-center gap-1"
                        >
                          <span>Abrir</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleEliminarFavorito(item)}
                          className="min-h-[38px] min-w-[38px] rounded-lg border border-slate-200 text-slate-400 hover:text-red-600 hover:border-red-200 flex items-center justify-center transition"
                          aria-label={`Eliminar ${item.titulo} de favoritos`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {/* Nota personal opcional */}
                    {editandoNotaId === item.id ? (
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          editarNota(item.id, textoNota);
                          setEditandoNotaId(null);
                          setUsoKb(calcularUsoAlmacenamientoLocalKb());
                          mostrarToast('Nota actualizada');
                        }}
                        className="flex items-center gap-2 pt-1"
                      >
                        <input
                          type="text"
                          autoFocus
                          value={textoNota}
                          onChange={(e) => setTextoNota(e.target.value)}
                          placeholder="Escribe una nota personal (ej. fecha de cita, dirección)..."
                          className="flex-1 min-h-[36px] px-2.5 py-1 rounded-lg border border-slate-300 text-xs text-slate-800 focus:border-[#2563EB] focus:outline-none"
                        />
                        <button
                          type="submit"
                          className="min-h-[36px] px-3 rounded-lg bg-[#00277A] text-white text-xs font-semibold"
                        >
                          Guardar
                        </button>
                      </form>
                    ) : (
                      <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500">
                        <span className="truncate">
                          {item.nota ? `Nota: ${item.nota}` : 'Sin nota personal'}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setEditandoNotaId(item.id);
                            setTextoNota(item.nota || '');
                          }}
                          className="text-[#0050B8] hover:underline font-medium shrink-0"
                        >
                          {item.nota ? 'Editar nota' : 'Añadir nota'}
                        </button>
                      </div>
                    )}
                  </div>
                </SwipeableRow>
              ))}
            </div>
          )}
        </section>

        {/* Columna derecha: Disponibilidad offline + Exportar/Importar */}
        <aside className="lg:col-span-4 space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-3">
            <h3 className="font-marmelad text-base font-bold text-[#00277A]">
              Disponible sin conexión
            </h3>
            <ul className="space-y-2 text-xs text-slate-700">
              {MODULOS_OFFLINE_LISTOS.map((m, idx) => (
                <li key={idx} className="flex items-start gap-2 leading-relaxed">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>{m}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-3">
            <h3 className="text-sm font-bold text-slate-900">Respaldo de favoritos y checklists</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Exporta un archivo JSON para conservar tus favoritos, notas y avances de trámites al cambiar de teléfono o navegador.
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleExportarRespaldo}
                className="min-h-[42px] px-3 py-2 rounded-xl border border-slate-200 hover:border-[#00277A] text-slate-800 hover:text-[#00277A] text-xs font-semibold flex items-center justify-center gap-1.5 transition"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Exportar</span>
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="min-h-[42px] px-3 py-2 rounded-xl border border-slate-200 hover:border-[#00277A] text-slate-800 hover:text-[#00277A] text-xs font-semibold flex items-center justify-center gap-1.5 transition"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Importar</span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json,.json"
                onChange={handleImportarArchivo}
                className="hidden"
              />
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
};
