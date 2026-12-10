import React, { useMemo, useState } from 'react';
import {
  AMANO_BTN_SECONDARY,
  AMANO_CARD_CLASS,
  AMANO_INPUT_CLASS,
  EmptyState,
  PageHeader,
  SegmentedTabs,
} from '../components/ui/DesignSystem';
import {
  IconBanca,
  IconCalendarioOrg,
  IconCerrar,
  IconCheckCirculo,
  IconDescargar,
  IconFavoritos,
  IconHojaCalculo,
  IconUbicacion,
} from '../components/brand/AManoIcons';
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
  const [mesSeleccionado, setMesSeleccionado] = useState<number>(0);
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
        <div className={`${AMANO_CARD_CLASS} p-4 sm:p-5 space-y-2`}>
          <div className="flex items-center justify-between text-xs text-[#5C6E5F] dark:text-[#A3B09A]">
            <span className="font-bold text-[#173F46] dark:text-[#B7C77A] flex items-center gap-1.5">
              <IconBanca className="w-4 h-4" />
              <span>Próximo feriado bancario / nacional</span>
            </span>
            <span className="tabular-nums font-bold">{formatearFechaLarga(proximoBancario.fecha)}</span>
          </div>
          <h2 className="text-base sm:text-lg font-black text-[#263B2B] dark:text-[#F5F1E5]">
            {proximoBancario.titulo}
          </h2>
          <p className="text-xs text-[#3E5343] dark:text-[#D7D2C2] leading-relaxed">
            {proximoBancario.detalle}
          </p>
        </div>

        <div className={`${AMANO_CARD_CLASS} p-4 sm:p-5 space-y-2`}>
          <div className="flex items-center justify-between text-xs text-[#5C6E5F] dark:text-[#A3B09A]">
            <span className="font-bold text-[#173F46] dark:text-[#9FD0D6] flex items-center gap-1.5">
              <IconHojaCalculo className="w-4 h-4" />
              <span>Referencia tributaria SENIAT</span>
            </span>
            <span className="tabular-nums font-bold">{formatearFechaLarga(proximoSeniat.fecha)}</span>
          </div>
          <h2 className="text-base sm:text-lg font-black text-[#263B2B] dark:text-[#F5F1E5]">
            {proximoSeniat.titulo}
          </h2>
          <p className="text-xs text-[#3E5343] dark:text-[#D7D2C2] leading-relaxed">
            {proximoSeniat.detalle}
          </p>
        </div>
      </section>

      {/* Filtros por categoría y mes */}
      <section className={`${AMANO_CARD_CLASS} p-4`}>
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <SegmentedTabs
            ariaLabel="Categoría de calendario"
            activeId={categoria}
            onChange={setCategoria}
            items={[
              { id: 'todas', label: 'Todos' },
              { id: 'sudeban', label: 'Bancarios SUDEBAN' },
              { id: 'nacional', label: 'Nacionales' },
              { id: 'regional', label: 'Regionales' },
              { id: 'seniat', label: 'Tributarios SENIAT' },
            ]}
          />

          <div className="flex items-center gap-2 shrink-0">
            <label htmlFor="sel-mes-cal" className="text-xs font-bold text-[#3E5343] dark:text-[#D7D2C2] shrink-0">
              Mes:
            </label>
            <select
              id="sel-mes-cal"
              value={mesSeleccionado}
              onChange={(e) => setMesSeleccionado(Number(e.target.value))}
              className={`${AMANO_INPUT_CLASS} !min-h-[40px] sm:w-48`}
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
        <section className={`lg:col-span-8 ${AMANO_CARD_CLASS} overflow-hidden`}>
          <div className="px-4 py-3 border-b border-[#E2DDD0] dark:border-[#2F4736] flex flex-wrap items-center justify-between gap-2 text-xs text-[#5C6E5F] dark:text-[#A3B09A]">
            <span className="font-black text-[#263B2B] dark:text-[#F5F1E5]">
              Fechas 2026 ({eventosFiltrados.length})
            </span>
            <span>Descarga cualquier fecha en formato .ics para tu calendario</span>
          </div>

          {eventosFiltrados.length === 0 ? (
            <div className="p-4">
              <EmptyState
                compacto
                icono={IconCalendarioOrg}
                variante="buscar"
                titulo="Sin eventos con estos filtros"
                descripcion="Prueba seleccionando todos los meses o cambiando la categoría."
                etiquetaAccion="Mostrar todo el año"
                onAccion={() => {
                  setCategoria('todas');
                  setMesSeleccionado(0);
                }}
              />
            </div>
          ) : (
            <div className="divide-y divide-[#E2DDD0] dark:divide-[#2F4736]">
              {eventosFiltrados.map((ev) => {
                const favId = `calendario-${ev.id}`;
                const guardado = estaGuardado(favId);
                return (
                  <div
                    key={ev.id}
                    className="p-4 hover:bg-[#F5F1E5]/70 dark:hover:bg-[#213326]/50 transition flex flex-col sm:flex-row sm:items-start justify-between gap-3"
                  >
                    <div className="space-y-1 min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-[#5C6E5F] dark:text-[#A3B09A]">
                        <span className="tabular-nums font-black text-[#173F46] dark:text-[#B7C77A]">
                          {formatearFechaLarga(ev.fecha)}
                        </span>
                        <span>·</span>
                        <span className="font-bold text-[#3E5343] dark:text-[#D7D2C2]">
                          {etiquetaCategoria(ev.categoria)}
                        </span>
                        {ev.entidad && (
                          <>
                            <span>·</span>
                            <span className="inline-flex items-center gap-1 text-[#173F46] dark:text-[#9FD0D6] font-bold">
                              <IconUbicacion className="w-3 h-3" />
                              {ev.entidad}
                            </span>
                          </>
                        )}
                      </div>

                      <h3 className="text-sm font-black text-[#263B2B] dark:text-[#F5F1E5]">{ev.titulo}</h3>
                      <p className="text-xs text-[#3E5343] dark:text-[#D7D2C2] leading-relaxed">{ev.detalle}</p>

                      <div className="flex flex-wrap items-center gap-3 pt-1 text-[11px]">
                        <span className="inline-flex items-center gap-1 text-[#3E5343] dark:text-[#D7D2C2]">
                          {ev.bancosAbiertos ? (
                            <IconCheckCirculo className="w-3.5 h-3.5 text-[#556B3A] dark:text-[#B7C77A]" />
                          ) : (
                            <IconCerrar className="w-3.5 h-3.5 text-[#87551B] dark:text-[#E5B875]" />
                          )}
                          <span>Taquillas bancarias: {ev.bancosAbiertos ? 'Abiertas' : 'Cerradas'}</span>
                        </span>
                        <span className="text-[#C7BFA9] dark:text-[#2F4736]">·</span>
                        <span className="text-[#556B3A] dark:text-[#B7C77A] font-bold">
                          Pago Móvil y banca digital activos
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => descargarIcs(ev)}
                        className={`${AMANO_BTN_SECONDARY} !min-h-[38px] !px-2.5 !py-1.5 !text-xs`}
                        title="Descargar recordatorio .ics"
                      >
                        <IconDescargar className="w-3.5 h-3.5" />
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
                        className={`min-h-[38px] min-w-[38px] rounded-xl border flex items-center justify-center transition ${
                          guardado
                            ? 'bg-[#B5821C]/15 border-[#B5821C]/40 text-[#8B600D] dark:text-[#E8C568]'
                            : 'border-[#E2DDD0] dark:border-[#2F4736] text-[#5C6E5F] dark:text-[#A3B09A] hover:border-[#718653] dark:hover:border-[#B7C77A]'
                        }`}
                        aria-label={guardado ? 'Quitar de favoritos' : 'Guardar fecha en favoritos'}
                      >
                        <IconFavoritos className="w-4 h-4" filled={guardado} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Reglas recurrentes mensuales SENIAT */}
        <aside className={`lg:col-span-4 ${AMANO_CARD_CLASS} p-4 sm:p-5 space-y-4`}>
          <div className="flex items-center gap-2 text-[#173F46] dark:text-[#B7C77A]">
            <IconCalendarioOrg className="w-4 h-4" />
            <h2 className="text-base font-black">Obligaciones mensuales SENIAT</h2>
          </div>

          <div className="divide-y divide-[#E2DDD0] dark:divide-[#2F4736]">
            {REGLAS_MENSUALES_SENIAT.map((r) => (
              <div key={r.titulo} className="py-3 first:pt-0 last:pb-0 space-y-1">
                <div className="text-xs font-black text-[#263B2B] dark:text-[#F5F1E5]">{r.titulo}</div>
                <div className="text-[11px] font-bold text-[#173F46] dark:text-[#9FD0D6]">{r.frecuencia}</div>
                <p className="text-xs text-[#3E5343] dark:text-[#D7D2C2] leading-relaxed">{r.detalle}</p>
              </div>
            ))}
          </div>

          <p className="text-[11px] text-[#5C6E5F] dark:text-[#A3B09A] pt-2 border-t border-[#E2DDD0] dark:border-[#2F4736] leading-relaxed">
            Referencia informativa basada en resoluciones anuales de SUDEBAN y providencias del SENIAT.
            Verifique siempre la Gaceta Oficial vigente para fechas exactas por terminal de RIF.
          </p>
        </aside>
      </div>
    </div>
  );
};
