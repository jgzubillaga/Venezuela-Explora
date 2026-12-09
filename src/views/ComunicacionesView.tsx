import React, { useMemo, useState } from 'react';
import {
  Phone,
  PhoneCall,
  Package,
  Search,
  Copy,
  Check,
  ExternalLink,
  Star,
  Headphones,
  CheckCircle2,
} from 'lucide-react';
import { PageHeader } from '../components/ui/DesignSystem';
import {
  CODIGOS_AREA_VE,
  LINEAS_ATENCION_VE,
  COURIERS_VENEZUELA,
  CodigoAreaVE,
} from '../data/comunicacionesData';
import { PREFIJOS_MOVILES_VE } from '../data/bancosVenezuelaData';
import { useFavoritos } from '../hooks/useFavoritos';

type RegionFiltro = 'Todas' | CodigoAreaVE['region'];

export const ComunicacionesView: React.FC = () => {
  const [tab, setTab] = useState<'codigos' | 'atencion' | 'couriers'>('codigos');
  const [busqueda, setBusqueda] = useState('');
  const [region, setRegion] = useState<RegionFiltro>('Todas');
  const [categoriaAtencion, setCategoriaAtencion] = useState<'Todas' | 'Telecomunicaciones' | 'Aerolínea'>('Todas');
  const [copiado, setCopiado] = useState<string | null>(null);

  const { estaGuardado, toggle: toggleFavorito } = useFavoritos();
  const favId = 'herr:comunicaciones';

  const copiarCodigo = async (codigo: string) => {
    try {
      await navigator.clipboard.writeText(codigo);
      setCopiado(codigo);
      setTimeout(() => setCopiado(null), 1600);
    } catch {
      // ignorar
    }
  };

  const codigosFiltrados = useMemo(() => {
    const q = busqueda.toLowerCase().trim();
    return CODIGOS_AREA_VE.filter((c) => {
      if (region !== 'Todas' && c.region !== region) return false;
      if (!q) return true;
      return (
        c.codigo.includes(q) ||
        c.estado.toLowerCase().includes(q) ||
        c.ciudades.toLowerCase().includes(q)
      );
    });
  }, [busqueda, region]);

  const lineasFiltradas = useMemo(() => {
    const q = busqueda.toLowerCase().trim();
    return LINEAS_ATENCION_VE.filter((l) => {
      if (categoriaAtencion !== 'Todas' && l.categoria !== categoriaAtencion) return false;
      if (!q) return true;
      return (
        l.nombre.toLowerCase().includes(q) ||
        l.telefono.includes(q) ||
        l.canalAlterno.toLowerCase().includes(q)
      );
    });
  }, [busqueda, categoriaAtencion]);

  return (
    <div className="space-y-5 max-w-6xl mx-auto">
      <PageHeader
        titulo="Códigos de Área, Operadoras y Encomiendas"
        descripcion="Consulta los códigos telefónicos fijos de toda Venezuela (+58), prefijos móviles, líneas de atención al cliente y guía de couriers nacionales."
        accion={
          <button
            type="button"
            onClick={() =>
              toggleFavorito({
                id: favId,
                tipo: 'herramienta',
                titulo: 'Códigos de Área y Encomiendas',
                subtitulo: 'Prefijos 02XX, operadoras y MRW/ZOOM/TEALCA',
                rutaHash: '#comunicaciones',
              })
            }
            className={`min-h-[44px] px-3.5 py-2 rounded-xl border text-xs font-semibold transition inline-flex items-center gap-2 whitespace-nowrap shrink-0 ${
              estaGuardado(favId)
                ? 'bg-amber-50 border-amber-200 text-amber-800'
                : 'bg-white border-slate-200 text-slate-700 hover:border-[#00277A] hover:text-[#00277A]'
            }`}
          >
            <Star className={`w-4 h-4 ${estaGuardado(favId) ? 'fill-amber-500 text-amber-500' : ''}`} />
            <span>{estaGuardado(favId) ? 'Guardado' : 'Guardar acceso'}</span>
          </button>
        }
      />

      {/* Pestañas */}
      <div className="inline-flex flex-wrap p-1 bg-slate-200/70 rounded-xl gap-1">
        <button
          type="button"
          onClick={() => setTab('codigos')}
          className={`min-h-[44px] px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition inline-flex items-center gap-2 whitespace-nowrap ${
            tab === 'codigos' ? 'bg-white text-[#00277A] shadow-xs' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Phone className="w-4 h-4" />
          <span>Códigos de Área ({CODIGOS_AREA_VE.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setTab('atencion')}
          className={`min-h-[44px] px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition inline-flex items-center gap-2 whitespace-nowrap ${
            tab === 'atencion' ? 'bg-white text-[#00277A] shadow-xs' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Headphones className="w-4 h-4" />
          <span>Operadoras y Aerolíneas</span>
        </button>
        <button
          type="button"
          onClick={() => setTab('couriers')}
          className={`min-h-[44px] px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition inline-flex items-center gap-2 whitespace-nowrap ${
            tab === 'couriers' ? 'bg-white text-[#00277A] shadow-xs' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Package className="w-4 h-4" />
          <span>Encomiendas y Couriers</span>
        </button>
      </div>

      {tab === 'codigos' && (
        <div className="space-y-4">
          {/* Prefijos móviles y marcación internacional */}
          <section className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-xs font-bold text-[#00277A]">Prefijos móviles de Venezuela (+58)</h2>
              <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                Para llamar desde el exterior: marca <strong>+58</strong> seguido del código sin el cero inicial (ej. +58 212 ó +58 414).
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs tabular-nums">
              {PREFIJOS_MOVILES_VE.map((m) => (
                <span key={m.prefijo} className="text-slate-700">
                  <strong className="font-mono text-[#00277A]">{m.prefijo}</strong> {m.operadora}
                </span>
              ))}
            </div>
          </section>

          {/* Buscador y filtro de códigos fijos */}
          <section className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-4">
            <div className="flex flex-col md:flex-row gap-3 md:items-center md:justify-between">
              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={busqueda}
                  onChange={(e) => setBusqueda(e.target.value)}
                  placeholder="Busca por código (0251), ciudad (Barquisimeto) o estado..."
                  className="w-full min-h-[44px] pl-9 pr-3 rounded-xl border border-slate-300 text-sm"
                />
              </div>

              <div className="flex flex-wrap gap-1">
                {(['Todas', 'Capital', 'Central', 'Occidente', 'Andes', 'Oriente', 'Llanos', 'Guayana', 'Insular'] as RegionFiltro[]).map(
                  (r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setRegion(r)}
                      className={`min-h-[36px] px-2.5 rounded-lg text-xs font-semibold transition ${
                        region === r
                          ? 'bg-[#00277A] text-white'
                          : 'bg-slate-100 text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {r}
                    </button>
                  )
                )}
              </div>
            </div>

            <div className="divide-y divide-slate-100">
              {codigosFiltrados.map((item) => (
                <div
                  key={item.codigo}
                  className="py-3 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-baseline gap-2">
                      <span className="font-mono text-base font-bold text-[#00277A] tabular-nums">
                        {item.codigo}
                      </span>
                      <span className="text-sm font-semibold text-slate-900">{item.estado}</span>
                      <span className="text-xs text-slate-400">· Región {item.region}</span>
                    </div>
                    <p className="text-xs text-slate-600 mt-0.5">{item.ciudades}</p>
                  </div>

                  <button
                    type="button"
                    onClick={() => copiarCodigo(item.codigo)}
                    className="min-h-[40px] px-3 rounded-xl border border-slate-200 hover:border-[#00277A] text-xs font-semibold text-slate-700 hover:text-[#00277A] inline-flex items-center gap-1.5 shrink-0 transition"
                  >
                    {copiado === item.codigo ? (
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    <span className="tabular-nums">{copiado === item.codigo ? 'Copiado' : item.codigo}</span>
                  </button>
                </div>
              ))}
              {codigosFiltrados.length === 0 && (
                <p className="py-6 text-center text-sm text-slate-500">
                  No se encontraron códigos de área para «{busqueda}».
                </p>
              )}
            </div>
          </section>
        </div>
      )}

      {tab === 'atencion' && (
        <section className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-4">
          <div className="flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
                placeholder="Buscar operadora o aerolínea (CANTV, Digitel, Laser...)"
                className="w-full min-h-[44px] pl-9 pr-3 rounded-xl border border-slate-300 text-sm"
              />
            </div>

            <div className="inline-flex p-1 bg-slate-100 rounded-xl gap-1">
              {(['Todas', 'Telecomunicaciones', 'Aerolínea'] as const).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoriaAtencion(cat)}
                  className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold transition ${
                    categoriaAtencion === cat ? 'bg-white text-[#00277A] shadow-2xs' : 'text-slate-600'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <div className="divide-y divide-slate-100">
            {lineasFiltradas.map((l) => (
              <div
                key={l.nombre}
                className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="flex items-baseline gap-2">
                    <span className="text-sm font-bold text-slate-900">{l.nombre}</span>
                    <span className="text-xs text-slate-500">· {l.categoria}</span>
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">{l.canalAlterno}</p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <a
                    href={`tel:${l.telefono.replace(/[^0-9+]/g, '')}`}
                    className="min-h-[40px] px-3.5 rounded-xl bg-[#00277A] hover:bg-[#001d5c] text-white text-xs font-semibold inline-flex items-center gap-1.5 tabular-nums transition"
                  >
                    <PhoneCall className="w-3.5 h-3.5 text-[#F8D800]" />
                    <span>{l.telefono}</span>
                  </a>
                  <a
                    href={l.web}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[40px] px-3 rounded-xl border border-slate-200 hover:border-[#00277A] text-xs font-semibold text-slate-700 hover:text-[#00277A] inline-flex items-center gap-1.5 transition"
                  >
                    <span>Portal</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {tab === 'couriers' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {COURIERS_VENEZUELA.map((c) => (
            <article
              key={c.id}
              className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-col justify-between gap-4"
            >
              <div className="space-y-2.5">
                <div>
                  <h3 className="font-marmelad text-lg font-bold text-[#00277A]">{c.nombre}</h3>
                  <p className="text-xs text-slate-600 mt-0.5">{c.cobertura}</p>
                </div>

                <p className="text-xs text-slate-500">
                  <strong className="text-slate-700">Modalidades:</strong> {c.modalidad}
                </p>

                <ul className="space-y-1.5 pt-2 border-t border-slate-100">
                  {c.consejos.map((tip) => (
                    <li key={tip} className="text-xs text-slate-600 flex items-start gap-2">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                      <span>{tip}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100">
                <a
                  href={`tel:${c.telefono.replace(/[^0-9+]/g, '')}`}
                  className="min-h-[42px] px-3.5 rounded-xl bg-slate-100 hover:bg-blue-50 text-xs font-semibold text-[#00277A] inline-flex items-center gap-1.5 tabular-nums transition"
                >
                  <PhoneCall className="w-3.5 h-3.5" />
                  <span>{c.telefono}</span>
                </a>
                <a
                  href={c.webRastreo}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[42px] px-3.5 rounded-xl bg-[#00277A] hover:bg-[#001d5c] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition"
                >
                  <span>Rastrear envío</span>
                  <ExternalLink className="w-3.5 h-3.5 text-[#F8D800]" />
                </a>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
};
