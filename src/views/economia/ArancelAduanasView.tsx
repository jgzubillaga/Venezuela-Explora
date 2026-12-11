import React, { useState, useEffect } from 'react';
import {
  AMANO_BTN_SECONDARY,
  AMANO_CARD_CLASS,
  AMANO_INPUT_CLASS,
  AMANO_SUBCARD_CLASS,
  EmptyState,
} from '../../components/ui/DesignSystem';
import {
  IconBuscar,
  IconCheckCirculo,
  IconDocumentos,
  IconEnlaceExterno,
  IconEscudo,
  IconSinResultados,
} from '../../components/brand/AManoIcons';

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
      <div className={`${AMANO_CARD_CLASS} p-5`}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-black text-[#1456A0] dark:text-[#63A4FF] uppercase tracking-wider mb-1">
              <span className="w-2 h-2 rounded-full bg-[#1456A0] dark:bg-[#63A4FF]" />
              <span>Comercio Exterior y Aduanas</span>
              <span className="opacity-40">·</span>
              <span className="text-[#627D98] dark:text-[#8EA4BE] font-medium">Decreto 4.944 / Reformas 2026</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-black text-[#102A43] dark:text-[#F5F7FA]">
              Arancel de Aduanas y Nomenclatura Común
            </h2>
            <p className="text-xs text-[#334E68] dark:text-[#CBD5E1] mt-1 max-w-2xl">
              Base de datos estructurada conforme al Arancel de Aduanas de Venezuela (G.O. Extraordinaria N° 6.784 y reformas 2026).
            </p>
          </div>

          <a
            href="https://tradex.com.ve"
            target="_blank"
            rel="noopener noreferrer"
            className={`${AMANO_BTN_SECONDARY} shrink-0 self-start sm:self-center`}
          >
            <span>Referencia Tradex</span>
            <IconEnlaceExterno className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>

      <div className={`${AMANO_CARD_CLASS} p-5 space-y-4`}>
        <form onSubmit={handleBuscar} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
            <div className="sm:col-span-8">
              <label className="block text-[11px] font-bold text-[#334E68] dark:text-[#CBD5E1] uppercase tracking-wider mb-1">
                Buscar por código (ej. 1006.30, 8471, 3004) o descripción
              </label>
              <div className="relative">
                <input
                  type="text"
                  value={busqueda}
                  onChange={(e) => setBusqueda(e.target.value)}
                  placeholder="Ingrese código o término a buscar..."
                  className={`${AMANO_INPUT_CLASS} pr-10`}
                />
                <button
                  type="submit"
                  className="absolute right-2.5 top-2.5 p-1 text-[#627D98] dark:text-[#8EA4BE] hover:text-[#1456A0] dark:hover:text-[#63A4FF]"
                  aria-label="Buscar arancel"
                >
                  <IconBuscar className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="sm:col-span-4">
              <label className="block text-[11px] font-bold text-[#334E68] dark:text-[#CBD5E1] uppercase tracking-wider mb-1">
                Filtrar por Capítulo
              </label>
              <select
                value={capituloSeleccionado}
                onChange={(e) => {
                  setCapituloSeleccionado(e.target.value);
                  consultarAranceles(busqueda, e.target.value);
                }}
                className={AMANO_INPUT_CLASS}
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

        <div className="flex items-center justify-between text-xs text-[#627D98] dark:text-[#8EA4BE] pt-2 border-t border-[#E2E7EE] dark:border-[#233854]">
          <span className="tabular-nums">{cargando ? 'Buscando partidas...' : `${totalEncontrados} registros arancelarios listados`}</span>
          <span className="text-[#1456A0] dark:text-[#63A4FF] font-bold flex items-center gap-1">
            <IconCheckCirculo className="w-3.5 h-3.5" /> Base de Datos Oficial
          </span>
        </div>
      </div>

      <div className="space-y-3">
        {resultados.map((item) => (
          <div
            key={item.codigo_limpio}
            className={`${AMANO_CARD_CLASS} p-5 hover:border-[#1456A0] dark:hover:border-[#63A4FF] transition space-y-3`}
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-[#E2E7EE] dark:border-[#233854]">
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-1 rounded-lg bg-[#1456A0]/12 dark:bg-[#3979C9]/22 border border-[#1456A0]/25 text-[#1456A0] dark:text-[#63A4FF] font-black text-sm tabular-nums">
                  {item.codigo_arancelario}
                </span>
                <span className="text-xs text-[#627D98] dark:text-[#8EA4BE] font-bold">
                  {item.capitulo}
                </span>
              </div>

              <div className="flex items-center gap-2 tabular-nums">
                <span className="px-2.5 py-0.5 rounded-lg text-xs font-bold bg-[#F5C928]/22 dark:bg-[#F5C928]/16 text-[#102A43] dark:text-[#F5C928]">
                  Ad-Valórem: {item.tarifa_ad_valorem}%
                </span>
                <span className="px-2.5 py-0.5 rounded-lg text-xs font-bold bg-[#F1F3F6] dark:bg-[#1B2F4A] text-[#102A43] dark:text-[#F5F7FA]">
                  Unidad: {item.unidad_fisica}
                </span>
              </div>
            </div>

            <div className="text-sm font-bold text-[#102A43] dark:text-[#F5F7FA] leading-relaxed">
              {item.descripcion}
            </div>

            <div className="space-y-1.5 pt-1">
              <div className="text-[11px] font-bold text-[#334E68] dark:text-[#CBD5E1] uppercase tracking-wider">
                Regímenes Legales Exigibles para Nacionalización:
              </div>
              <div className="flex flex-wrap gap-1.5">
                {item.regimenes_legales.map((reg, idx) => (
                  <span
                    key={idx}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#F1F3F6] dark:bg-[#0D1726] border border-[#E2E7EE] dark:border-[#233854] text-[#102A43] dark:text-[#F5F7FA] text-xs"
                  >
                    <IconDocumentos className="w-3 h-3" />
                    <span>{reg}</span>
                  </span>
                ))}
              </div>
            </div>

            <div className="pt-2 border-t border-[#E2E7EE] dark:border-[#233854] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px] text-[#627D98] dark:text-[#8EA4BE]">
              <div>
                Norma: <strong className="text-[#102A43] dark:text-[#F5F7FA]">{item.documento_normativo}</strong> ({item.gaceta_oficial})
              </div>
              <div>
                Estado: <span className="text-[#1456A0] dark:text-[#63A4FF] font-bold">{item.fecha_vigencia}</span>
              </div>
            </div>

            {item.condiciones_especiales && (
              <div className="p-2.5 bg-[#F5C928]/16 dark:bg-[#F5C928]/14 border border-[#F5C928]/55 dark:border-[#F5C928]/40 rounded-xl text-[11px] text-[#102A43] dark:text-[#F5F7FA]">
                <strong>Nota Técnica:</strong> {item.condiciones_especiales}
              </div>
            )}
          </div>
        ))}

        {resultados.length === 0 && !cargando && (
          <EmptyState
            titulo="No se encontraron subpartidas coincidentes"
            descripcion="Intenta con otro término o selecciona Todos los Capítulos."
            icono={IconSinResultados}
            compacto
          />
        )}
      </div>

      <div className={`${AMANO_SUBCARD_CLASS} p-4 text-xs space-y-1.5 text-[#334E68] dark:text-[#CBD5E1]`}>
        <div className="font-black text-[#102A43] dark:text-[#F5F7FA] flex items-center gap-1.5">
          <IconEscudo className="w-4 h-4" />
          <span>Aviso Legal y Advertencia Aduanera Obligatoria</span>
        </div>
        <p className="leading-relaxed text-[11px]">
          Esta herramienta tiene carácter <strong>estrictamente informativo y de orientación técnica preliminar</strong>. No constituye clasificación arancelaria oficial ni resolución vinculante ante el SENIAT.
        </p>
      </div>
    </div>
  );
};
