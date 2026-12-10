import React, { useState, useEffect, useMemo } from 'react';
import {
  AMANO_BTN_SECONDARY,
  AMANO_CARD_CLASS,
  AMANO_INPUT_CLASS,
  AMANO_SUBCARD_CLASS,
  SegmentedTabs,
} from '../../components/ui/DesignSystem';
import {
  IconAlerta,
  IconBuscar,
  IconCheckCirculo,
  IconChevronAbajo,
  IconDestello,
  IconDocumentos,
  IconEscudo,
  IconIva,
  IconLibro,
} from '../../components/brand/AManoIcons';

interface ReglaIva {
  id: string;
  productoOServicio: string;
  categoria: string;
  tipo: string;
  tratamiento: 'GRAVADO' | 'EXENTO' | 'EXONERADO' | 'NO_SUJETO';
  alicuotaTipo: string;
  porcentaje: number;
  porcentajeEfectivoStr: string;
  fundamentoLegal: string;
  articuloLey: string;
  literalONumeral?: string;
  condicionesAplicacion: string;
  diferenciacionJuridica: string;
  gacetaOficial: string;
  estadoVerificacion?: string;
}

interface RenglonIvaConfig {
  id: string;
  titulo: string;
  alicuotaTag: string;
  alicuotaColor: string;
  descripcionCorta: string;
  fundamentoGeneral: string;
  gaceta: string;
  diferenciacionDoctrina: string;
  ejemploCotidiano: string;
  criterioFiltro: (r: ReglaIva) => boolean;
}

const RENGLONES_OFICIALES: RenglonIvaConfig[] = [
  {
    id: 'renglon-general',
    titulo: '1. Alícuota General (16%) — Bienes y Servicios Comerciales Ordinarios',
    alicuotaTag: '16% IVA',
    alicuotaColor: 'border-[#E2DDD0] dark:border-[#2F4736] bg-[#F5F1E5] dark:bg-[#213326] text-[#263B2B] dark:text-[#F5F1E5]',
    descripcionCorta: 'Tarifa general supletoria aplicable a la venta de bienes muebles corporales y prestación de servicios a título oneroso.',
    fundamentoGeneral: 'Artículo 27 de la Ley del IVA (Encabezamiento)',
    gaceta: 'G.O. Extraordinaria N° 6.507',
    diferenciacionDoctrina: 'RÉGIMEN ORDINARIO: Constituye la regla general del sistema tributario venezolano. Todo bien o servicio que no tenga una dispensa legal o tasa especial tributa al 16%.',
    ejemploCotidiano: 'Compra de ropa, calzado, electrodomésticos, repuestos para vehículos, servicios profesionales independientes, mantenimiento y telefonía celular.',
    criterioFiltro: (r) => r.tratamiento === 'GRAVADO' && r.alicuotaTipo === 'GENERAL',
  },
  {
    id: 'renglon-reducida',
    titulo: '2. Alícuota Reducida (8%) — Proteína Animal y Fletes Pecuarios',
    alicuotaTag: '8% IVA',
    alicuotaColor: 'border-[#173F46]/30 bg-[#173F46]/12 dark:bg-[#173F46]/40 text-[#173F46] dark:text-[#9FD0D6]',
    descripcionCorta: 'Tasa preferencial para carnes de consumo popular, ganado pecuario en pie y transporte terrestre pecuario.',
    fundamentoGeneral: 'Artículo 63 de la Ley del IVA (Literales a, b y c)',
    gaceta: 'G.O. Extraordinaria N° 6.507',
    diferenciacionDoctrina: 'ALÍCUOTA REDUCIDA: Hecho imponible plenamente configurado, pero con una tarifa menor a la general para abaratar costos de la canasta proteica nacional.',
    ejemploCotidiano: 'Compra de carne de res o cerdo en carnicería o supermercado; transporte en camión de ganado en pie desde la finca ganadera hasta el matadero industrial.',
    criterioFiltro: (r) => r.tratamiento === 'GRAVADO' && r.alicuotaTipo === 'REDUCIDA',
  },
  {
    id: 'renglon-suntuaria',
    titulo: '3. Alícuota Adicional Bienes de Lujo (15% que suma 31% consolidado)',
    alicuotaTag: '31% Total',
    alicuotaColor: 'border-[#9A6324]/30 bg-[#9A6324]/15 dark:bg-[#9A6324]/28 text-[#87551B] dark:text-[#E5B875]',
    descripcionCorta: 'Recargo impositivo adicional del 15% que se acumula a la alícuota general del 16%, totalizando una tasa efectiva del 31% sobre consumo suntuario.',
    fundamentoGeneral: 'Artículos 61 y 62 de la Ley del IVA',
    gaceta: 'G.O. Extraordinaria N° 6.507',
    diferenciacionDoctrina: 'SOBRETASA SUNTUARIA: Gravamen progresivo diseñado para desalentar el consumo suntuario y gravar la capacidad contributiva extraordinaria.',
    ejemploCotidiano: 'Adquisición de vehículos particulares con valor FOB aduana superior a USD $40.000, joyas de oro con diamantes, yates privados y aeronaves civiles.',
    criterioFiltro: (r) => r.alicuotaTipo === 'ADICIONAL_SUNTUARIA',
  },
  {
    id: 'renglon-bienes-exentos',
    titulo: '4. Bienes Exentos por Mandato Legal (Art. 18) — Alimentos Básicos y Medicinas',
    alicuotaTag: '0% Exento',
    alicuotaColor: 'border-[#718653]/35 bg-[#718653]/16 dark:bg-[#718653]/28 text-[#556B3A] dark:text-[#B7C77A]',
    descripcionCorta: 'Dispensa legal objetiva prevista taxativamente en la Ley. No genera débito fiscal ni requiere decreto del Presidente.',
    fundamentoGeneral: 'Artículo 18 de la Ley del IVA (Numerales 1 al 10)',
    gaceta: 'G.O. Extraordinaria N° 6.507',
    diferenciacionDoctrina: 'EXENCIÓN POR LEY: La dispensa nace directamente del texto legal aprobado por la Asamblea Nacional. Protege derechos fundamentales (alimentación, salud, cultura).',
    ejemploCotidiano: 'Compra en abasto de harina de maíz precocida (harina PAN), arroz blanco, pan campesino, sal comestible, leche líquida, huevos, antibióticos y libros escolares.',
    criterioFiltro: (r) => r.tratamiento === 'EXENTO' && r.tipo === 'Bien',
  },
  {
    id: 'renglon-servicios-exentos',
    titulo: '5. Servicios Exentos por Mandato Legal (Art. 19) — Transporte, Educación y Salud',
    alicuotaTag: '0% Exento',
    alicuotaColor: 'border-[#1F635C]/30 bg-[#1F635C]/14 dark:bg-[#1F635C]/32 text-[#19534D] dark:text-[#86D1C8]',
    descripcionCorta: 'Prestaciones de servicios esenciales de movilidad, educación, asistencia médica y servicios públicos residenciales.',
    fundamentoGeneral: 'Artículo 19 de la Ley del IVA (Numerales 1 al 8)',
    gaceta: 'G.O. Extraordinaria N° 6.507',
    diferenciacionDoctrina: 'EXENCIÓN LEGAL EN SERVICIOS: Prestaciones de servicio que quedan eximidas de cobro y entero de IVA por su carácter social primordial.',
    ejemploCotidiano: 'Pasaje en autobús urbano, Metro o ferri; matrícula mensual en colegio o universidad; consulta con médico u odontólogo; factura residencial de agua potable y electricidad.',
    criterioFiltro: (r) => r.tratamiento === 'EXENTO' && r.tipo === 'Servicio',
  },
  {
    id: 'renglon-exonerados',
    titulo: '6. Operaciones Exoneradas (Decretos Ejecutivos del Presidente de la República)',
    alicuotaTag: 'Exonerado',
    alicuotaColor: 'border-[#244E66]/30 bg-[#244E66]/14 dark:bg-[#244E66]/35 text-[#1C4257] dark:text-[#8DC0DE]',
    descripcionCorta: 'Beneficios y dispensas temporales acordados por el Ejecutivo Nacional mediante Decretos en Consejo de Ministros.',
    fundamentoGeneral: 'Artículos 73 y siguientes del Código Orgánico Tributario (COT)',
    gaceta: 'Gacetas Oficiales periódicas con plazo de caducidad',
    diferenciacionDoctrina: 'EXONERACIÓN EJECUTIVA: A diferencia de la exención (que es permanente mientras rija la ley), la exoneración es una gracia temporal otorgada por decreto presidencial.',
    ejemploCotidiano: 'Decretos anuales de exoneración de IVA para importación de bienes de capital industrial, maquinaria agrícola o contingencias de insumos médicos de emergencia.',
    criterioFiltro: (r) => r.tratamiento === 'EXONERADO',
  },
  {
    id: 'renglon-no-sujetos',
    titulo: '7. Operaciones No Sujetas (Art. 16) — Supuestos Fuera del Hecho Imponible',
    alicuotaTag: 'No Sujeto',
    alicuotaColor: 'border-[#9E3B33]/30 bg-[#9E3B33]/12 dark:bg-[#9E3B33]/28 text-[#8A2F28] dark:text-[#EB8B83]',
    descripcionCorta: 'Actos y negocios jurídicos que por su naturaleza civil o laboral no configuran el hecho imponible del IVA.',
    fundamentoGeneral: 'Artículo 16 de la Ley del IVA (Numerales 1 al 5)',
    gaceta: 'G.O. Extraordinaria N° 6.507',
    diferenciacionDoctrina: 'NO SUJECIÓN: No hay nacimiento de la obligación tributaria por no encajar en la definición de venta mercantil u operación comercial ordinaria. No hay IVA.',
    ejemploCotidiano: 'Venta de una casa o apartamento particular; sueldos cobrados por trabajadores bajo contrato laboral (LOTTT); herencias y legados familiares; indemnizaciones de seguros.',
    criterioFiltro: (r) => r.tratamiento === 'NO_SUJETO',
  },
];

export const ClasificacionIvaView: React.FC = () => {
  const [seccionActiva, setSeccionActiva] = useState<'calculadora' | 'clasificacion'>('calculadora');
  const [modoCalculo, setModoCalculo] = useState<'base_a_total' | 'total_a_base'>('base_a_total');
  const [alicuotaSeleccionada, setAlicuotaSeleccionada] = useState<number>(16);
  const [montoInput, setMontoInput] = useState<string>('1000');

  const [busqueda, setBusqueda] = useState('');
  const [filtroTratamiento, setFiltroTratamiento] = useState<string>('todos');
  const [reglas, setReglas] = useState<ReglaIva[]>([]);
  const [seccionesAbiertas, setSeccionesAbiertas] = useState<Record<string, boolean>>({});

  const ALICUOTAS_DISPONIBLES = [
    {
      porcentaje: 16,
      nombre: 'General (16%)',
      articulos: 'Arts. 27 y 63 Ley del IVA',
    },
    {
      porcentaje: 8,
      nombre: 'Reducida (8%)',
      articulos: 'Arts. 27 y 64 Ley del IVA',
    },
    {
      porcentaje: 31,
      nombre: 'Suntuaria (31%)',
      articulos: 'Arts. 27 y 61 Ley del IVA',
    },
    {
      porcentaje: 0,
      nombre: 'Exento (0%)',
      articulos: 'Arts. 17 y 18 Ley del IVA',
    },
  ];

  const calculoIva = useMemo(() => {
    const rawNum = montoInput.trim().replace(/\./g, '').replace(',', '.');
    const valor = parseFloat(rawNum);

    if (isNaN(valor) || valor < 0) {
      return { base: 0, montoIva: 0, total: 0, alicuota: alicuotaSeleccionada, esValido: false };
    }

    if (modoCalculo === 'base_a_total') {
      const base = Math.round(valor * 100) / 100;
      const montoIva = Math.round(base * (alicuotaSeleccionada / 100) * 100) / 100;
      const total = Math.round((base + montoIva) * 100) / 100;
      return { base, montoIva, total, alicuota: alicuotaSeleccionada, esValido: true };
    } else {
      const total = Math.round(valor * 100) / 100;
      const factor = 1 + alicuotaSeleccionada / 100;
      const base = alicuotaSeleccionada > 0 ? Math.round((total / factor) * 100) / 100 : total;
      const montoIva = Math.round((total - base) * 100) / 100;
      return { base, montoIva, total, alicuota: alicuotaSeleccionada, esValido: true };
    }
  }, [montoInput, modoCalculo, alicuotaSeleccionada]);

  const formatearMontoBs = (num: number): string => {
    return (
      new Intl.NumberFormat('es-VE', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      }).format(num) + ' Bs.'
    );
  };

  const consultarReglas = async (q = '') => {
    try {
      const params = new URLSearchParams();
      if (q.trim()) params.append('q', q.trim());
      const res = await fetch(`/api/servicios/iva?${params.toString()}`);
      const data = await res.json();
      setReglas(data.resultados || []);
    } catch (err) {
      console.error('Error al consultar reglas de IVA:', err);
    }
  };

  useEffect(() => {
    consultarReglas('');
  }, []);

  const handleBuscar = (e: React.FormEvent) => {
    e.preventDefault();
    consultarReglas(busqueda);
    if (busqueda.trim()) {
      const todas: Record<string, boolean> = {};
      RENGLONES_OFICIALES.forEach((r) => {
        todas[r.id] = true;
      });
      setSeccionesAbiertas(todas);
    }
  };

  const toggleSeccion = (id: string) => {
    setSeccionesAbiertas((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const expandirTodos = () => {
    const todas: Record<string, boolean> = {};
    RENGLONES_OFICIALES.forEach((r) => {
      todas[r.id] = true;
    });
    setSeccionesAbiertas(todas);
  };

  const plegarTodos = () => setSeccionesAbiertas({});

  const renglonesConDatos = useMemo(() => {
    return RENGLONES_OFICIALES.map((renglon) => {
      let items = reglas.filter(renglon.criterioFiltro);

      if (filtroTratamiento !== 'todos') {
        items = items.filter((i) => i.tratamiento === filtroTratamiento);
      }

      return {
        ...renglon,
        items,
        totalItems: items.length,
      };
    });
  }, [reglas, filtroTratamiento]);

  return (
    <div className="space-y-6">
      {/* Cabecera */}
      <div className={`${AMANO_CARD_CLASS} p-5`}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-black text-[#173F46] dark:text-[#B7C77A] uppercase tracking-wider mb-1">
              <span className="w-2.5 h-2.5 rounded-full bg-[#9E3B33]" />
              <span>Legislación Tributaria Nacional de Venezuela</span>
              <span className="opacity-40">·</span>
              <span className="text-[#5C6E5F] dark:text-[#A3B09A] font-medium">Ley del IVA</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-black text-[#263B2B] dark:text-[#F5F1E5]">
              Calculadora y Clasificación de IVA
            </h2>
            <p className="text-xs text-[#3E5343] dark:text-[#D7D2C2] mt-1 max-w-3xl leading-relaxed">
              Realiza <strong>cálculos directos y desgloses bidireccionales</strong> con las alícuotas vigentes (16%, 8%, 31%, 0%) y consulta la clasificación oficial por renglones.
            </p>
          </div>

          <span className="px-3 py-1.5 rounded-xl bg-[#9E3B33]/12 dark:bg-[#9E3B33]/25 border border-[#9E3B33]/30 text-xs font-black text-[#8A2F28] dark:text-[#EB8B83] self-start sm:self-center shrink-0">
            G.O. Ext. 6.507
          </span>
        </div>
      </div>

      <SegmentedTabs
        activeId={seccionActiva}
        onChange={setSeccionActiva}
        ariaLabel="Secciones de IVA"
        items={[
          { id: 'calculadora', label: 'Calculadora Bidireccional de IVA', icono: IconIva },
          { id: 'clasificacion', label: 'Guía y Clasificación (7 Renglones)', icono: IconLibro },
        ]}
      />

      {/* VISTA 1: CALCULADORA BIDIRECCIONAL */}
      {seccionActiva === 'calculadora' && (
        <div className="max-w-4xl mx-auto space-y-6">
          <div className={`${AMANO_CARD_CLASS} p-6 space-y-6`}>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#E2DDD0] dark:border-[#2F4736]">
              <div>
                <h3 className="font-black text-lg text-[#263B2B] dark:text-[#F5F1E5] flex items-center gap-2">
                  <IconIva className="w-5 h-5" />
                  <span>Calculadora Oficial de IVA en Bolívares</span>
                </h3>
                <p className="text-xs text-[#5C6E5F] dark:text-[#A3B09A] mt-0.5">
                  Cálculo exacto a dos decimales conforme a la técnica contable y fiscal venezolana.
                </p>
              </div>

              <div className="inline-flex p-1 bg-[#F5F1E5] dark:bg-[#213326] rounded-xl border border-[#E2DDD0] dark:border-[#2F4736]">
                <button
                  type="button"
                  onClick={() => setModoCalculo('base_a_total')}
                  className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-bold transition ${
                    modoCalculo === 'base_a_total'
                      ? 'bg-[#173F46] dark:bg-[#B7C77A] text-[#F5F1E5] dark:text-[#111B14] shadow-xs'
                      : 'text-[#3E5343] dark:text-[#D7D2C2]'
                  }`}
                >
                  Monto Base → Total
                </button>
                <button
                  type="button"
                  onClick={() => setModoCalculo('total_a_base')}
                  className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-bold transition ${
                    modoCalculo === 'total_a_base'
                      ? 'bg-[#173F46] dark:bg-[#B7C77A] text-[#F5F1E5] dark:text-[#111B14] shadow-xs'
                      : 'text-[#3E5343] dark:text-[#D7D2C2]'
                  }`}
                >
                  Total con IVA → Desglose
                </button>
              </div>
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-black text-[#3E5343] dark:text-[#D7D2C2] uppercase tracking-wider">
                Seleccione la alícuota aplicable:
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {ALICUOTAS_DISPONIBLES.map((ali) => {
                  const seleccionada = alicuotaSeleccionada === ali.porcentaje;
                  return (
                    <button
                      key={ali.porcentaje}
                      type="button"
                      onClick={() => setAlicuotaSeleccionada(ali.porcentaje)}
                      className={`min-h-[44px] p-3 rounded-xl border text-left transition flex flex-col justify-between gap-1 ${
                        seleccionada
                          ? 'border-[#173F46] dark:border-[#B7C77A] bg-[#173F46]/10 dark:bg-[#718653]/25 ring-2 ring-[#173F46]/30 dark:ring-[#B7C77A]/35'
                          : 'border-[#E2DDD0] dark:border-[#2F4736] bg-[#F5F1E5] dark:bg-[#111B14] hover:border-[#718653]'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-black text-sm text-[#263B2B] dark:text-[#F5F1E5]">{ali.nombre}</span>
                        <span
                          className={`text-[10px] font-black px-1.5 py-0.5 rounded tabular-nums ${
                            seleccionada
                              ? 'bg-[#173F46] dark:bg-[#B7C77A] text-[#F5F1E5] dark:text-[#111B14]'
                              : 'bg-white dark:bg-[#213326] text-[#3E5343] dark:text-[#D7D2C2]'
                          }`}
                        >
                          {ali.porcentaje}%
                        </span>
                      </div>
                      <span className="text-[10px] text-[#5C6E5F] dark:text-[#A3B09A]">{ali.articulos}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="block text-xs font-black text-[#3E5343] dark:text-[#D7D2C2] uppercase tracking-wider">
                  {modoCalculo === 'base_a_total'
                    ? 'Ingrese el Monto Base Imponible (Sin IVA):'
                    : 'Ingrese el Monto Total de la Factura (Con IVA Incluido):'}
                </label>
                {montoInput && (
                  <button
                    type="button"
                    onClick={() => setMontoInput('')}
                    className="text-xs text-[#5C6E5F] dark:text-[#A3B09A] hover:text-[#263B2B] dark:hover:text-[#F5F1E5]"
                  >
                    Limpiar
                  </button>
                )}
              </div>

              <div className="relative">
                <input
                  type="text"
                  inputMode="decimal"
                  value={montoInput}
                  onChange={(e) => setMontoInput(e.target.value)}
                  placeholder="0,00"
                  className={`${AMANO_INPUT_CLASS} min-h-[50px] text-lg font-black tabular-nums pr-32`}
                />
                <span className="absolute right-4 top-3.5 text-sm font-bold text-[#5C6E5F] dark:text-[#A3B09A]">
                  Bolívares (Bs.)
                </span>
              </div>
            </div>

            {/* Tarjeta de Resultados */}
            <div className="p-5 rounded-2xl bg-[#263B2B] dark:bg-[#111B14] border border-[#263B2B] dark:border-[#718653]/40 text-[#F5F1E5] shadow-sm space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-white/15">
                <span className="text-xs font-black uppercase tracking-wider text-[#B7C77A]">
                  Resumen de Liquidación Tributaria
                </span>
                <span className="text-xs px-2.5 py-0.5 rounded-lg bg-white/15 text-[#F5F1E5] font-bold">
                  {modoCalculo === 'base_a_total' ? 'Cálculo de Base a Total' : 'Desglose Inclusivo'}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 tabular-nums">
                <div className="p-3 bg-white/10 rounded-xl space-y-1">
                  <span className="text-[11px] text-[#D7D2C2]">Base Imponible:</span>
                  <div className="font-black text-lg text-[#F5F1E5]">{formatearMontoBs(calculoIva.base)}</div>
                </div>

                <div className="p-3 bg-white/10 rounded-xl space-y-1">
                  <span className="text-[11px] text-[#D7D2C2]">Alícuota Aplicada:</span>
                  <div className="font-black text-lg text-[#B7C77A]">{calculoIva.alicuota}%</div>
                </div>

                <div className="p-3 bg-white/10 rounded-xl space-y-1">
                  <span className="text-[11px] text-[#D7D2C2]">Monto del IVA:</span>
                  <div className="font-black text-lg text-[#F5F1E5]">{formatearMontoBs(calculoIva.montoIva)}</div>
                </div>

                <div className="p-3 bg-white/15 rounded-xl border border-[#B7C77A]/35 space-y-1">
                  <span className="text-[11px] text-[#B7C77A] font-black">Total a Pagar:</span>
                  <div className="font-black text-xl text-[#F5F1E5]">{formatearMontoBs(calculoIva.total)}</div>
                </div>
              </div>

              <div className="pt-2 border-t border-white/10 flex flex-wrap items-center justify-between text-[11px] text-[#D7D2C2]">
                <span>
                  Fundamento de la tasa:{' '}
                  <strong>{ALICUOTAS_DISPONIBLES.find((a) => a.porcentaje === alicuotaSeleccionada)?.articulos}</strong>
                </span>
                <span>G.O. Extraordinaria N° 6.507</span>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
              <div className={`${AMANO_SUBCARD_CLASS} p-4 space-y-2`}>
                <div className="font-black text-[#263B2B] dark:text-[#F5F1E5] flex items-center gap-1.5">
                  <IconLibro className="w-4 h-4" />
                  <span>Marco Legal de Alícuotas (Ley del IVA)</span>
                </div>
                <ul className="space-y-1 text-[#3E5343] dark:text-[#D7D2C2] text-[11px] leading-relaxed">
                  <li>• <strong>Art. 27 y 63:</strong> Alícuota general fijada en 16%.</li>
                  <li>• <strong>Art. 27 y 64:</strong> Alícuota reducida del 8% para carnes y transporte pecuario.</li>
                  <li>• <strong>Art. 27 y 61:</strong> Alícuota adicional del 15% para bienes suntuarios (31% total).</li>
                  <li>• <strong>Art. 17 y 18:</strong> Exenciones legales (0%) para alimentos básicos, medicinas y educación.</li>
                </ul>
              </div>

              <div className="p-4 bg-[#9A6324]/12 dark:bg-[#9A6324]/25 rounded-2xl border border-[#9A6324]/30 space-y-2">
                <div className="font-black text-[#87551B] dark:text-[#E5B875] flex items-center gap-1.5 amano-icon-mono">
                  <IconAlerta className="w-4 h-4" />
                  <span>Aclaratoria Jurídica: Divisas e IGTF (3%)</span>
                </div>
                <p className="text-[#3E5343] dark:text-[#D7D2C2] text-[11px] leading-relaxed">
                  El pago en moneda extranjera <strong>NO forma parte del IVA</strong>. La tasa del 3% corresponde al <strong>IGTF</strong>, regulado por su propia ley (G.O. Ext. N° 6.687).
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* VISTA 2: CLASIFICACIÓN POR RENGLÓN */}
      {seccionActiva === 'clasificacion' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
            <div className="p-4 bg-[#718653]/14 dark:bg-[#718653]/22 border border-[#718653]/30 rounded-2xl space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-black text-[#263B2B] dark:text-[#F5F1E5] uppercase tracking-wider">1. Exención Legal</span>
                <span className="px-2 py-0.5 rounded-lg bg-[#718653]/25 text-[#556B3A] dark:text-[#B7C77A] font-bold text-[10px]">
                  Arts. 18 y 19
                </span>
              </div>
              <p className="text-[#3E5343] dark:text-[#D7D2C2] text-[11px] leading-relaxed">
                Dispensa total que <strong>nace del texto expreso de la Ley</strong>. Es permanente mientras la norma esté vigente.
              </p>
            </div>

            <div className="p-4 bg-[#173F46]/10 dark:bg-[#173F46]/30 border border-[#173F46]/25 rounded-2xl space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-black text-[#173F46] dark:text-[#F5F1E5] uppercase tracking-wider">2. Exoneración</span>
                <span className="px-2 py-0.5 rounded-lg bg-[#173F46]/18 text-[#173F46] dark:text-[#9FD0D6] font-bold text-[10px]">
                  Decreto Presidencial
                </span>
              </div>
              <p className="text-[#3E5343] dark:text-[#D7D2C2] text-[11px] leading-relaxed">
                Dispensa otorgada por el <strong>Ejecutivo Nacional en Consejo de Ministros</strong> con plazo fijado en el COT.
              </p>
            </div>

            <div className="p-4 bg-[#9E3B33]/12 dark:bg-[#9E3B33]/25 border border-[#9E3B33]/25 rounded-2xl space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-black text-[#8A2F28] dark:text-[#EB8B83] uppercase tracking-wider">3. No Sujeción</span>
                <span className="px-2 py-0.5 rounded-lg bg-[#9E3B33]/18 text-[#8A2F28] dark:text-[#EB8B83] font-bold text-[10px]">
                  Artículo 16
                </span>
              </div>
              <p className="text-[#3E5343] dark:text-[#D7D2C2] text-[11px] leading-relaxed">
                Operaciones que <strong>no configuran el hecho generador</strong> del tributo (actos civiles, salarios LOTTT, inmuebles).
              </p>
            </div>
          </div>

          <div className={`${AMANO_CARD_CLASS} p-5 space-y-4`}>
            <form onSubmit={handleBuscar} className="space-y-3">
              <div className="flex flex-col sm:flex-row gap-3">
                <div className="relative flex-1">
                  <input
                    type="text"
                    value={busqueda}
                    onChange={(e) => setBusqueda(e.target.value)}
                    placeholder="Buscar por rubro, producto o servicio (ej. leche, transporte, carne, medicina)..."
                    className={`${AMANO_INPUT_CLASS} pr-10`}
                  />
                  <button
                    type="submit"
                    className="absolute right-2.5 top-2.5 p-1 text-[#5C6E5F] dark:text-[#A3B09A] hover:text-[#173F46] dark:hover:text-[#B7C77A]"
                    title="Buscar"
                    aria-label="Buscar"
                  >
                    <IconBuscar className="w-4 h-4" />
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <button type="button" onClick={expandirTodos} className={AMANO_BTN_SECONDARY}>
                    Expandir Todos
                  </button>
                  <button type="button" onClick={plegarTodos} className={AMANO_BTN_SECONDARY}>
                    Plegar Todos
                  </button>
                </div>
              </div>
            </form>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#E2DDD0] dark:border-[#2F4736] text-xs">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[#5C6E5F] dark:text-[#A3B09A] font-bold mr-1">Filtrar:</span>
                {[
                  { id: 'todos', label: 'Todos los Renglones' },
                  { id: 'GRAVADO', label: 'Gravados (16%, 8%, 31%)' },
                  { id: 'EXENTO', label: 'Exentos por Ley (0%)' },
                  { id: 'EXONERADO', label: 'Exonerados por Decreto' },
                  { id: 'NO_SUJETO', label: 'No Sujetos (Art. 16)' },
                ].map((f) => (
                  <button
                    type="button"
                    key={f.id}
                    onClick={() => setFiltroTratamiento(f.id)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                      filtroTratamiento === f.id
                        ? 'bg-[#173F46] dark:bg-[#B7C77A] text-[#F5F1E5] dark:text-[#111B14]'
                        : 'bg-[#F5F1E5] dark:bg-[#111B14] text-[#3E5343] dark:text-[#D7D2C2] border border-[#E2DDD0] dark:border-[#2F4736]'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              <div className="text-[#556B3A] dark:text-[#B7C77A] font-bold flex items-center gap-1.5">
                <IconCheckCirculo className="w-4 h-4" />
                <span>Base legal vigente 2026</span>
              </div>
            </div>
          </div>

          <div className="space-y-3">
            {renglonesConDatos.map((renglon) => {
              const estaAbierto = !!seccionesAbiertas[renglon.id];

              return (
                <div key={renglon.id} className={`${AMANO_CARD_CLASS} overflow-hidden`}>
                  <button
                    type="button"
                    onClick={() => toggleSeccion(renglon.id)}
                    className="w-full text-left p-5 flex items-start sm:items-center justify-between gap-4 transition hover:bg-[#F5F1E5]/60 dark:hover:bg-[#213326]/50"
                  >
                    <div className="space-y-1.5 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className={`px-3 py-0.5 rounded-lg text-[11px] font-black border ${renglon.alicuotaColor}`}>
                          {renglon.alicuotaTag}
                        </span>
                        <span className="text-xs font-bold text-[#5C6E5F] dark:text-[#A3B09A]">
                          {renglon.fundamentoGeneral}
                        </span>
                        <span className="text-[11px] text-[#5C6E5F] dark:text-[#A3B09A]">· {renglon.gaceta}</span>
                      </div>

                      <h3 className="text-base sm:text-lg font-black text-[#263B2B] dark:text-[#F5F1E5]">
                        {renglon.titulo}
                      </h3>

                      <p className="text-xs text-[#3E5343] dark:text-[#D7D2C2] leading-relaxed max-w-3xl">
                        {renglon.descripcionCorta}
                      </p>
                    </div>

                    <div className="flex items-center gap-3 shrink-0 pt-1 sm:pt-0">
                      <span className="px-2.5 py-1 rounded-lg bg-[#F5F1E5] dark:bg-[#213326] text-[#263B2B] dark:text-[#F5F1E5] text-xs font-black tabular-nums">
                        {renglon.totalItems} {renglon.totalItems === 1 ? 'rubro' : 'rubros'}
                      </span>
                      <div
                        className={`p-1.5 rounded-full transition-transform duration-200 ${
                          estaAbierto
                            ? 'rotate-180 bg-[#173F46] dark:bg-[#B7C77A] text-[#F5F1E5] dark:text-[#111B14] amano-icon-on-accent'
                            : 'bg-[#F5F1E5] dark:bg-[#213326] text-[#3E5343] dark:text-[#D7D2C2]'
                        }`}
                      >
                        <IconChevronAbajo className="w-4 h-4" />
                      </div>
                    </div>
                  </button>

                  {estaAbierto && (
                    <div className="p-5 pt-0 border-t border-[#E2DDD0] dark:border-[#2F4736] space-y-4 bg-[#F5F1E5]/60 dark:bg-[#111B14]/60">
                      <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                        <div className="p-3.5 bg-[#173F46]/10 dark:bg-[#173F46]/30 border border-[#173F46]/25 rounded-xl space-y-1">
                          <div className="font-black text-[#173F46] dark:text-[#F5F1E5] flex items-center gap-1.5">
                            <IconDocumentos className="w-3.5 h-3.5" />
                            <span>Diferenciación y Criterio Jurídico</span>
                          </div>
                          <p className="text-[#3E5343] dark:text-[#D7D2C2] text-[11px] leading-relaxed">
                            {renglon.diferenciacionDoctrina}
                          </p>
                        </div>

                        <div className="p-3.5 bg-[#9A6324]/12 dark:bg-[#9A6324]/25 border border-[#9A6324]/25 rounded-xl space-y-1">
                          <div className="font-black text-[#87551B] dark:text-[#E5B875] flex items-center gap-1.5 amano-icon-mono">
                            <IconDestello className="w-3.5 h-3.5" />
                            <span>Ejemplos Prácticos Cotidianos</span>
                          </div>
                          <p className="text-[#3E5343] dark:text-[#D7D2C2] text-[11px] leading-relaxed">
                            {renglon.ejemploCotidiano}
                          </p>
                        </div>
                      </div>

                      <div className="space-y-3 pt-2">
                        <div className="text-xs font-black text-[#3E5343] dark:text-[#D7D2C2] uppercase tracking-wider flex items-center justify-between">
                          <span>Bienes y Servicios Clasificados:</span>
                          <span className="font-normal">{renglon.items.length} especificaciones</span>
                        </div>

                        <div className="grid grid-cols-1 gap-3">
                          {renglon.items.map((item) => (
                            <div
                              key={item.id}
                              className={`${AMANO_CARD_CLASS} p-4 space-y-2`}
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="text-sm font-black text-[#263B2B] dark:text-[#F5F1E5]">
                                  {item.productoOServicio}
                                </span>
                                <span
                                  className={`px-2.5 py-0.5 rounded-lg text-[10px] font-black ${
                                    item.tratamiento === 'EXENTO'
                                      ? 'bg-[#718653]/18 text-[#556B3A] dark:text-[#B7C77A]'
                                      : item.alicuotaTipo === 'REDUCIDA'
                                      ? 'bg-[#173F46]/15 text-[#173F46] dark:text-[#9FD0D6]'
                                      : item.alicuotaTipo === 'ADICIONAL_SUNTUARIA'
                                      ? 'bg-[#9A6324]/18 text-[#87551B] dark:text-[#E5B875]'
                                      : item.tratamiento === 'NO_SUJETO'
                                      ? 'bg-[#9E3B33]/15 text-[#8A2F28] dark:text-[#EB8B83]'
                                      : 'bg-[#F5F1E5] dark:bg-[#213326] text-[#263B2B] dark:text-[#F5F1E5]'
                                  }`}
                                >
                                  {item.porcentajeEfectivoStr}
                                </span>
                              </div>

                              <div className={`${AMANO_SUBCARD_CLASS} text-[11px] text-[#3E5343] dark:text-[#D7D2C2] leading-relaxed p-2.5`}>
                                <strong>Condición de Aplicación:</strong> {item.condicionesAplicacion}
                              </div>

                              <div className="flex flex-wrap items-center justify-between text-[10px] text-[#5C6E5F] dark:text-[#A3B09A] pt-1 border-t border-[#E2DDD0] dark:border-[#2F4736]">
                                <span>
                                  <strong>Base:</strong> {item.articuloLey} {item.literalONumeral ? `(${item.literalONumeral})` : ''} · {item.fundamentoLegal}
                                </span>
                                <span>{item.gacetaOficial}</span>
                              </div>
                            </div>
                          ))}

                          {renglon.items.length === 0 && (
                            <div className={`${AMANO_SUBCARD_CLASS} p-4 text-center text-[#5C6E5F] dark:text-[#A3B09A] text-xs`}>
                              No hay elementos que coincidan con los filtros aplicados.
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div className={`${AMANO_SUBCARD_CLASS} p-4 text-xs space-y-1.5 text-[#3E5343] dark:text-[#D7D2C2]`}>
        <div className="font-black text-[#263B2B] dark:text-[#F5F1E5] flex items-center gap-1.5">
          <IconEscudo className="w-4 h-4" />
          <span>Advertencia Legal y Alcance Técnico Tributario</span>
        </div>
        <p className="leading-relaxed text-[11px]">
          Esta herramienta tiene carácter <strong>estrictamente informativo, pedagógico y de divulgación técnica</strong>. No constituye una consulta tributaria formal con efectos vinculantes ante el <strong>SENIAT</strong>.
        </p>
      </div>
    </div>
  );
};
