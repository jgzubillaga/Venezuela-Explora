import React, { useState, useEffect, useMemo } from 'react';
import {
  Percent,
  Search,
  Filter,
  ShieldCheck,
  AlertCircle,
  CheckCircle2,
  BookOpen,
  ChevronDown,
  ChevronUp,
  Scale,
  Sparkles,
  HelpCircle,
  FileText,
  BadgeAlert,
  Info,
} from 'lucide-react';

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
  badgeBg: string;
  badgeText: string;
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
    alicuotaColor: 'border-slate-300 bg-slate-100 text-slate-800',
    badgeBg: 'bg-slate-800',
    badgeText: 'text-white',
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
    alicuotaColor: 'border-blue-300 bg-blue-100 text-blue-900',
    badgeBg: 'bg-blue-600',
    badgeText: 'text-white',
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
    alicuotaColor: 'border-amber-300 bg-amber-100 text-amber-900',
    badgeBg: 'bg-amber-600',
    badgeText: 'text-white',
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
    alicuotaColor: 'border-emerald-300 bg-emerald-100 text-emerald-900',
    badgeBg: 'bg-emerald-600',
    badgeText: 'text-white',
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
    alicuotaColor: 'border-teal-300 bg-teal-100 text-teal-900',
    badgeBg: 'bg-teal-600',
    badgeText: 'text-white',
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
    alicuotaColor: 'border-sky-300 bg-sky-100 text-sky-900',
    badgeBg: 'bg-sky-600',
    badgeText: 'text-white',
    descripcionCorta: 'Beneficios y dispensas temporales acordados por el Ejecutivo Nacional mediante Decretos en Consejo de Ministros.',
    fundamentoGeneral: 'Artículos 73 y siguientes del Código Orgánico Tributario (COT)',
    gaceta: 'Gacetas Oficiales periódicas con plazo de caducidad',
    diferenciacionDoctrina: 'EXONERACIÓN EJECUTIVA: A diferencia de la exención (que es permanente mientras rija la ley), la exoneración es una gracia temporal otorgada por decreto presidencial, sujeta a plazo máximo (usualmente 1 año prorrogable) y cumplimiento de formalidades previas.',
    ejemploCotidiano: 'Decretos anuales de exoneración de IVA para importación de bienes de capital industrial, maquinaria agrícola o contingencias de insumos médicos de emergencia.',
    criterioFiltro: (r) => r.tratamiento === 'EXONERADO',
  },
  {
    id: 'renglon-no-sujetos',
    titulo: '7. Operaciones No Sujetas (Art. 16) — Supuestos Fuera del Hecho Imponible',
    alicuotaTag: 'No Sujeto',
    alicuotaColor: 'border-purple-300 bg-purple-100 text-purple-900',
    badgeBg: 'bg-purple-700',
    badgeText: 'text-white',
    descripcionCorta: 'Actos y negocios jurídicos que por su naturaleza civil o laboral no configuran el hecho imponible del IVA.',
    fundamentoGeneral: 'Artículo 16 de la Ley del IVA (Numerales 1 al 5)',
    gaceta: 'G.O. Extraordinaria N° 6.507',
    diferenciacionDoctrina: 'NO SUJECIÓN: No hay nacimiento de la obligación tributaria por no encajar en la definición de venta mercantil u operación comercial ordinaria. No hay IVA.',
    ejemploCotidiano: 'Venta de una casa o apartamento particular (tributa por registro inmobiliario, no por IVA); sueldos cobrados por trabajadores bajo contrato laboral (LOTTT); herencias y legados familiares; cobro de indemnización a una compañía aseguradora.',
    criterioFiltro: (r) => r.tratamiento === 'NO_SUJETO',
  },
];

export const ClasificacionIvaView: React.FC = () => {
  const [seccionActiva, setSeccionActiva] = useState<'calculadora' | 'clasificacion'>('calculadora');

  // Estado de la Calculadora de IVA
  const [modoCalculo, setModoCalculo] = useState<'base_a_total' | 'total_a_base'>('base_a_total');
  const [alicuotaSeleccionada, setAlicuotaSeleccionada] = useState<number>(16);
  const [montoInput, setMontoInput] = useState<string>('1000');

  // Estado del Buscador y Acordeones de la Clasificación
  const [busqueda, setBusqueda] = useState('');
  const [filtroTratamiento, setFiltroTratamiento] = useState<string>('todos');
  const [reglas, setReglas] = useState<ReglaIva[]>([]);
  const [cargando, setCargando] = useState(false);
  const [seccionesAbiertas, setSeccionesAbiertas] = useState<Record<string, boolean>>({});

  const ALICUOTAS_DISPONIBLES = [
    {
      porcentaje: 16,
      nombre: 'General (16%)',
      articulos: 'Arts. 27 y 63 Ley del IVA',
      gaceta: 'G.O. Ext. 6.507',
      descripcion: 'Bienes muebles y servicios comerciales estándar no dispensados por la ley.',
      color: 'bg-slate-800 text-white border-slate-700',
      badgeColor: 'bg-slate-100 text-slate-800 border-slate-300',
    },
    {
      porcentaje: 8,
      nombre: 'Reducida (8%)',
      articulos: 'Arts. 27 y 64 Ley del IVA',
      gaceta: 'G.O. Ext. 6.507',
      descripcion: 'Carnes de ganado bovino, porcino, caprino, ovino y servicios de transporte pecuario.',
      color: 'bg-blue-600 text-white border-blue-500',
      badgeColor: 'bg-blue-100 text-blue-900 border-blue-300',
    },
    {
      porcentaje: 31,
      nombre: 'Suntuaria (31%)',
      articulos: 'Arts. 27 y 61 Ley del IVA',
      gaceta: 'G.O. Ext. 6.507',
      descripcion: '16% Alícuota General + 15% Sobretasa Adicional de Lujo (vehículos >$40k, joyas, yates, aviones).',
      color: 'bg-amber-600 text-white border-amber-500',
      badgeColor: 'bg-amber-100 text-amber-900 border-amber-300',
    },
    {
      porcentaje: 0,
      nombre: 'Exento (0%)',
      articulos: 'Arts. 17 y 18 Ley del IVA',
      gaceta: 'G.O. Ext. 6.507',
      descripcion: 'Alimentos básicos (harina de maíz, leche, arroz, pan), medicamentos, libros y salud.',
      color: 'bg-emerald-600 text-white border-emerald-500',
      badgeColor: 'bg-emerald-100 text-emerald-900 border-emerald-300',
    },
  ];

  // Cálculo matemático sin errores de punto flotante
  const calculoIva = useMemo(() => {
    // Normalizar entrada (admitir punto o coma decimal)
    const rawNum = montoInput.trim().replace(/\./g, '').replace(',', '.');
    const valor = parseFloat(rawNum);

    if (isNaN(valor) || valor < 0) {
      return {
        base: 0,
        montoIva: 0,
        total: 0,
        alicuota: alicuotaSeleccionada,
        esValido: false,
      };
    }

    if (modoCalculo === 'base_a_total') {
      const base = Math.round(valor * 100) / 100;
      const montoIva = Math.round(base * (alicuotaSeleccionada / 100) * 100) / 100;
      const total = Math.round((base + montoIva) * 100) / 100;
      return {
        base,
        montoIva,
        total,
        alicuota: alicuotaSeleccionada,
        esValido: true,
      };
    } else {
      // De total a base
      const total = Math.round(valor * 100) / 100;
      const factor = 1 + alicuotaSeleccionada / 100;
      const base = alicuotaSeleccionada > 0 ? Math.round((total / factor) * 100) / 100 : total;
      const montoIva = Math.round((total - base) * 100) / 100;
      return {
        base,
        montoIva,
        total,
        alicuota: alicuotaSeleccionada,
        esValido: true,
      };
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

  const handleLimpiarCalculadora = () => {
    setMontoInput('');
  };

  const consultarReglas = async (q = '') => {
    setCargando(true);
    try {
      const params = new URLSearchParams();
      if (q.trim()) params.append('q', q.trim());
      const res = await fetch(`/api/servicios/iva?${params.toString()}`);
      const data = await res.json();
      setReglas(data.resultados || []);
    } catch (err) {
      console.error('Error al consultar reglas de IVA:', err);
    } finally {
      setCargando(false);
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
    setSeccionesAbiertas((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  const expandirTodos = () => {
    const todas: Record<string, boolean> = {};
    RENGLONES_OFICIALES.forEach((r) => {
      todas[r.id] = true;
    });
    setSeccionesAbiertas(todas);
  };

  const plegarTodos = () => {
    setSeccionesAbiertas({});
  };

  const renglonesConDatos = useMemo(() => {
    return RENGLONES_OFICIALES.map((renglon) => {
      let items = reglas.filter(renglon.criterioFiltro);

      if (filtroTratamiento !== 'todos') {
        if (filtroTratamiento === 'GRAVADO') {
          items = items.filter((i) => i.tratamiento === 'GRAVADO');
        } else if (filtroTratamiento === 'EXENTO') {
          items = items.filter((i) => i.tratamiento === 'EXENTO');
        } else if (filtroTratamiento === 'EXONERADO') {
          items = items.filter((i) => i.tratamiento === 'EXONERADO');
        } else if (filtroTratamiento === 'NO_SUJETO') {
          items = items.filter((i) => i.tratamiento === 'NO_SUJETO');
        }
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
      {/* Cabecera del Módulo */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold text-[#00277A] uppercase tracking-wider mb-1">
              <span className="w-2.5 h-2.5 rounded-full bg-[#C80010]"></span>
              <span>Legislación Tributaria Nacional de Venezuela</span>
              <span className="text-slate-300">·</span>
              <span className="text-slate-500 font-medium">Ley del Impuesto al Valor Agregado</span>
            </div>
            <h2 className="font-marmelad text-2xl sm:text-3xl font-bold text-[#00277A]">
              Calculadora y Clasificación de IVA
            </h2>
            <p className="text-xs text-slate-600 mt-1 max-w-3xl leading-relaxed">
              Herramienta tributaria consolidada: realice <strong>cálculos directos y desgloses bidireccionales</strong> con las alícuotas oficiales vigentes (16%, 8%, 31%, 0%), y consulte la clasificación por renglones con fundamentación jurídica en la G.O. Extraordinaria N° 6.507.
            </p>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-center">
            <span className="px-3 py-1.5 rounded-xl bg-rose-50 border border-rose-200 text-xs font-bold text-rose-800">
              G.O. Ext. 6.507
            </span>
          </div>
        </div>
      </div>

      {/* Pestañas de Navegación del Módulo (Mobile First con min-h 44px) */}
      <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 border-b border-slate-200 pb-2">
        <button
          onClick={() => setSeccionActiva('calculadora')}
          className={`min-h-[44px] flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-xs font-semibold transition ${
            seccionActiva === 'calculadora'
              ? 'bg-[#00277A] text-white shadow-xs'
              : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
          }`}
        >
          <Percent className="w-4 h-4 text-[#F8D800]" />
          <span>Calculadora Bidireccional de IVA</span>
        </button>

        <button
          onClick={() => setSeccionActiva('clasificacion')}
          className={`min-h-[44px] flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-xs font-semibold transition ${
            seccionActiva === 'clasificacion'
              ? 'bg-[#00277A] text-white shadow-xs'
              : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
          }`}
        >
          <BookOpen className="w-4 h-4" />
          <span>Guía y Clasificación por Renglón (7 Renglones)</span>
        </button>
      </div>

      {/* VISTA 1: CALCULADORA BIDIRECCIONAL */}
      {seccionActiva === 'calculadora' && (
        <div className="max-w-4xl mx-auto space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
              <div>
                <h3 className="font-bold text-lg text-slate-900 flex items-center gap-2">
                  <Percent className="w-5 h-5 text-[#00277A]" />
                  <span>Calculadora Oficial de IVA en Bolívares</span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Cálculo exacto a dos decimales conforme a la técnica contable y fiscal venezolana.
                </p>
              </div>

              {/* Selector de Modo Bidireccional */}
              <div className="inline-flex p-1 bg-slate-100 rounded-xl border border-slate-200">
                <button
                  type="button"
                  onClick={() => setModoCalculo('base_a_total')}
                  className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-bold transition ${
                    modoCalculo === 'base_a_total'
                      ? 'bg-[#00277A] text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Monto Base → Total
                </button>
                <button
                  type="button"
                  onClick={() => setModoCalculo('total_a_base')}
                  className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-bold transition ${
                    modoCalculo === 'total_a_base'
                      ? 'bg-[#00277A] text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Total con IVA → Desglose
                </button>
              </div>
            </div>

            {/* Selector de Alícuota Oficial */}
            <div className="space-y-2">
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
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
                          ? 'border-[#00277A] bg-blue-50/70 ring-2 ring-[#00277A]'
                          : 'border-slate-200 bg-white hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-sm text-slate-900">{ali.nombre}</span>
                        <span
                          className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                            seleccionada ? 'bg-[#00277A] text-white' : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {ali.porcentaje}%
                        </span>
                      </div>
                      <span className="text-[10px] text-slate-500 font-mono">{ali.articulos}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Campo de Entrada de Monto */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                  {modoCalculo === 'base_a_total'
                    ? 'Ingrese el Monto Base Imponible (Sin IVA):'
                    : 'Ingrese el Monto Total de la Factura (Con IVA Incluido):'}
                </label>
                {montoInput && (
                  <button
                    type="button"
                    onClick={handleLimpiarCalculadora}
                    className="text-xs text-slate-500 hover:text-slate-800 flex items-center gap-1"
                  >
                    <span>Limpiar</span>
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
                  className="w-full min-h-[50px] px-4 py-3 rounded-xl border border-slate-300 text-lg font-mono font-bold text-slate-900 focus:ring-2 focus:ring-[#00277A] focus:border-[#00277A] transition"
                />
                <span className="absolute right-4 top-3.5 text-sm font-bold text-slate-400">
                  Bolívares (Bs.)
                </span>
              </div>
            </div>

            {/* Tarjeta de Resultados Contables */}
            <div className="p-5 rounded-2xl bg-gradient-to-br from-slate-900 to-[#00277A] text-white shadow-md space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-white/15">
                <span className="text-xs font-bold uppercase tracking-wider text-blue-200">
                  Resumen de Liquidación Tributaria
                </span>
                <span className="text-xs px-2.5 py-0.5 rounded-full bg-white/20 text-white font-mono">
                  {modoCalculo === 'base_a_total' ? 'Cálculo de Base a Total' : 'Desglose Inclusivo'}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
                <div className="p-3 bg-white/10 rounded-xl space-y-1">
                  <span className="text-[11px] text-blue-200">Base Imponible:</span>
                  <div className="font-mono font-bold text-lg text-white">
                    {formatearMontoBs(calculoIva.base)}
                  </div>
                </div>

                <div className="p-3 bg-white/10 rounded-xl space-y-1">
                  <span className="text-[11px] text-blue-200">Alícuota Aplicada:</span>
                  <div className="font-mono font-bold text-lg text-[#F8D800]">
                    {calculoIva.alicuota}%
                  </div>
                </div>

                <div className="p-3 bg-white/10 rounded-xl space-y-1">
                  <span className="text-[11px] text-blue-200">Monto del IVA:</span>
                  <div className="font-mono font-bold text-lg text-white">
                    {formatearMontoBs(calculoIva.montoIva)}
                  </div>
                </div>

                <div className="p-3 bg-white/15 rounded-xl border border-white/20 space-y-1">
                  <span className="text-[11px] text-[#F8D800] font-bold">Total a Pagar:</span>
                  <div className="font-mono font-bold text-xl text-white">
                    {formatearMontoBs(calculoIva.total)}
                  </div>
                </div>
              </div>

              <div className="pt-2 border-t border-white/10 flex flex-wrap items-center justify-between text-[11px] text-blue-200">
                <span>
                  Fundamento de la tasa: <strong>{ALICUOTAS_DISPONIBLES.find((a) => a.porcentaje === alicuotaSeleccionada)?.articulos}</strong>
                </span>
                <span className="font-mono">G.O. Extraordinaria N° 6.507</span>
              </div>
            </div>

            {/* Citas Legales Oficiales */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
              <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-2">
                <div className="font-bold text-slate-900 flex items-center gap-1.5">
                  <BookOpen className="w-4 h-4 text-[#00277A]" />
                  <span>Marco Legal de Alícuotas (Ley del IVA)</span>
                </div>
                <ul className="space-y-1 text-slate-600 text-[11px] leading-relaxed">
                  <li>• <strong>Art. 27 y 63:</strong> Alícuota general fijada en 16% aplicable a bienes y servicios comerciales ordinarios.</li>
                  <li>• <strong>Art. 27 y 64:</strong> Alícuota reducida del 8% para carnes de ganado vacuno, porcino, caprino y transporte pecuario.</li>
                  <li>• <strong>Art. 27 y 61:</strong> Alícuota adicional del 15% para bienes suntuarios (que suma 31% efectiva sobre vehículos de lujo, joyas, aeronaves).</li>
                  <li>• <strong>Art. 17 y 18:</strong> Exenciones legales originarias (0%) para alimentos básicos, medicinas y educación.</li>
                </ul>
              </div>

              {/* Aclaratoria Mandatoria sobre IGTF vs Art. 62 IVA */}
              <div className="p-4 bg-amber-50/80 rounded-2xl border border-amber-200 space-y-2">
                <div className="font-bold text-amber-950 flex items-center gap-1.5">
                  <AlertCircle className="w-4 h-4 text-amber-700" />
                  <span>Aclaratoria Jurídica: Divisas e IGTF (3%)</span>
                </div>
                <p className="text-amber-900 text-[11px] leading-relaxed">
                  El pago en moneda extranjera o criptoactivos diferentes al Petro <strong>NO forma parte del IVA</strong>. La tasa del 3% que se percibe en compras en divisas corresponde al <strong>Impuesto a las Grandes Transacciones Financieras (IGTF)</strong>, regulado de manera autónoma por su propia ley (Gaceta Oficial Extraordinaria N° 6.687 de fecha 25/02/2022).
                </p>
                <p className="text-amber-800 text-[10px] leading-relaxed">
                  La alícuota adicional contemplada en el artículo 62 de la Ley del IVA (rango del 5% al 25%) <strong>nunca fue reglamentada ni activada mediante decreto del Ejecutivo Nacional</strong>.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* VISTA 2: CLASIFICACIÓN POR RENGLÓN */}
      {seccionActiva === 'clasificacion' && (
        <div className="space-y-6">
          {/* Cuadro Pedagógico: Diferenciación Jurídica Fundamental */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
            <div className="p-4 bg-emerald-50/90 border border-emerald-200 rounded-2xl space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-emerald-950 uppercase tracking-wider">1. Exención Legal</span>
                <span className="px-2 py-0.5 rounded-full bg-emerald-200 text-emerald-900 font-bold text-[10px]">
                  Arts. 18 y 19
                </span>
              </div>
              <p className="text-emerald-900 text-[11px] leading-relaxed">
                Dispensa total que <strong>nace del texto expreso de la Ley</strong> dictada por el Poder Legislativo. Es permanente mientras la norma esté vigente y no requiere decretos ni renovaciones periódicas.
              </p>
            </div>

            <div className="p-4 bg-sky-50/90 border border-sky-200 rounded-2xl space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-sky-950 uppercase tracking-wider">2. Exoneración Ejecutiva</span>
                <span className="px-2 py-0.5 rounded-full bg-sky-200 text-sky-900 font-bold text-[10px]">
                  Decreto Presidencial
                </span>
              </div>
              <p className="text-sky-900 text-[11px] leading-relaxed">
                Dispensa otorgada por el <strong>Presidente de la República en Consejo de Ministros</strong>. Tiene carácter extraordinario y plazo fijado en el COT (usualmente anual renovable).
              </p>
            </div>

            <div className="p-4 bg-purple-50/90 border border-purple-200 rounded-2xl space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-purple-950 uppercase tracking-wider">3. No Sujeción</span>
                <span className="px-2 py-0.5 rounded-full bg-purple-200 text-purple-900 font-bold text-[10px]">
                  Artículo 16
                </span>
              </div>
              <p className="text-purple-900 text-[11px] leading-relaxed">
                Operaciones que <strong>no configuran el hecho generador</strong> del tributo (actos civiles de personas no comerciantes, salarios laborales LOTTT, inmuebles, herencias). El IVA simplemente no nace.
              </p>
            </div>
          </div>

          {/* Buscador y Controles de Acordeón */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
            <form onSubmit={handleBuscar} className="space-y-3">
              <div className="flex flex-col sm:flex-row gap-3">
                <div className="relative flex-1">
                  <input
                    type="text"
                    value={busqueda}
                    onChange={(e) => setBusqueda(e.target.value)}
                    placeholder="Buscar por rubro, producto o servicio (ej. leche, transporte, carne, educación, medicina, joyas, vehículo)..."
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-[#00277A] bg-white pr-10"
                  />
                  <button
                    type="submit"
                    className="absolute right-2 top-2 p-1 text-slate-400 hover:text-[#00277A] transition"
                    title="Buscar"
                  >
                    <Search className="w-4 h-4" />
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={expandirTodos}
                    className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition whitespace-nowrap"
                  >
                    Expandir Todos
                  </button>
                  <button
                    type="button"
                    onClick={plegarTodos}
                    className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition whitespace-nowrap"
                  >
                    Plegar Todos
                  </button>
                </div>
              </div>
            </form>

            {/* Filtros por Categoría Tributaria */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 text-xs">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-slate-500 font-semibold mr-1">Filtrar:</span>
                {[
                  { id: 'todos', label: 'Todos los Renglones' },
                  { id: 'GRAVADO', label: 'Gravados (16%, 8%, 31%)' },
                  { id: 'EXENTO', label: 'Exentos por Ley (0%)' },
                  { id: 'EXONERADO', label: 'Exonerados por Decreto' },
                  { id: 'NO_SUJETO', label: 'No Sujetos (Art. 16)' },
                ].map((f) => (
                  <button
                    key={f.id}
                    onClick={() => setFiltroTratamiento(f.id)}
                    className={`px-3 py-1 rounded-lg text-xs font-medium transition ${
                      filtroTratamiento === f.id
                        ? 'bg-[#00277A] text-white'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              <div className="text-slate-500 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>Base legal vigente 2026</span>
              </div>
            </div>
          </div>

          {/* Lista Desplegable Interactiva por Renglón (Acordeón Plegable) */}
          <div className="space-y-3">
            {renglonesConDatos.map((renglon) => {
              const estaAbierto = !!seccionesAbiertas[renglon.id];

              return (
                <div
                  key={renglon.id}
                  className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs transition hover:border-slate-300"
                >
                  {/* Encabezado del Acordeón (Clic para Plegar / Desplegar) */}
                  <button
                    onClick={() => toggleSeccion(renglon.id)}
                    className="w-full text-left p-5 flex items-start sm:items-center justify-between gap-4 transition bg-white hover:bg-slate-50/70"
                  >
                    <div className="space-y-1.5 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`px-3 py-0.5 rounded-full text-[11px] font-bold border ${renglon.alicuotaColor}`}
                        >
                          {renglon.alicuotaTag}
                        </span>
                        <span className="text-xs font-mono font-bold text-slate-500">
                          {renglon.fundamentoGeneral}
                        </span>
                        <span className="text-[11px] text-slate-400">· {renglon.gaceta}</span>
                      </div>

                      <h3 className="text-base sm:text-lg font-bold text-[#00277A]">
                        {renglon.titulo}
                      </h3>

                      <p className="text-xs text-slate-600 leading-relaxed max-w-3xl">
                        {renglon.descripcionCorta}
                      </p>
                    </div>

                    <div className="flex items-center gap-3 shrink-0 pt-1 sm:pt-0">
                      <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 text-xs font-bold">
                        {renglon.totalItems} {renglon.totalItems === 1 ? 'rubro' : 'rubros'}
                      </span>
                      <div
                        className={`p-1.5 rounded-full bg-slate-100 text-slate-600 transition-transform duration-200 ${
                          estaAbierto ? 'rotate-180 bg-[#00277A] text-white' : ''
                        }`}
                      >
                        <ChevronDown className="w-4 h-4" />
                      </div>
                    </div>
                  </button>

                  {/* Contenido Desplegable Detallado */}
                  {estaAbierto && (
                    <div className="p-5 pt-0 border-t border-slate-100 space-y-4 bg-[#FAFCFF] animate-in fade-in duration-200">
                      {/* Ficha Doctrinaria y Casos Prácticos */}
                      <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                        <div className="p-3.5 bg-blue-50/70 border border-blue-200/80 rounded-xl space-y-1">
                          <div className="font-bold text-blue-950 flex items-center gap-1.5">
                            <Scale className="w-3.5 h-3.5 text-blue-700" />
                            <span>Diferenciación y Criterio Jurídico</span>
                          </div>
                          <p className="text-blue-900 text-[11px] leading-relaxed">
                            {renglon.diferenciacionDoctrina}
                          </p>
                        </div>

                        <div className="p-3.5 bg-amber-50/70 border border-amber-200/80 rounded-xl space-y-1">
                          <div className="font-bold text-amber-950 flex items-center gap-1.5">
                            <Sparkles className="w-3.5 h-3.5 text-amber-700" />
                            <span>Ejemplos Prácticos Cotidianos</span>
                          </div>
                          <p className="text-amber-900 text-[11px] leading-relaxed">
                            {renglon.ejemploCotidiano}
                          </p>
                        </div>
                      </div>

                      {/* Listado de Rubros Especificados */}
                      <div className="space-y-3 pt-2">
                        <div className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center justify-between">
                          <span>Bienes y Servicios Clasificados en este Renglón:</span>
                          <span className="text-slate-500 font-normal">{renglon.items.length} especificaciones</span>
                        </div>

                        <div className="grid grid-cols-1 gap-3">
                          {renglon.items.map((item) => (
                            <div
                              key={item.id}
                              className="p-4 bg-white rounded-xl border border-slate-200 space-y-2 hover:border-[#00277A] transition"
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="text-sm font-bold text-[#00277A]">
                                  {item.productoOServicio}
                                </span>
                                <span
                                  className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                                    item.tratamiento === 'EXENTO'
                                      ? 'bg-emerald-100 text-emerald-900'
                                      : item.alicuotaTipo === 'REDUCIDA'
                                      ? 'bg-blue-100 text-blue-900'
                                      : item.alicuotaTipo === 'ADICIONAL_SUNTUARIA'
                                      ? 'bg-amber-100 text-amber-900'
                                      : item.tratamiento === 'NO_SUJETO'
                                      ? 'bg-purple-100 text-purple-900'
                                      : item.tratamiento === 'EXONERADO'
                                      ? 'bg-sky-100 text-sky-900'
                                      : 'bg-slate-100 text-slate-800'
                                  }`}
                                >
                                  {item.porcentajeEfectivoStr}
                                </span>
                              </div>

                              <div className="text-[11px] text-slate-600 leading-relaxed bg-slate-50 p-2.5 rounded-lg border border-slate-100">
                                <strong>Condición de Aplicación:</strong> {item.condicionesAplicacion}
                              </div>

                              <div className="flex flex-wrap items-center justify-between text-[10px] text-slate-500 pt-1 border-t border-slate-100">
                                <span>
                                  <strong>Base:</strong> {item.articuloLey} {item.literalONumeral ? `(${item.literalONumeral})` : ''} · {item.fundamentoLegal}
                                </span>
                                <span className="text-slate-400 font-mono">{item.gacetaOficial}</span>
                              </div>
                            </div>
                          ))}

                          {renglon.items.length === 0 && (
                            <div className="p-4 text-center bg-white rounded-xl border border-dashed border-slate-200 text-slate-500 text-xs">
                              No hay elementos que coincidan con los filtros de búsqueda aplicados.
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

      {/* Advertencia Legal Obligatoria */}
      <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 text-xs space-y-1.5 text-slate-700">
        <div className="font-bold text-[#00277A] flex items-center gap-1.5">
          <ShieldCheck className="w-4 h-4 text-emerald-600" />
          <span>Advertencia Legal y Alcance Técnico Tributario</span>
        </div>
        <p className="leading-relaxed text-[11px]">
          Esta herramienta tiene carácter <strong>estrictamente informativo, pedagógico y de divulgación técnica</strong>. No constituye una consulta tributaria formal con efectos vinculantes ante el <strong>SENIAT</strong> en los términos de los artículos 247 y siguientes del Código Orgánico Tributario (COT). La procedencia final de exenciones, alícuotas reducidas o sobretasas suntuarias queda sujeta a la calificación de la factura comercial, la codificación arancelaria aplicable y la documentación contable respectiva.
        </p>
      </div>
    </div>
  );
};
