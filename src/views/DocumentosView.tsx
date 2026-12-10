import React, { useEffect, useState } from 'react';
import {
  AMANO_BTN_PRIMARY,
  AMANO_CARD_CLASS,
  AMANO_INPUT_CLASS,
  PageHeader,
} from '../components/ui/DesignSystem';
import {
  IconAviones,
  IconCargando,
  IconDescargar,
  IconDocumentos,
  IconEditar,
  IconEscudo,
  IconHojaCalculo,
  IconInicio,
  IconNomina,
  IconUsuarioVerificado,
} from '../components/brand/AManoIcons';
import {
  TipoDocumentoVE,
  DatosReciboPago,
  DatosConstanciaTrabajo,
  DatosCartaRenuncia,
  DatosCartaResidencia,
  DatosAutorizacionViaje,
  DatosCurriculum,
  generarPdfReciboPago,
  generarPdfConstanciaTrabajo,
  generarPdfCartaRenuncia,
  generarPdfCartaResidencia,
  generarPdfAutorizacionViaje,
  generarPdfCurriculum,
} from '../services/documentosPdfService';
import { obtenerTasasOffline } from '../services/favoritosService';

const HOY_ISO = new Date().toISOString().slice(0, 10);

const PLANTILLAS: Array<{
  id: TipoDocumentoVE;
  titulo: string;
  resumen: string;
  icono: React.ComponentType<{ className?: string }>;
}> = [
  {
    id: 'recibo_pago',
    titulo: 'Recibo de Pago / Alquiler',
    resumen: 'Bs., USD, tasa BCV y referencia bancaria',
    icono: IconHojaCalculo,
  },
  {
    id: 'constancia_trabajo',
    titulo: 'Constancia de Trabajo',
    resumen: 'Para bancos, alquileres o trámites',
    icono: IconNomina,
  },
  {
    id: 'carta_renuncia',
    titulo: 'Carta de Renuncia (LOTTT)',
    resumen: 'Formal con solicitud de liquidación',
    icono: IconEditar,
  },
  {
    id: 'carta_residencia',
    titulo: 'Carta de Residencia',
    resumen: 'Borrador comunitario con testigos',
    icono: IconInicio,
  },
  {
    id: 'autorizacion_viaje',
    titulo: 'Autorización de Viaje (Menor)',
    resumen: 'Borrador LOPNNA para notaría o consejo',
    icono: IconAviones,
  },
  {
    id: 'curriculum_vitae',
    titulo: 'Currículum Vitae',
    resumen: 'Formato profesional limpio de 1–2 páginas',
    icono: IconUsuarioVerificado,
  },
];

export const DocumentosView: React.FC = () => {
  const [tipo, setTipo] = useState<TipoDocumentoVE>('recibo_pago');
  const [tasaBcv, setTasaBcv] = useState<number>(() => obtenerTasasOffline()?.usdBcv || 0);
  const [descargado, setDescargado] = useState(false);

  const [recibo, setRecibo] = useState<DatosReciboPago>({
    numeroRecibo: '0001',
    ciudad: 'Caracas',
    fecha: HOY_ISO,
    recibiDe: '',
    cedulaPagador: '',
    aFavorDe: '',
    cedulaReceptor: '',
    concepto: 'Canon de arrendamiento correspondiente al mes en curso.',
    montoUsd: '150.00',
    montoVes: '',
    tasaBcv: '',
    metodoPago: 'Pago Móvil',
    referencia: '',
  });

  const [constancia, setConstancia] = useState<DatosConstanciaTrabajo>({
    empresa: '',
    rifEmpresa: '',
    direccionEmpresa: '',
    ciudad: 'Caracas',
    fecha: HOY_ISO,
    trabajador: '',
    cedulaTrabajador: '',
    cargo: '',
    fechaIngreso: '2024-01-15',
    salarioMensual: '',
    monedaSalario: 'USD',
    firmanteNombre: '',
    firmanteCargo: 'Gerencia de Recursos Humanos',
    telefonoContacto: '',
  });

  const [renuncia, setRenuncia] = useState<DatosCartaRenuncia>({
    ciudad: 'Caracas',
    fecha: HOY_ISO,
    empresa: '',
    destinatario: 'Departamento de Recursos Humanos',
    trabajador: '',
    cedulaTrabajador: '',
    cargo: '',
    ultimoDia: HOY_ISO,
    motivoBreve: 'Esta decisión obedece a motivos estrictamente personales y de crecimiento profesional.',
  });

  const [residencia, setResidencia] = useState<DatosCartaResidencia>({
    ciudad: 'Caracas',
    estado: 'Distrito Capital',
    municipio: 'Libertador',
    parroquia: '',
    fecha: HOY_ISO,
    nombreResidente: '',
    cedulaResidente: '',
    direccionExacta: '',
    tiempoResidencia: '3 años',
    consejoComunal: '',
  });

  const [viaje, setViaje] = useState<DatosAutorizacionViaje>({
    ciudad: 'Caracas',
    fecha: HOY_ISO,
    representanteNombre: '',
    representanteCedula: '',
    parentesco: 'Madre',
    menorNombre: '',
    menorNacimiento: '',
    menorDocumento: '',
    acompananteNombre: '',
    acompananteCedula: '',
    destino: '',
    fechaSalida: HOY_ISO,
    fechaRetorno: HOY_ISO,
    observaciones: '',
  });

  const [cv, setCv] = useState<DatosCurriculum>({
    nombreCompleto: '',
    tituloProfesional: '',
    ciudadEstado: 'Caracas, Venezuela',
    telefono: '',
    correo: '',
    cedulaOpcional: '',
    resumenPerfil: '',
    experiencia: '',
    educacion: '',
    habilidades: '',
    idiomas: 'Español (Nativo)',
  });

  useEffect(() => {
    fetch('/api/servicios/bcv')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        const usd = Number(data?.tasas?.USD || 0);
        if (usd > 0) {
          setTasaBcv(usd);
          setRecibo((prev) => ({
            ...prev,
            tasaBcv: prev.tasaBcv || usd.toFixed(2),
            montoVes:
              prev.montoVes ||
              (parseFloat(prev.montoUsd) > 0 ? (parseFloat(prev.montoUsd) * usd).toFixed(2) : ''),
          }));
        }
      })
      .catch(() => {});
  }, []);

  const calcularBsDesdeUsd = () => {
    const u = parseFloat(recibo.montoUsd.replace(',', '.'));
    const t = parseFloat(recibo.tasaBcv.replace(',', '.')) || tasaBcv;
    if (!Number.isNaN(u) && u > 0 && t > 0) {
      setRecibo((prev) => ({
        ...prev,
        tasaBcv: t.toFixed(2),
        montoVes: (u * t).toFixed(2),
      }));
    }
  };

  const handleDescargarPdf = (e: React.FormEvent) => {
    e.preventDefault();
    if (tipo === 'recibo_pago') generarPdfReciboPago(recibo);
    else if (tipo === 'constancia_trabajo') generarPdfConstanciaTrabajo(constancia);
    else if (tipo === 'carta_renuncia') generarPdfCartaRenuncia(renuncia);
    else if (tipo === 'carta_residencia') generarPdfCartaResidencia(residencia);
    else if (tipo === 'autorizacion_viaje') generarPdfAutorizacionViaje(viaje);
    else if (tipo === 'curriculum_vitae') generarPdfCurriculum(cv);

    setDescargado(true);
    setTimeout(() => setDescargado(false), 2400);
  };

  const plantillaActiva = PLANTILLAS.find((p) => p.id === tipo)!;
  const labelCls = 'space-y-1 text-xs font-bold text-[#3E5343] dark:text-[#D7D2C2]';

  return (
    <div className="space-y-5 max-w-6xl mx-auto">
      <PageHeader
        titulo="Generador de Documentos y Recibos PDF"
        descripcion="Completa plantillas adaptadas a Venezuela y descarga el PDF listo para imprimir o enviar. Todo se genera localmente en tu navegador sin enviar tus datos."
        herramientaId="org-documentos"
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <aside className={`lg:col-span-4 ${AMANO_CARD_CLASS} p-3 space-y-1.5`}>
          <div className="px-2 py-1 text-xs font-black text-[#5C6E5F] dark:text-[#A3B09A]">
            Elige una plantilla
          </div>
          {PLANTILLAS.map((item) => {
            const Icono = item.icono;
            const activa = item.id === tipo;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTipo(item.id)}
                className={`w-full min-h-[58px] p-3 rounded-xl border text-left transition flex items-center gap-3 ${
                  activa
                    ? 'bg-[#173F46] dark:bg-[#B7C77A] text-[#F5F1E5] dark:text-[#111B14] border-transparent'
                    : 'bg-transparent border-transparent hover:bg-[#F5F1E5] dark:hover:bg-[#213326] hover:border-[#E2DDD0] dark:hover:border-[#2F4736] text-[#263B2B] dark:text-[#F5F1E5]'
                }`}
              >
                <div
                  className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                    activa
                      ? 'bg-[#F5F1E5]/15 dark:bg-[#111B14]/15'
                      : 'bg-[#173F46]/10 dark:bg-[#173F46]/40 text-[#173F46] dark:text-[#9FD0D6]'
                  }`}
                >
                  <Icono className={`w-4 h-4 ${activa ? 'amano-icon-on-accent' : ''}`} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-xs sm:text-sm font-black truncate">{item.titulo}</div>
                  <div
                    className={`text-[11px] truncate ${
                      activa ? 'opacity-85' : 'text-[#5C6E5F] dark:text-[#A3B09A]'
                    }`}
                  >
                    {item.resumen}
                  </div>
                </div>
              </button>
            );
          })}

          <div className="pt-3 mt-2 border-t border-[#E2DDD0] dark:border-[#2F4736] px-2 text-[11px] text-[#5C6E5F] dark:text-[#A3B09A] flex items-start gap-2">
            <IconEscudo className="w-4 h-4 text-[#556B3A] dark:text-[#B7C77A] shrink-0 mt-0.5" />
            <span>
              Privacidad garantizada: los PDF se crean 100% en tu dispositivo y no se almacenan en servidores.
            </span>
          </div>
        </aside>

        <form
          onSubmit={handleDescargarPdf}
          className={`lg:col-span-8 ${AMANO_CARD_CLASS} p-4 sm:p-6 space-y-5`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#E2DDD0] dark:border-[#2F4736]">
            <div className="flex items-center gap-2.5">
              <IconDocumentos className="w-5 h-5 text-[#173F46] dark:text-[#B7C77A]" />
              <div>
                <h2 className="text-lg font-black text-[#263B2B] dark:text-[#F5F1E5]">
                  {plantillaActiva.titulo}
                </h2>
                <p className="text-xs text-[#5C6E5F] dark:text-[#A3B09A]">{plantillaActiva.resumen}</p>
              </div>
            </div>
          </div>

          {tipo === 'recibo_pago' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <label className={labelCls}>
                  <span>N° de recibo</span>
                  <input
                    type="text"
                    value={recibo.numeroRecibo}
                    onChange={(e) => setRecibo({ ...recibo, numeroRecibo: e.target.value })}
                    className={`${AMANO_INPUT_CLASS} tabular-nums`}
                  />
                </label>
                <label className={labelCls}>
                  <span>Ciudad</span>
                  <input
                    type="text"
                    value={recibo.ciudad}
                    onChange={(e) => setRecibo({ ...recibo, ciudad: e.target.value })}
                    className={AMANO_INPUT_CLASS}
                  />
                </label>
                <label className={labelCls}>
                  <span>Fecha</span>
                  <input
                    type="date"
                    value={recibo.fecha}
                    onChange={(e) => setRecibo({ ...recibo, fecha: e.target.value })}
                    className={`${AMANO_INPUT_CLASS} tabular-nums`}
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className={labelCls}>
                  <span>Recibí de (quien paga)</span>
                  <input
                    type="text"
                    value={recibo.recibiDe}
                    onChange={(e) => setRecibo({ ...recibo, recibiDe: e.target.value })}
                    placeholder="Nombre y apellido / empresa"
                    className={AMANO_INPUT_CLASS}
                  />
                </label>
                <label className={labelCls}>
                  <span>Cédula / RIF de quien paga</span>
                  <input
                    type="text"
                    value={recibo.cedulaPagador}
                    onChange={(e) => setRecibo({ ...recibo, cedulaPagador: e.target.value })}
                    placeholder="V-12345678"
                    className={`${AMANO_INPUT_CLASS} tabular-nums`}
                  />
                </label>
                <label className={labelCls}>
                  <span>A favor de (quien recibe)</span>
                  <input
                    type="text"
                    value={recibo.aFavorDe}
                    onChange={(e) => setRecibo({ ...recibo, aFavorDe: e.target.value })}
                    placeholder="Nombre del beneficiario / propietario"
                    className={AMANO_INPUT_CLASS}
                  />
                </label>
                <label className={labelCls}>
                  <span>Cédula / RIF de quien recibe</span>
                  <input
                    type="text"
                    value={recibo.cedulaReceptor}
                    onChange={(e) => setRecibo({ ...recibo, cedulaReceptor: e.target.value })}
                    placeholder="V-87654321"
                    className={`${AMANO_INPUT_CLASS} tabular-nums`}
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <label className={labelCls}>
                  <span>Monto USD (opcional)</span>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={recibo.montoUsd}
                    onChange={(e) => setRecibo({ ...recibo, montoUsd: e.target.value })}
                    placeholder="150.00"
                    className={`${AMANO_INPUT_CLASS} tabular-nums`}
                  />
                </label>
                <label className={labelCls}>
                  <span>Tasa BCV (Bs./USD)</span>
                  <div className="flex gap-1.5">
                    <input
                      type="text"
                      inputMode="decimal"
                      value={recibo.tasaBcv}
                      onChange={(e) => setRecibo({ ...recibo, tasaBcv: e.target.value })}
                      placeholder={tasaBcv ? tasaBcv.toFixed(2) : '0.00'}
                      className={`${AMANO_INPUT_CLASS} flex-1 tabular-nums`}
                    />
                    <button
                      type="button"
                      onClick={calcularBsDesdeUsd}
                      title="Calcular monto en Bolívares"
                      className="min-h-[44px] min-w-[44px] rounded-xl bg-[#173F46]/12 dark:bg-[#173F46]/45 text-[#173F46] dark:text-[#9FD0D6] hover:opacity-85 flex items-center justify-center shrink-0"
                    >
                      <IconCargando className="w-4 h-4" />
                    </button>
                  </div>
                </label>
                <label className={labelCls}>
                  <span>Monto en Bs.</span>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={recibo.montoVes}
                    onChange={(e) => setRecibo({ ...recibo, montoVes: e.target.value })}
                    placeholder="0.00"
                    className={`${AMANO_INPUT_CLASS} tabular-nums`}
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className={labelCls}>
                  <span>Forma de pago</span>
                  <select
                    value={recibo.metodoPago}
                    onChange={(e) => setRecibo({ ...recibo, metodoPago: e.target.value })}
                    className={AMANO_INPUT_CLASS}
                  >
                    <option value="Pago Móvil">Pago Móvil</option>
                    <option value="Efectivo USD">Efectivo USD</option>
                    <option value="Transferencia Bancaria Bs.">Transferencia Bancaria Bs.</option>
                    <option value="Mixto (Efectivo + Pago Móvil)">Mixto (Efectivo + Pago Móvil)</option>
                    <option value="Zelle / Transferencia Internacional">Zelle / Transferencia Internacional</option>
                  </select>
                </label>
                <label className={labelCls}>
                  <span>Referencia bancaria (opcional)</span>
                  <input
                    type="text"
                    value={recibo.referencia}
                    onChange={(e) => setRecibo({ ...recibo, referencia: e.target.value })}
                    placeholder="Ej. 00458921"
                    className={`${AMANO_INPUT_CLASS} tabular-nums`}
                  />
                </label>
              </div>

              <label className={`block ${labelCls}`}>
                <span>Concepto del pago</span>
                <textarea
                  rows={2}
                  value={recibo.concepto}
                  onChange={(e) => setRecibo({ ...recibo, concepto: e.target.value })}
                  className={AMANO_INPUT_CLASS}
                />
              </label>
            </div>
          )}

          {tipo === 'constancia_trabajo' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className={labelCls}>
                <span>Nombre de la empresa</span>
                <input
                  type="text"
                  value={constancia.empresa}
                  onChange={(e) => setConstancia({ ...constancia, empresa: e.target.value })}
                  placeholder="Inversiones Ejemplo, C.A."
                  className={AMANO_INPUT_CLASS}
                />
              </label>
              <label className={labelCls}>
                <span>RIF de la empresa</span>
                <input
                  type="text"
                  value={constancia.rifEmpresa}
                  onChange={(e) => setConstancia({ ...constancia, rifEmpresa: e.target.value })}
                  placeholder="J-12345678-9"
                  className={`${AMANO_INPUT_CLASS} tabular-nums`}
                />
              </label>
              <label className={`sm:col-span-2 ${labelCls}`}>
                <span>Dirección fiscal o sucursal</span>
                <input
                  type="text"
                  value={constancia.direccionEmpresa}
                  onChange={(e) => setConstancia({ ...constancia, direccionEmpresa: e.target.value })}
                  placeholder="Av. Francisco de Miranda, Caracas"
                  className={AMANO_INPUT_CLASS}
                />
              </label>
              <label className={labelCls}>
                <span>Nombre del trabajador</span>
                <input
                  type="text"
                  value={constancia.trabajador}
                  onChange={(e) => setConstancia({ ...constancia, trabajador: e.target.value })}
                  className={AMANO_INPUT_CLASS}
                />
              </label>
              <label className={labelCls}>
                <span>Cédula del trabajador</span>
                <input
                  type="text"
                  value={constancia.cedulaTrabajador}
                  onChange={(e) => setConstancia({ ...constancia, cedulaTrabajador: e.target.value })}
                  placeholder="V-20123456"
                  className={`${AMANO_INPUT_CLASS} tabular-nums`}
                />
              </label>
              <label className={labelCls}>
                <span>Cargo</span>
                <input
                  type="text"
                  value={constancia.cargo}
                  onChange={(e) => setConstancia({ ...constancia, cargo: e.target.value })}
                  placeholder="Analista Administrativo"
                  className={AMANO_INPUT_CLASS}
                />
              </label>
              <label className={labelCls}>
                <span>Fecha de ingreso</span>
                <input
                  type="date"
                  value={constancia.fechaIngreso}
                  onChange={(e) => setConstancia({ ...constancia, fechaIngreso: e.target.value })}
                  className={`${AMANO_INPUT_CLASS} tabular-nums`}
                />
              </label>
              <div className={labelCls}>
                <span>Remuneración mensual</span>
                <div className="flex gap-2">
                  <select
                    value={constancia.monedaSalario}
                    onChange={(e) =>
                      setConstancia({ ...constancia, monedaSalario: e.target.value as 'USD' | 'Bs.' })
                    }
                    className={`${AMANO_INPUT_CLASS} !w-24`}
                  >
                    <option value="USD">USD</option>
                    <option value="Bs.">Bs.</option>
                  </select>
                  <input
                    type="text"
                    value={constancia.salarioMensual}
                    onChange={(e) => setConstancia({ ...constancia, salarioMensual: e.target.value })}
                    placeholder="450,00"
                    className={`${AMANO_INPUT_CLASS} flex-1 tabular-nums`}
                  />
                </div>
              </div>
              <label className={labelCls}>
                <span>Ciudad y fecha de emisión</span>
                <input
                  type="text"
                  value={constancia.ciudad}
                  onChange={(e) => setConstancia({ ...constancia, ciudad: e.target.value })}
                  className={AMANO_INPUT_CLASS}
                />
              </label>
              <label className={labelCls}>
                <span>Nombre de quien firma</span>
                <input
                  type="text"
                  value={constancia.firmanteNombre}
                  onChange={(e) => setConstancia({ ...constancia, firmanteNombre: e.target.value })}
                  className={AMANO_INPUT_CLASS}
                />
              </label>
              <label className={labelCls}>
                <span>Teléfono de verificación</span>
                <input
                  type="text"
                  value={constancia.telefonoContacto}
                  onChange={(e) => setConstancia({ ...constancia, telefonoContacto: e.target.value })}
                  placeholder="0212-0000000"
                  className={`${AMANO_INPUT_CLASS} tabular-nums`}
                />
              </label>
            </div>
          )}

          {tipo === 'carta_renuncia' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className={labelCls}>
                <span>Ciudad</span>
                <input
                  type="text"
                  value={renuncia.ciudad}
                  onChange={(e) => setRenuncia({ ...renuncia, ciudad: e.target.value })}
                  className={AMANO_INPUT_CLASS}
                />
              </label>
              <label className={labelCls}>
                <span>Fecha de entrega</span>
                <input
                  type="date"
                  value={renuncia.fecha}
                  onChange={(e) => setRenuncia({ ...renuncia, fecha: e.target.value })}
                  className={`${AMANO_INPUT_CLASS} tabular-nums`}
                />
              </label>
              <label className={labelCls}>
                <span>Empresa</span>
                <input
                  type="text"
                  value={renuncia.empresa}
                  onChange={(e) => setRenuncia({ ...renuncia, empresa: e.target.value })}
                  className={AMANO_INPUT_CLASS}
                />
              </label>
              <label className={labelCls}>
                <span>Destinatario / Departamento</span>
                <input
                  type="text"
                  value={renuncia.destinatario}
                  onChange={(e) => setRenuncia({ ...renuncia, destinatario: e.target.value })}
                  className={AMANO_INPUT_CLASS}
                />
              </label>
              <label className={labelCls}>
                <span>Tu nombre completo</span>
                <input
                  type="text"
                  value={renuncia.trabajador}
                  onChange={(e) => setRenuncia({ ...renuncia, trabajador: e.target.value })}
                  className={AMANO_INPUT_CLASS}
                />
              </label>
              <label className={labelCls}>
                <span>Tu cédula</span>
                <input
                  type="text"
                  value={renuncia.cedulaTrabajador}
                  onChange={(e) => setRenuncia({ ...renuncia, cedulaTrabajador: e.target.value })}
                  placeholder="V-19123456"
                  className={`${AMANO_INPUT_CLASS} tabular-nums`}
                />
              </label>
              <label className={labelCls}>
                <span>Cargo actual</span>
                <input
                  type="text"
                  value={renuncia.cargo}
                  onChange={(e) => setRenuncia({ ...renuncia, cargo: e.target.value })}
                  className={AMANO_INPUT_CLASS}
                />
              </label>
              <label className={labelCls}>
                <span>Último día de labores</span>
                <input
                  type="date"
                  value={renuncia.ultimoDia}
                  onChange={(e) => setRenuncia({ ...renuncia, ultimoDia: e.target.value })}
                  className={`${AMANO_INPUT_CLASS} tabular-nums`}
                />
              </label>
              <label className={`sm:col-span-2 ${labelCls}`}>
                <span>Nota adicional (opcional)</span>
                <textarea
                  rows={2}
                  value={renuncia.motivoBreve}
                  onChange={(e) => setRenuncia({ ...renuncia, motivoBreve: e.target.value })}
                  className={AMANO_INPUT_CLASS}
                />
              </label>
            </div>
          )}

          {tipo === 'carta_residencia' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className={labelCls}>
                <span>Nombre completo del residente</span>
                <input
                  type="text"
                  value={residencia.nombreResidente}
                  onChange={(e) => setResidencia({ ...residencia, nombreResidente: e.target.value })}
                  className={AMANO_INPUT_CLASS}
                />
              </label>
              <label className={labelCls}>
                <span>Cédula</span>
                <input
                  type="text"
                  value={residencia.cedulaResidente}
                  onChange={(e) => setResidencia({ ...residencia, cedulaResidente: e.target.value })}
                  placeholder="V-16543210"
                  className={`${AMANO_INPUT_CLASS} tabular-nums`}
                />
              </label>
              <label className={labelCls}>
                <span>Estado</span>
                <input
                  type="text"
                  value={residencia.estado}
                  onChange={(e) => setResidencia({ ...residencia, estado: e.target.value })}
                  className={AMANO_INPUT_CLASS}
                />
              </label>
              <label className={labelCls}>
                <span>Municipio</span>
                <input
                  type="text"
                  value={residencia.municipio}
                  onChange={(e) => setResidencia({ ...residencia, municipio: e.target.value })}
                  className={AMANO_INPUT_CLASS}
                />
              </label>
              <label className={labelCls}>
                <span>Parroquia</span>
                <input
                  type="text"
                  value={residencia.parroquia}
                  onChange={(e) => setResidencia({ ...residencia, parroquia: e.target.value })}
                  className={AMANO_INPUT_CLASS}
                />
              </label>
              <label className={labelCls}>
                <span>Tiempo de residencia</span>
                <input
                  type="text"
                  value={residencia.tiempoResidencia}
                  onChange={(e) => setResidencia({ ...residencia, tiempoResidencia: e.target.value })}
                  placeholder="Ej. 5 años"
                  className={AMANO_INPUT_CLASS}
                />
              </label>
              <label className={`sm:col-span-2 ${labelCls}`}>
                <span>Consejo Comunal o Junta de Condominio</span>
                <input
                  type="text"
                  value={residencia.consejoComunal}
                  onChange={(e) => setResidencia({ ...residencia, consejoComunal: e.target.value })}
                  placeholder="Ej. Consejo Comunal San Bernardino"
                  className={AMANO_INPUT_CLASS}
                />
              </label>
              <label className={`sm:col-span-2 ${labelCls}`}>
                <span>Dirección exacta</span>
                <textarea
                  rows={2}
                  value={residencia.direccionExacta}
                  onChange={(e) => setResidencia({ ...residencia, direccionExacta: e.target.value })}
                  placeholder="Urbanización / Sector, calle, edificio o casa, piso/apartamento"
                  className={AMANO_INPUT_CLASS}
                />
              </label>
            </div>
          )}

          {tipo === 'autorizacion_viaje' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className={labelCls}>
                <span>Nombre del padre/madre o representante</span>
                <input
                  type="text"
                  value={viaje.representanteNombre}
                  onChange={(e) => setViaje({ ...viaje, representanteNombre: e.target.value })}
                  className={AMANO_INPUT_CLASS}
                />
              </label>
              <label className={labelCls}>
                <span>Cédula del representante</span>
                <input
                  type="text"
                  value={viaje.representanteCedula}
                  onChange={(e) => setViaje({ ...viaje, representanteCedula: e.target.value })}
                  className={`${AMANO_INPUT_CLASS} tabular-nums`}
                />
              </label>
              <label className={labelCls}>
                <span>Parentesco</span>
                <select
                  value={viaje.parentesco}
                  onChange={(e) =>
                    setViaje({
                      ...viaje,
                      parentesco: e.target.value as DatosAutorizacionViaje['parentesco'],
                    })
                  }
                  className={AMANO_INPUT_CLASS}
                >
                  <option value="Madre">Madre</option>
                  <option value="Padre">Padre</option>
                  <option value="Representante Legal">Representante Legal</option>
                </select>
              </label>
              <label className={labelCls}>
                <span>Nombre completo del menor</span>
                <input
                  type="text"
                  value={viaje.menorNombre}
                  onChange={(e) => setViaje({ ...viaje, menorNombre: e.target.value })}
                  className={AMANO_INPUT_CLASS}
                />
              </label>
              <label className={labelCls}>
                <span>Fecha de nacimiento del menor</span>
                <input
                  type="date"
                  value={viaje.menorNacimiento}
                  onChange={(e) => setViaje({ ...viaje, menorNacimiento: e.target.value })}
                  className={`${AMANO_INPUT_CLASS} tabular-nums`}
                />
              </label>
              <label className={labelCls}>
                <span>Partida de nacimiento o cédula</span>
                <input
                  type="text"
                  value={viaje.menorDocumento}
                  onChange={(e) => setViaje({ ...viaje, menorDocumento: e.target.value })}
                  placeholder="Ej. Partida N° 123 / V-33123456"
                  className={AMANO_INPUT_CLASS}
                />
              </label>
              <label className={labelCls}>
                <span>Nombre del acompañante</span>
                <input
                  type="text"
                  value={viaje.acompananteNombre}
                  onChange={(e) => setViaje({ ...viaje, acompananteNombre: e.target.value })}
                  className={AMANO_INPUT_CLASS}
                />
              </label>
              <label className={labelCls}>
                <span>Cédula del acompañante</span>
                <input
                  type="text"
                  value={viaje.acompananteCedula}
                  onChange={(e) => setViaje({ ...viaje, acompananteCedula: e.target.value })}
                  className={`${AMANO_INPUT_CLASS} tabular-nums`}
                />
              </label>
              <label className={`sm:col-span-2 ${labelCls}`}>
                <span>Ciudad / país de destino</span>
                <input
                  type="text"
                  value={viaje.destino}
                  onChange={(e) => setViaje({ ...viaje, destino: e.target.value })}
                  placeholder="Ej. Isla de Margarita, Estado Nueva Esparta"
                  className={AMANO_INPUT_CLASS}
                />
              </label>
              <label className={labelCls}>
                <span>Fecha de salida</span>
                <input
                  type="date"
                  value={viaje.fechaSalida}
                  onChange={(e) => setViaje({ ...viaje, fechaSalida: e.target.value })}
                  className={`${AMANO_INPUT_CLASS} tabular-nums`}
                />
              </label>
              <label className={labelCls}>
                <span>Fecha de retorno</span>
                <input
                  type="date"
                  value={viaje.fechaRetorno}
                  onChange={(e) => setViaje({ ...viaje, fechaRetorno: e.target.value })}
                  className={`${AMANO_INPUT_CLASS} tabular-nums`}
                />
              </label>
            </div>
          )}

          {tipo === 'curriculum_vitae' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className={labelCls}>
                <span>Nombre completo</span>
                <input
                  type="text"
                  value={cv.nombreCompleto}
                  onChange={(e) => setCv({ ...cv, nombreCompleto: e.target.value })}
                  className={AMANO_INPUT_CLASS}
                />
              </label>
              <label className={labelCls}>
                <span>Título profesional o cargo objetivo</span>
                <input
                  type="text"
                  value={cv.tituloProfesional}
                  onChange={(e) => setCv({ ...cv, tituloProfesional: e.target.value })}
                  placeholder="Ej. Contador Público / Desarrollador Web"
                  className={AMANO_INPUT_CLASS}
                />
              </label>
              <label className={labelCls}>
                <span>Ciudad y Estado</span>
                <input
                  type="text"
                  value={cv.ciudadEstado}
                  onChange={(e) => setCv({ ...cv, ciudadEstado: e.target.value })}
                  className={AMANO_INPUT_CLASS}
                />
              </label>
              <label className={labelCls}>
                <span>Teléfono</span>
                <input
                  type="text"
                  value={cv.telefono}
                  onChange={(e) => setCv({ ...cv, telefono: e.target.value })}
                  placeholder="0414-1234567"
                  className={`${AMANO_INPUT_CLASS} tabular-nums`}
                />
              </label>
              <label className={labelCls}>
                <span>Correo electrónico</span>
                <input
                  type="email"
                  value={cv.correo}
                  onChange={(e) => setCv({ ...cv, correo: e.target.value })}
                  className={AMANO_INPUT_CLASS}
                />
              </label>
              <label className={labelCls}>
                <span>Cédula (opcional)</span>
                <input
                  type="text"
                  value={cv.cedulaOpcional}
                  onChange={(e) => setCv({ ...cv, cedulaOpcional: e.target.value })}
                  placeholder="Opcional"
                  className={`${AMANO_INPUT_CLASS} tabular-nums`}
                />
              </label>
              <label className={`sm:col-span-2 ${labelCls}`}>
                <span>Perfil profesional (2–3 líneas)</span>
                <textarea
                  rows={2}
                  value={cv.resumenPerfil}
                  onChange={(e) => setCv({ ...cv, resumenPerfil: e.target.value })}
                  placeholder="Resumen breve de tu experiencia y especialidad..."
                  className={AMANO_INPUT_CLASS}
                />
              </label>
              <label className={`sm:col-span-2 ${labelCls}`}>
                <span>Experiencia laboral (una línea por cargo/logro)</span>
                <textarea
                  rows={4}
                  value={cv.experiencia}
                  onChange={(e) => setCv({ ...cv, experiencia: e.target.value })}
                  placeholder="Analista de Operaciones · Empresa X (2023–2026) — Gestión de inventario y facturación."
                  className={AMANO_INPUT_CLASS}
                />
              </label>
              <label className={`sm:col-span-2 ${labelCls}`}>
                <span>Formación académica</span>
                <textarea
                  rows={2}
                  value={cv.educacion}
                  onChange={(e) => setCv({ ...cv, educacion: e.target.value })}
                  placeholder="Licenciatura / TSU · Universidad · Año"
                  className={AMANO_INPUT_CLASS}
                />
              </label>
              <label className={labelCls}>
                <span>Habilidades y herramientas</span>
                <input
                  type="text"
                  value={cv.habilidades}
                  onChange={(e) => setCv({ ...cv, habilidades: e.target.value })}
                  placeholder="Excel, Saint, Profit Plus, Atención al Cliente"
                  className={AMANO_INPUT_CLASS}
                />
              </label>
              <label className={labelCls}>
                <span>Idiomas</span>
                <input
                  type="text"
                  value={cv.idiomas}
                  onChange={(e) => setCv({ ...cv, idiomas: e.target.value })}
                  className={AMANO_INPUT_CLASS}
                />
              </label>
            </div>
          )}

          <div className="pt-3 border-t border-[#E2DDD0] dark:border-[#2F4736] flex flex-wrap items-center justify-between gap-3">
            <span
              className={`text-xs ${
                descargado
                  ? 'text-[#556B3A] dark:text-[#B7C77A] font-bold'
                  : 'text-[#5C6E5F] dark:text-[#A3B09A]'
              }`}
            >
              {descargado
                ? 'PDF descargado correctamente en tu dispositivo.'
                : 'Formato carta (8.5 × 11") listo para imprimir o compartir.'}
            </span>
            <button type="submit" className={AMANO_BTN_PRIMARY}>
              <IconDescargar className="w-4 h-4 amano-icon-on-accent" />
              <span>Descargar PDF</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
