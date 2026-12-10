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
            <div className="flex items-center gap-2 text-xs font-black text-[#173F46] dark:text-[#B7C77A] uppercase tracking-wider mb-1">
              <span className="w-2 h-2 rounded-full bg-[#718653] dark:bg-[#B7C77A]" />
              <span>Comercio Exterior y Aduanas</span>
              <span className="opacity-40">·</span>
              <span className="text-[#5C6E5F] dark:text-[#A3B09A] font-medium">Decreto 4.944 / Reformas 2026</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-black text-[#263B2B] dark:text-[#F5F1E5]">
              Arancel de Aduanas y Nomenclatura Común
            </h2>
            <p className="text-xs text-[#3E5343] dark:text-[#D7D2C2] mt-1 max-w-2xl">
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
              <label className="block text-[11px] font-bold text-[#3E5343] dark:text-[#D7D2C2] uppercase tracking-wider mb-1">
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
                  className="absolute right-2.5 top-2.5 p-1 text-[#5C6E5F] dark:text-[#A3B09A] hover:text-[#173F46] dark:hover:text-[#B7C77A]"
                  aria-label="Buscar arancel"
                >
                  <IconBuscar className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="sm:col-span-4">
              <label className="block text-[11px] font-bold text-[#3E5343] dark:text-[#D7D2C2] uppercase tracking-wider mb-1">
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

        <div className="flex items-center justify-between text-xs text-[#5C6E5F] dark:text-[#A3B09A] pt-2 border-t border-[#E2DDD0] dark:border-[#2F4736]">
          <span className="tabular-nums">{cargando ? 'Buscando partidas...' : `${totalEncontrados} registros arancelarios listados`}</span>
          <span className="text-[#556B3A] dark:text-[#B7C77A] font-bold flex items-center gap-1">
            <IconCheckCirculo className="w-3.5 h-3.5" /> Base de Datos Oficial
          </span>
        </div>
      </div>

      <div className="space-y-3">
        {resultados.map((item) => (
          <div
            key={item.codigo_limpio}
            className={`${AMANO_CARD_CLASS} p-5 hover:border-[#718653] dark:hover:border-[#B7C77A] transition space-y-3`}
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-[#E2DDD0] dark:border-[#2F4736]">
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-1 rounded-lg bg-[#173F46]/12 dark:bg-[#173F46]/35 border border-[#173F46]/25 text-[#173F46] dark:text-[#9FD0D6] font-black text-sm tabular-nums">
                  {item.codigo_arancelario}
                </span>
                <span className="text-xs text-[#5C6E5F] dark:text-[#A3B09A] font-bold">
                  {item.capitulo}
                </span>
              </div>

              <div className="flex items-center gap-2 tabular-nums">
                <span className="px-2.5 py-0.5 rounded-lg text-xs font-bold bg-[#9A6324]/15 text-[#87551B] dark:text-[#E5B875]">
                  Ad-Valórem: {item.tarifa_ad_valorem}%
                </span>
                <span className="px-2.5 py-0.5 rounded-lg text-xs font-bold bg-[#F5F1E5] dark:bg-[#213326] text-[#263B2B] dark:text-[#F5F1E5]">
                  Unidad: {item.unidad_fisica}
                </span>
              </div>
            </div>

            <div className="text-sm font-bold text-[#263B2B] dark:text-[#F5F1E5] leading-relaxed">
              {item.descripcion}
            </div>

            <div className="space-y-1.5 pt-1">
              <div className="text-[11px] font-bold text-[#3E5343] dark:text-[#D7D2C2] uppercase tracking-wider">
                Regímenes Legales Exigibles para Nacionalización:
              </div>
              <div className="flex flex-wrap gap-1.5">
                {item.regimenes_legales.map((reg, idx) => (
                  <span
                    key={idx}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#F5F1E5] dark:bg-[#111B14] border border-[#E2DDD0] dark:border-[#2F4736] text-[#263B2B] dark:text-[#F5F1E5] text-xs"
                  >
                    <IconDocumentos className="w-3 h-3" />
                    <span>{reg}</span>
                  </span>
                ))}
              </div>
            </div>

            <div className="pt-2 border-t border-[#E2DDD0] dark:border-[#2F4736] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px] text-[#5C6E5F] dark:text-[#A3B09A]">
              <div>
                Norma: <strong className="text-[#263B2B] dark:text-[#F5F1E5]">{item.documento_normativo}</strong> ({item.gaceta_oficial})
              </div>
              <div>
                Estado: <span className="text-[#556B3A] dark:text-[#B7C77A] font-bold">{item.fecha_vigencia}</span>
              </div>
            </div>

            {item.condiciones_especiales && (
              <div className="p-2.5 bg-[#9A6324]/12 dark:bg-[#9A6324]/25 border border-[#9A6324]/30 rounded-xl text-[11px] text-[#7C4D16] dark:text-[#F5F1E5]">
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

      <div className={`${AMANO_SUBCARD_CLASS} p-4 text-xs space-y-1.5 text-[#3E5343] dark:text-[#D7D2C2]`}>
        <div className="font-black text-[#263B2B] dark:text-[#F5F1E5] flex items-center gap-1.5">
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
