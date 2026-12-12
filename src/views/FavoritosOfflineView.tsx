import React, { useRef, useState } from 'react';
import {
  AMANO_BTN_PRIMARY,
  AMANO_BTN_SECONDARY,
  AMANO_CARD_CLASS,
  AMANO_INPUT_CLASS,
  AMANO_SUBCARD_CLASS,
  EmptyState,
  FeedbackNotice,
  PageHeader,
} from '../components/ui/DesignSystem';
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
import {
  IconBuscar,
  IconCargando,
  IconCerrar,
  IconCheckCirculo,
  IconDescargar,
  IconEliminar,
  IconFavoritos,
  IconFlechaArriba,
  IconFlechaDerecha,
  IconHistorial,
  IconOffline,
  IconOnline,
  IconTasasBcv,
} from '../components/brand/AManoIcons';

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

      const usd =
        Number(bcvResp?.tasas?.USD?.tasa_bs ?? bcvResp?.tasas?.USD) || Number(p2pResp?.bcvUsd) || 0;
      const eur =
        Number(bcvResp?.tasas?.EUR?.tasa_bs ?? bcvResp?.tasas?.EUR) || Number(p2pResp?.bcvEur) || 0;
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
    <div className="space-y-4 sm:space-y-6">
      <PageHeader
        icono={IconFavoritos}
        titulo="Favoritos y Modo Sin Conexión"
        descripcion="Accede a tus estados, municipios, trámites, fechas y herramientas guardadas incluso con señal débil o sin conexión a internet."
      />

      {/* Resumen de conexión y caché offline */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-2.5 sm:gap-4">
        <div className={`${AMANO_CARD_CLASS} p-3.5 sm:p-4 space-y-1 sm:space-y-1.5`}>
          <div className="flex items-center justify-between text-xs font-bold text-[#627D98] dark:text-[#8EA4BE]">
            <span>Estado de red</span>
            {isOnline ? (
              <IconOnline className="w-4 h-4 text-[#1456A0] dark:text-[#63A4FF]" />
            ) : (
              <IconOffline className="w-4 h-4 text-[#B91C2E] dark:text-[#E34A59]" />
            )}
          </div>
          <div className="text-base font-black text-[#102A43] dark:text-[#F5F7FA]">
            {isOnline ? 'En línea' : 'Sin conexión (Modo Offline)'}
          </div>
          <p className="text-xs text-[#334E68] dark:text-[#CBD5E1]">
            {isOnline
              ? 'Puedes sincronizar tasas y respaldar tus datos ahora.'
              : 'Tus favoritos, checklists y herramientas locales siguen activos.'}
          </p>
        </div>

        <div className={`${AMANO_CARD_CLASS} p-4 space-y-1.5`}>
          <div className="flex items-center justify-between text-xs font-bold text-[#627D98] dark:text-[#8EA4BE]">
            <span>Última tasa BCV en caché</span>
            <IconTasasBcv className="w-4 h-4 text-[#1456A0] dark:text-[#63A4FF]" />
          </div>
          <div className="tabular-nums text-base font-black text-[#1456A0] dark:text-[#63A4FF]">
            {tasasCache ? `Bs. ${tasasCache.usdBcv.toFixed(2)} / USD` : 'Aún sin sincronizar'}
          </div>
          <p className="text-xs text-[#334E68] dark:text-[#CBD5E1] tabular-nums">
            {tasasCache
              ? `P2P: Bs. ${tasasCache.usdtP2p.toFixed(2)} · ${tasasCache.fechaActualizacion}`
              : 'Pulsa sincronizar para guardar tasas offline.'}
          </p>
        </div>

        <div className={`${AMANO_CARD_CLASS} p-4 flex flex-col justify-between gap-2.5`}>
          <div className="flex items-center justify-between text-xs font-bold text-[#627D98] dark:text-[#8EA4BE]">
            <span className="inline-flex items-center gap-1.5">
              <IconHistorial className="w-3.5 h-3.5" />
              <span>Almacenamiento local</span>
            </span>
            <span className="tabular-nums font-black text-[#102A43] dark:text-[#F5F7FA]">
              {usoKb} KB
            </span>
          </div>
          <button
            type="button"
            onClick={handleSincronizarOffline}
            disabled={sincronizando}
            className={`${AMANO_BTN_PRIMARY} w-full`}
          >
            <IconCargando
              className={`w-4 h-4 amano-icon-on-accent ${sincronizando ? 'animate-spin' : ''}`}
            />
            <span>{sincronizando ? 'Sincronizando...' : 'Sincronizar caché offline'}</span>
          </button>
        </div>
      </section>

      {mensajeSync && (
        <FeedbackNotice
          tipo="info"
          texto={mensajeSync}
          onCerrar={() => setMensajeSync(null)}
        />
      )}

      {/* Contenido principal: Favoritos guardados + Preparación offline y respaldos */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6 items-start">
        <section className={`lg:col-span-8 ${AMANO_CARD_CLASS} p-3.5 sm:p-5 space-y-3 sm:space-y-4`}>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3">
            <h2 className="text-base sm:text-lg font-black text-[#102A43] dark:text-[#F5F7FA] flex items-center gap-2">
              <IconFavoritos
                className="w-5 h-5 text-[#F5C928]"
                filled
              />
              <span className="tabular-nums">Elementos guardados ({favoritos.length})</span>
            </h2>

            <div className="flex overflow-x-auto scrollbar-none gap-1.5 pb-0.5 sm:flex-wrap sm:pb-0">
              {(['todos', 'estado', 'municipio', 'tramite', 'emergencia', 'calendario', 'herramienta'] as const).map(
                (t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setFiltroTipo(t)}
                    className={`min-h-[34px] sm:min-h-[36px] px-3 py-1 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 border transition ${
                      filtroTipo === t
                        ? 'bg-[#1456A0] dark:bg-[#3979C9] text-white border-transparent'
                        : 'bg-[#F1F3F6] dark:bg-[#0D1726] text-[#334E68] dark:text-[#CBD5E1] border-[#E2E7EE] dark:border-[#233854] hover:border-[#1456A0] dark:hover:border-[#63A4FF]'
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
              <IconBuscar className="w-4 h-4 text-[#627D98] dark:text-[#8EA4BE] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={busquedaFav}
                onChange={(e) => setBusquedaFav(e.target.value)}
                placeholder="Buscar en tus favoritos o notas..."
                className={`${AMANO_INPUT_CLASS} pl-10 pr-10`}
              />
              {busquedaFav && (
                <button
                  type="button"
                  onClick={() => setBusquedaFav('')}
                  aria-label="Limpiar búsqueda"
                  className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg flex items-center justify-center text-[#627D98] dark:text-[#8EA4BE] hover:bg-[#F1F3F6] dark:hover:bg-[#1B2F4A] transition"
                >
                  <IconCerrar className="w-4 h-4" />
                </button>
              )}
            </div>
          )}

          {favoritosFiltrados.length === 0 ? (
            favoritos.length === 0 ? (
              <div className="space-y-3">
                <EmptyState
                  icono={IconFavoritos}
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
                  <span className="text-[#627D98] dark:text-[#8EA4BE] font-bold">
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
                      className="min-h-[38px] px-3 py-1 rounded-xl bg-[#F1F3F6] dark:bg-[#0D1726] border border-[#E2E7EE] dark:border-[#233854] hover:border-[#1456A0] dark:hover:border-[#63A4FF] hover:text-[#1456A0] dark:hover:text-[#63A4FF] font-bold text-[#102A43] dark:text-[#F5F7FA] transition"
                    >
                      + {sug.titulo}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <EmptyState
                icono={IconFavoritos}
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
            <div className="divide-y divide-[#E2E7EE] dark:divide-[#233854] border border-[#E2E7EE] dark:border-[#233854] rounded-2xl overflow-hidden">
              {favoritosFiltrados.map((item) => (
                <SwipeableRow
                  key={item.id}
                  onSwipeLeft={() => handleEliminarFavorito(item)}
                  etiquetaIzquierda="Quitar"
                >
                  <div className="p-3.5 bg-white dark:bg-[#14243A] hover:bg-[#F1F3F6] dark:hover:bg-[#1B2F4A] transition space-y-2">
                    <div className="flex items-start justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => handleAbrirFavorito(item.rutaHash)}
                        className="text-left min-w-0 flex-1 group"
                      >
                        <div className="text-[11px] font-black text-[#1456A0] dark:text-[#63A4FF]">
                          {ETIQUETAS_TIPO[item.tipo]}
                        </div>
                        <div className="text-sm font-black text-[#102A43] dark:text-[#F5F7FA] group-hover:text-[#1456A0] dark:group-hover:text-[#63A4FF] truncate">
                          {item.titulo}
                        </div>
                        <div className="text-xs text-[#334E68] dark:text-[#CBD5E1] truncate">
                          {item.subtitulo}
                        </div>
                      </button>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleAbrirFavorito(item.rutaHash)}
                          className="min-h-[40px] px-3 py-1.5 rounded-xl bg-[#1456A0]/10 dark:bg-[#3979C9]/20 text-[#1456A0] dark:text-[#63A4FF] hover:bg-[#1456A0] hover:text-white dark:hover:bg-[#3979C9] dark:hover:text-white text-xs font-bold transition flex items-center gap-1"
                        >
                          <span>Abrir</span>
                          <IconFlechaDerecha className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleEliminarFavorito(item)}
                          className="min-h-[40px] min-w-[40px] rounded-xl border border-[#E2E7EE] dark:border-[#233854] text-[#627D98] dark:text-[#8EA4BE] hover:text-[#B91C2E] dark:hover:text-[#E34A59] hover:border-[#D7263D]/40 flex items-center justify-center transition"
                          aria-label={`Eliminar ${item.titulo} de favoritos`}
                        >
                          <IconEliminar className="w-4 h-4" />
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
                          className="flex-1 min-h-[38px] px-3 py-1.5 rounded-xl bg-[#F1F3F6] dark:bg-[#0D1726] border border-[#E2E7EE] dark:border-[#233854] text-xs text-[#102A43] dark:text-[#F5F7FA] focus:border-[#1456A0] dark:focus:border-[#63A4FF] focus:outline-none"
                        />
                        <button
                          type="submit"
                          className="min-h-[38px] px-3.5 rounded-xl bg-[#1456A0] dark:bg-[#3979C9] text-white text-xs font-black"
                        >
                          Guardar
                        </button>
                      </form>
                    ) : (
                      <div className="flex items-center justify-between gap-2 text-[11px] text-[#627D98] dark:text-[#8EA4BE]">
                        <span className="truncate">
                          {item.nota ? `Nota: ${item.nota}` : 'Sin nota personal'}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setEditandoNotaId(item.id);
                            setTextoNota(item.nota || '');
                          }}
                          className="text-[#1456A0] dark:text-[#63A4FF] hover:underline font-bold shrink-0"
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
          <div className={`${AMANO_CARD_CLASS} p-4 sm:p-5 space-y-3`}>
            <h3 className="text-base font-black text-[#102A43] dark:text-[#F5F7FA]">
              Disponible sin conexión
            </h3>
            <ul className="space-y-2 text-xs text-[#334E68] dark:text-[#CBD5E1]">
              {MODULOS_OFFLINE_LISTOS.map((m, idx) => (
                <li key={idx} className="flex items-start gap-2 leading-relaxed">
                  <IconCheckCirculo className="w-4 h-4 text-[#1456A0] dark:text-[#63A4FF] shrink-0 mt-0.5" />
                  <span>{m}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className={`${AMANO_CARD_CLASS} p-4 sm:p-5 space-y-3`}>
            <h3 className="text-sm font-black text-[#102A43] dark:text-[#F5F7FA]">
              Respaldo de favoritos y checklists
            </h3>
            <p className="text-xs text-[#334E68] dark:text-[#CBD5E1] leading-relaxed">
              Exporta un archivo JSON para conservar tus favoritos, notas y avances de trámites al cambiar de teléfono o navegador.
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleExportarRespaldo}
                className={AMANO_BTN_SECONDARY}
              >
                <IconDescargar className="w-4 h-4" />
                <span>Exportar</span>
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className={AMANO_BTN_SECONDARY}
              >
                <IconFlechaArriba className="w-4 h-4" />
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
            <div className={`${AMANO_SUBCARD_CLASS} p-3 text-[11px] text-[#627D98] dark:text-[#8EA4BE]`}>
              Todos los datos se almacenan exclusivamente en este navegador.
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
};
