import React, { useState, useEffect } from 'react';
import {
  FileSpreadsheet,
  Search,
  BookOpen,
  ShieldCheck,
  AlertCircle,
  ExternalLink,
  Tag,
  CheckCircle2,
  Filter,
} from 'lucide-react';

interface ItemArancel {
  codigo_arancelario: string;
  codigo_limpio: string;
  descripcion: string;
  capitulo: string;
  partida: string;
  subpartida: string;
  tarifa_ad_valorem: number;
  regimenes_legales: string[];
  unidad_fisica: string;
  documento_normativo: string;
  gaceta_oficial: string;
  fecha_publicacion: string;
  fecha_vigencia: string;
  condiciones_especiales?: string;
}

export const ArancelAduanasView: React.FC = () => {
  const [busqueda, setBusqueda] = useState('');
  const [capituloSeleccionado, setCapituloSeleccionado] = useState('');
  const [cargando, setCargando] = useState(false);
  const [resultados, setResultados] = useState<ItemArancel[]>([]);
  const [totalEncontrados, setTotalEncontrados] = useState(0);
  const [itemDetalle, setItemDetalle] = useState<ItemArancel | null>(null);

  const consultarAranceles = async (termino = '', cap = '') => {
    setCargando(true);
    try {
      const params = new URLSearchParams();
      if (termino.trim()) params.append('q', termino.trim());
      if (cap.trim()) params.append('capitulo', cap.trim());

      const res = await fetch(`/api/servicios/arancel?${params.toString()}`);
      const data = await res.json();
      setResultados(data.resultados || []);
      setTotalEncontrados(data.totalEncontrados || 0);
    } catch (err) {
      console.error('Error al consultar arancel:', err);
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    consultarAranceles('', '');
  }, []);

  const handleBuscar = (e: React.FormEvent) => {
    e.preventDefault();
    consultarAranceles(busqueda, capituloSeleccionado);
  };

  return (
    <div className="space-y-6">
      {/* Cabecera del Módulo */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold text-[#00277A] uppercase tracking-wider mb-1">
              <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
              <span>Comercio Exterior y Aduanas</span>
              <span className="text-slate-300">·</span>
              <span className="text-slate-500 font-medium">Decreto 4.944 / Reformas 2026</span>
            </div>
            <h2 className="font-marmelad text-2xl sm:text-3xl font-bold text-[#00277A]">
              Arancel de Aduanas y Nomenclatura Común
            </h2>
            <p className="text-xs text-slate-500 mt-1 max-w-2xl">
              Base de datos propia estructurada conforme al Arancel de Aduanas de Venezuela (G.O. Extraordinaria N° 6.784 y reformas 2026).
              Consulte códigos arancelarios de 10 dígitos, tarifas ad-valórem y regímenes legales exigibles.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <a
              href="https://tradex.com.ve"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 transition"
            >
              <span>Referencia Tradex</span>
              <ExternalLink className="w-3.5 h-3.5 text-[#0050B8]" />
            </a>
          </div>
        </div>
      </div>

      {/* Formulario de Búsqueda y Filtro por Capítulo */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
        <form onSubmit={handleBuscar} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
            <div className="sm:col-span-8">
              <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                Buscar por código (ej. 1006.30, 8471, 3004) o por descripción (ej. arroz, laptops, medicamentos)
              </label>
              <div className="relative">
                <input
                  type="text"
                  value={busqueda}
                  onChange={(e) => setBusqueda(e.target.value)}
                  placeholder="Ingrese código o término a buscar..."
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-[#00277A] bg-white pr-10"
                />
                <button
                  type="submit"
                  className="absolute right-2 top-2 p-1 text-slate-400 hover:text-[#00277A]"
                >
                  <Search className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="sm:col-span-4">
              <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                Filtrar por Capítulo
              </label>
              <select
                value={capituloSeleccionado}
                onChange={(e) => {
                  setCapituloSeleccionado(e.target.value);
                  consultarAranceles(busqueda, e.target.value);
                }}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-xs bg-white text-slate-800"
              >
                <option value="">Todos los Capítulos</option>
                <option value="Capítulo 01">Capítulo 01: Animales vivos</option>
                <option value="Capítulo 04">Capítulo 04: Leche y lácteos</option>
                <option value="Capítulo 10">Capítulo 10: Cereales (Arroz, etc.)</option>
                <option value="Capítulo 30">Capítulo 30: Productos farmacéuticos</option>
                <option value="Capítulo 84">Capítulo 84: Máquinas y computación</option>
                <option value="Capítulo 85">Capítulo 85: Equipos eléctricos y telefonía</option>
                <option value="Capítulo 87">Capítulo 87: Vehículos automóviles</option>
              </select>
            </div>
          </div>
        </form>

        <div className="flex items-center justify-between text-xs text-slate-500 pt-2 border-t border-slate-100">
          <span>{cargando ? 'Buscando partidas...' : `${totalEncontrados} registros arancelarios listados`}</span>
          <span className="text-emerald-700 font-semibold flex items-center gap-1">
            <CheckCircle2 className="w-3.5 h-3.5" /> Base de Datos Oficial
          </span>
        </div>
      </div>

      {/* Listado de Códigos Arancelarios */}
      <div className="space-y-3">
        {resultados.map((item) => (
          <div
            key={item.codigo_limpio}
            className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs hover:border-[#00277A] transition space-y-3"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-1 rounded-lg bg-blue-50 border border-blue-200 text-[#00277A] font-mono font-bold text-sm">
                  {item.codigo_arancelario}
                </span>
                <span className="text-xs text-slate-500 font-medium">
                  {item.capitulo}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-50 text-amber-900 border border-amber-200">
                  Ad-Valórem: {item.tarifa_ad_valorem}%
                </span>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-slate-100 text-slate-700">
                  Unidad: {item.unidad_fisica}
                </span>
              </div>
            </div>

            <div className="text-sm font-semibold text-slate-900 leading-relaxed">
              {item.descripcion}
            </div>

            {/* Regímenes Legales Obligatorios */}
            <div className="space-y-1.5 pt-1">
              <div className="text-[11px] font-bold text-slate-700 uppercase tracking-wider">
                Regímenes Legales Exigibles para Nacionalización:
              </div>
              <div className="flex flex-wrap gap-1.5">
                {item.regimenes_legales.map((reg, idx) => (
                  <span
                    key={idx}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200 text-slate-700 text-xs"
                  >
                    <Tag className="w-3 h-3 text-[#0050B8]" />
                    <span>{reg}</span>
                  </span>
                ))}
              </div>
            </div>

            {/* Marco Normativo y Condiciones Especiales */}
            <div className="pt-2 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px] text-slate-500">
              <div>
                Norma: <strong className="text-slate-700">{item.documento_normativo}</strong> ({item.gaceta_oficial})
              </div>
              <div>
                Estado: <span className="text-emerald-700 font-semibold">{item.fecha_vigencia}</span>
              </div>
            </div>

            {item.condiciones_especiales && (
              <div className="p-2.5 bg-amber-50/70 border border-amber-200/80 rounded-xl text-[11px] text-amber-900">
                <strong>Nota Técnica:</strong> {item.condiciones_especiales}
              </div>
            )}
          </div>
        ))}

        {resultados.length === 0 && !cargando && (
          <div className="p-8 text-center bg-white rounded-2xl border border-slate-200 text-slate-500 space-y-2">
            <AlertCircle className="w-8 h-8 text-slate-400 mx-auto" />
            <div className="text-sm font-bold text-slate-700">No se encontraron subpartidas coincidentes</div>
            <p className="text-xs">Intente con otro término o seleccione Todos los Capítulos.</p>
          </div>
        )}
      </div>

      {/* Advertencia Legal Obligatoria */}
      <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 text-xs space-y-1.5 text-slate-700">
        <div className="font-bold text-[#00277A] flex items-center gap-1.5">
          <ShieldCheck className="w-4 h-4 text-emerald-600" />
          <span>Aviso Legal y Advertencia Aduanera Obligatoria</span>
        </div>
        <p className="leading-relaxed text-[11px]">
          Esta herramienta tiene carácter <strong>estrictamente informativo y de orientación técnica preliminar</strong>. No constituye una clasificación arancelaria oficial, peritaje aduanero ni resolución vinculante emitida por la Intendencia Nacional de Aduanas del SENIAT. Para la liquidación de gravámenes o importación/exportación definitiva, consulte la Gaceta Oficial vigente o solicite un criterio oficial ante la aduana principal correspondiente.
        </p>
      </div>
    </div>
  );
};
