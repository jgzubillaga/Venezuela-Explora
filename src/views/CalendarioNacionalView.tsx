import React, { useMemo, useState } from 'react';
import {
  Calendar,
  Landmark,
  FileSpreadsheet,
  MapPin,
  Download,
  Star,
  CheckCircle2,
  XCircle,
} from 'lucide-react';
import { PageHeader } from '../components/ui/DesignSystem';
import {
  EVENTOS_CALENDARIO_2026,
  REGLAS_MENSUALES_SENIAT,
  CategoriaCalendario,
  EventoCalendarioVE,
} from '../data/calendarioNacionalData';
import { useFavoritos } from '../hooks/useFavoritos';

const MESES = [
  'Todos los meses',
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
];

function formatearFechaLarga(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString('es-VE', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function descargarIcs(evento: EventoCalendarioVE) {
  const fechaCompacta = evento.fecha.replace(/-/g, '');
  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//A mano//Calendario Nacional//ES',
    'BEGIN:VEVENT',
    `UID:${evento.id}@a-mano`,
    `DTSTART;VALUE=DATE:${fechaCompacta}`,
    `SUMMARY:${evento.titulo}`,
    `DESCRIPTION:${evento.detalle} (${evento.fuente})`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');

  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `a-mano-${evento.id}.ics`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export const CalendarioNacionalView: React.FC = () => {
  const [categoria, setCategoria] = useState<'todas' | CategoriaCalendario>('todas');
  const [mesSeleccionado, setMesSeleccionado] = useState<number>(0); // 0 = todos
  const { estaGuardado, toggle } = useFavoritos();

  const hoyIso = useMemo(() => {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }, []);

  const proximoBancario = useMemo(
    () =>
      EVENTOS_CALENDARIO_2026.find(
        (e) => (e.categoria === 'sudeban' || e.categoria === 'nacional') && e.fecha >= hoyIso
      ) || EVENTOS_CALENDARIO_2026[EVENTOS_CALENDARIO_2026.length - 1],
    [hoyIso]
  );

  const proximoSeniat = useMemo(
    () =>
      EVENTOS_CALENDARIO_2026.find((e) => e.categoria === 'seniat' && e.fecha >= hoyIso) ||
      EVENTOS_CALENDARIO_2026.find((e) => e.categoria === 'seniat')!,
    [hoyIso]
  );

  const eventosFiltrados = useMemo(() => {
    return EVENTOS_CALENDARIO_2026.filter((ev) => {
      if (categoria !== 'todas' && ev.categoria !== categoria) return false;
      if (mesSeleccionado > 0) {
        const mesEv = Number(ev.fecha.split('-')[1]);
        if (mesEv !== mesSeleccionado) return false;
      }
      return true;
    });
  }, [categoria, mesSeleccionado]);

  const etiquetaCategoria = (c: CategoriaCalendario) => {
    switch (c) {
      case 'sudeban':
        return 'Feriado Bancario SUDEBAN';
      case 'nacional':
        return 'Feriado Nacional';
      case 'regional':
        return 'Feriado Regional';
      case 'seniat':
        return 'Vencimiento SENIAT';
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        titulo="Calendario Bancario (SUDEBAN) y Tributario (SENIAT)"
        descripcion="Feriados bancarios nacionales, lunes bancarios, festividades regionales por estado y fechas clave de obligaciones fiscales en Venezuela."
        herramientaId="fin-calendario"
      />

      {/* Próximos eventos clave */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span className="font-semibold text-[#00277A] flex items-center gap-1.5">
              <Landmark className="w-4 h-4" />
              <span>Próximo feriado bancario / nacional</span>
            </span>
            <span className="font-mono tabular-nums">{formatearFechaLarga(proximoBancario.fecha)}</span>
          </div>
          <h2 className="text-base sm:text-lg font-bold text-slate-900">{proximoBancario.titulo}</h2>
          <p className="text-xs text-slate-600 leading-relaxed">{proximoBancario.detalle}</p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span className="font-semibold text-[#00277A] flex items-center gap-1.5">
              <FileSpreadsheet className="w-4 h-4" />
              <span>Referencia tributaria SENIAT</span>
            </span>
            <span className="font-mono tabular-nums">{formatearFechaLarga(proximoSeniat.fecha)}</span>
          </div>
          <h2 className="text-base sm:text-lg font-bold text-slate-900">{proximoSeniat.titulo}</h2>
          <p className="text-xs text-slate-600 leading-relaxed">{proximoSeniat.detalle}</p>
        </div>
      </section>

      {/* Filtros por categoría y mes */}
      <section className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'todas', label: 'Todos' },
                { id: 'sudeban', label: 'Bancarios SUDEBAN' },
                { id: 'nacional', label: 'Nacionales' },
                { id: 'regional', label: 'Regionales' },
                { id: 'seniat', label: 'Tributarios SENIAT' },
              ] as Array<{ id: 'todas' | CategoriaCalendario; label: string }>
            ).map((btn) => (
              <button
                key={btn.id}
                type="button"
                onClick={() => setCategoria(btn.id)}
                className={`min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-semibold transition whitespace-nowrap ${
                  categoria === btn.id
                    ? 'bg-[#00277A] text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {btn.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <label htmlFor="sel-mes-cal" className="text-xs font-semibold text-slate-600 shrink-0">
              Mes:
            </label>
            <select
              id="sel-mes-cal"
              value={mesSeleccionado}
              onChange={(e) => setMesSeleccionado(Number(e.target.value))}
              className="min-h-[40px] px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs sm:text-sm text-slate-800"
            >
              {MESES.map((nombre, idx) => (
                <option key={nombre} value={idx}>
                  {nombre}
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      {/* Listado de fechas + Reglas mensuales SENIAT */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-8 bg-white rounded-2xl border border-slate-200 overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span className="font-semibold text-slate-800">
              Fechas 2026 ({eventosFiltrados.length})
            </span>
            <span>Descarga cualquier fecha en formato .ics para tu calendario</span>
          </div>

          {eventosFiltrados.length === 0 ? (
            <div className="p-6 text-center text-xs text-slate-500">
              No hay eventos registrados con los filtros seleccionados.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {eventosFiltrados.map((ev) => {
                const favId = `calendario-${ev.id}`;
                const guardado = estaGuardado(favId);
                return (
                  <div
                    key={ev.id}
                    className="p-4 hover:bg-slate-50/70 transition flex flex-col sm:flex-row sm:items-start justify-between gap-3"
                  >
                    <div className="space-y-1 min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500">
                        <span className="font-mono tabular-nums font-bold text-[#00277A]">
                          {formatearFechaLarga(ev.fecha)}
                        </span>
                        <span>·</span>
                        <span className="font-semibold text-slate-700">
                          {etiquetaCategoria(ev.categoria)}
                        </span>
                        {ev.entidad && (
                          <>
                            <span>·</span>
                            <span className="inline-flex items-center gap-1 text-[#0050B8] font-medium">
                              <MapPin className="w-3 h-3" />
                              {ev.entidad}
                            </span>
                          </>
                        )}
                      </div>

                      <h3 className="text-sm font-bold text-slate-900">{ev.titulo}</h3>
                      <p className="text-xs text-slate-600 leading-relaxed">{ev.detalle}</p>

                      <div className="flex flex-wrap items-center gap-3 pt-1 text-[11px]">
                        <span className="inline-flex items-center gap-1 text-slate-700">
                          {ev.bancosAbiertos ? (
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                          ) : (
                            <XCircle className="w-3.5 h-3.5 text-amber-600" />
                          )}
                          <span>
                            Taquillas bancarias: {ev.bancosAbiertos ? 'Abiertas' : 'Cerradas'}
                          </span>
                        </span>
                        <span className="text-slate-400">·</span>
                        <span className="text-emerald-700 font-medium">
                          Pago Móvil y banca digital activos
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => descargarIcs(ev)}
                        className="min-h-[38px] px-2.5 py-1.5 rounded-lg border border-slate-200 text-slate-700 hover:border-[#00277A] hover:text-[#00277A] text-xs font-semibold flex items-center gap-1"
                        title="Descargar recordatorio .ics"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>.ics</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          toggle({
                            id: favId,
                            tipo: 'calendario',
                            titulo: `${ev.titulo} (${ev.fecha})`,
                            subtitulo: etiquetaCategoria(ev.categoria),
                            rutaHash: '#calendario',
                          })
                        }
                        className={`min-h-[38px] min-w-[38px] rounded-lg border flex items-center justify-center transition ${
                          guardado
                            ? 'bg-[#00277A] border-[#00277A] text-[#F8D800]'
                            : 'border-slate-200 text-slate-500 hover:border-[#00277A] hover:text-[#00277A]'
                        }`}
                        aria-label={guardado ? 'Quitar de favoritos' : 'Guardar fecha en favoritos'}
                      >
                        <Star className={`w-4 h-4 ${guardado ? 'fill-[#F8D800]' : ''}`} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Reglas recurrentes mensuales SENIAT */}
        <aside className="lg:col-span-4 bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-4">
          <div className="flex items-center gap-2 text-[#00277A]">
            <Calendar className="w-4 h-4" />
            <h2 className="font-marmelad text-base font-bold">Obligaciones mensuales SENIAT</h2>
          </div>

          <div className="divide-y divide-slate-100">
            {REGLAS_MENSUALES_SENIAT.map((r) => (
              <div key={r.titulo} className="py-3 first:pt-0 last:pb-0 space-y-1">
                <div className="text-xs font-bold text-slate-900">{r.titulo}</div>
                <div className="text-[11px] font-semibold text-[#0050B8]">{r.frecuencia}</div>
                <p className="text-xs text-slate-600 leading-relaxed">{r.detalle}</p>
              </div>
            ))}
          </div>

          <p className="text-[11px] text-slate-500 pt-2 border-t border-slate-100 leading-relaxed">
            Referencia informativa basada en resoluciones anuales de SUDEBAN y providencias del SENIAT.
            Verifique siempre la Gaceta Oficial vigente para fechas exactas por terminal de RIF.
          </p>
        </aside>
      </div>
    </div>
  );
};
