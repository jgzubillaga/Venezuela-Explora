import React, { useEffect, useState } from 'react';
import {
  FileText,
  FileDown,
  Star,
  ShieldCheck,
  Receipt,
  Briefcase,
  FileSignature,
  Home,
  Plane,
  UserCheck,
  RefreshCw,
} from 'lucide-react';
import { PageHeader } from '../components/ui/DesignSystem';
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
import { useFavoritos } from '../hooks/useFavoritos';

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
    icono: Receipt,
  },
  {
    id: 'constancia_trabajo',
    titulo: 'Constancia de Trabajo',
    resumen: 'Para bancos, alquileres o trámites',
    icono: Briefcase,
  },
  {
    id: 'carta_renuncia',
    titulo: 'Carta de Renuncia (LOTTT)',
    resumen: 'Formal con solicitud de liquidación',
    icono: FileSignature,
  },
  {
    id: 'carta_residencia',
    titulo: 'Carta de Residencia',
    resumen: 'Borrador comunitario con testigos',
    icono: Home,
  },
  {
    id: 'autorizacion_viaje',
    titulo: 'Autorización de Viaje (Menor)',
    resumen: 'Borrador LOPNNA para notaría o consejo',
    icono: Plane,
  },
  {
    id: 'curriculum_vitae',
    titulo: 'Currículum Vitae',
    resumen: 'Formato profesional limpio de 1–2 páginas',
    icono: UserCheck,
  },
];

export const DocumentosView: React.FC = () => {
  const [tipo, setTipo] = useState<TipoDocumentoVE>('recibo_pago');
  const [tasaBcv, setTasaBcv] = useState<number>(() => obtenerTasasOffline()?.usdBcv || 0);
  const [descargado, setDescargado] = useState(false);

  const { estaGuardado, toggle: toggleFavorito } = useFavoritos();
  const favId = 'herr:documentos';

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

  return (
    <div className="space-y-5 max-w-6xl mx-auto">
      <PageHeader
        titulo="Generador de Documentos y Recibos PDF"
        descripcion="Completa plantillas adaptadas a Venezuela y descarga el PDF listo para imprimir o enviar. Todo se genera localmente en tu navegador sin enviar tus datos."
        accion={
          <button
            type="button"
            onClick={() =>
              toggleFavorito({
                id: favId,
                tipo: 'herramienta',
                titulo: 'Generador de Documentos PDF',
                subtitulo: 'Recibos, constancias, cartas y CV',
                rutaHash: '#documentos',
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

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Selector de plantilla */}
        <aside className="lg:col-span-4 bg-white rounded-2xl border border-slate-200 p-3 space-y-1.5">
          <div className="px-2 py-1 text-xs font-bold text-slate-500">Elige una plantilla</div>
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
                    ? 'bg-[#00277A] text-white border-[#00277A]'
                    : 'bg-white border-transparent hover:bg-slate-50 hover:border-slate-200 text-slate-800'
                }`}
              >
                <div
                  className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                    activa ? 'bg-white/15 text-[#F8D800]' : 'bg-blue-50 text-[#00277A]'
                  }`}
                >
                  <Icono className="w-4 h-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-xs sm:text-sm font-bold truncate">{item.titulo}</div>
                  <div className={`text-[11px] truncate ${activa ? 'text-white/80' : 'text-slate-500'}`}>
                    {item.resumen}
                  </div>
                </div>
              </button>
            );
          })}

          <div className="pt-3 mt-2 border-t border-slate-100 px-2 text-[11px] text-slate-500 flex items-start gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            <span>Privacidad garantizada: los PDF se crean 100% en tu dispositivo y no se almacenan en servidores.</span>
          </div>
        </aside>

        {/* Formulario dinámico */}
        <form
          onSubmit={handleDescargarPdf}
          className="lg:col-span-8 bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 space-y-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2.5">
              <FileText className="w-5 h-5 text-[#00277A]" />
              <div>
                <h2 className="font-marmelad text-lg font-bold text-[#00277A]">
                  {plantillaActiva.titulo}
                </h2>
                <p className="text-xs text-slate-500">{plantillaActiva.resumen}</p>
              </div>
            </div>
          </div>

          {tipo === 'recibo_pago' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <label className="space-y-1 text-xs font-medium text-slate-700">
                  <span>N° de recibo</span>
                  <input
                    type="text"
                    value={recibo.numeroRecibo}
                    onChange={(e) => setRecibo({ ...recibo, numeroRecibo: e.target.value })}
                    className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm tabular-nums"
                  />
                </label>
                <label className="space-y-1 text-xs font-medium text-slate-700">
                  <span>Ciudad</span>
                  <input
                    type="text"
                    value={recibo.ciudad}
                    onChange={(e) => setRecibo({ ...recibo, ciudad: e.target.value })}
                    className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm"
                  />
                </label>
                <label className="space-y-1 text-xs font-medium text-slate-700">
                  <span>Fecha</span>
                  <input
                    type="date"
                    value={recibo.fecha}
                    onChange={(e) => setRecibo({ ...recibo, fecha: e.target.value })}
                    className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm tabular-nums"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="space-y-1 text-xs font-medium text-slate-700">
                  <span>Recibí de (quien paga)</span>
                  <input
                    type="text"
                    value={recibo.recibiDe}
                    onChange={(e) => setRecibo({ ...recibo, recibiDe: e.target.value })}
                    placeholder="Nombre y apellido / empresa"
                    className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm"
                  />
                </label>
                <label className="space-y-1 text-xs font-medium text-slate-700">
                  <span>Cédula / RIF de quien paga</span>
                  <input
                    type="text"
                    value={recibo.cedulaPagador}
                    onChange={(e) => setRecibo({ ...recibo, cedulaPagador: e.target.value })}
                    placeholder="V-12345678"
                    className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm tabular-nums"
                  />
                </label>
                <label className="space-y-1 text-xs font-medium text-slate-700">
                  <span>A favor de (quien recibe)</span>
                  <input
                    type="text"
                    value={recibo.aFavorDe}
                    onChange={(e) => setRecibo({ ...recibo, aFavorDe: e.target.value })}
                    placeholder="Nombre del beneficiario / propietario"
                    className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm"
                  />
                </label>
                <label className="space-y-1 text-xs font-medium text-slate-700">
                  <span>Cédula / RIF de quien recibe</span>
                  <input
                    type="text"
                    value={recibo.cedulaReceptor}
                    onChange={(e) => setRecibo({ ...recibo, cedulaReceptor: e.target.value })}
                    placeholder="V-87654321"
                    className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm tabular-nums"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <label className="space-y-1 text-xs font-medium text-slate-700">
                  <span>Monto USD (opcional)</span>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={recibo.montoUsd}
                    onChange={(e) => setRecibo({ ...recibo, montoUsd: e.target.value })}
                    placeholder="150.00"
                    className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm tabular-nums"
                  />
                </label>
                <label className="space-y-1 text-xs font-medium text-slate-700">
                  <span>Tasa BCV (Bs./USD)</span>
                  <div className="flex gap-1.5">
                    <input
                      type="text"
                      inputMode="decimal"
                      value={recibo.tasaBcv}
                      onChange={(e) => setRecibo({ ...recibo, tasaBcv: e.target.value })}
                      placeholder={tasaBcv ? tasaBcv.toFixed(2) : '0.00'}
                      className="flex-1 min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm tabular-nums"
                    />
                    <button
                      type="button"
                      onClick={calcularBsDesdeUsd}
                      title="Calcular monto en Bolívares"
                      className="min-h-[44px] min-w-[44px] rounded-xl bg-blue-50 text-[#00277A] hover:bg-blue-100 flex items-center justify-center shrink-0"
                    >
                      <RefreshCw className="w-4 h-4" />
                    </button>
                  </div>
                </label>
                <label className="space-y-1 text-xs font-medium text-slate-700">
                  <span>Monto en Bs.</span>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={recibo.montoVes}
                    onChange={(e) => setRecibo({ ...recibo, montoVes: e.target.value })}
                    placeholder="0.00"
                    className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm tabular-nums"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="space-y-1 text-xs font-medium text-slate-700">
                  <span>Forma de pago</span>
                  <select
                    value={recibo.metodoPago}
                    onChange={(e) => setRecibo({ ...recibo, metodoPago: e.target.value })}
                    className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm bg-white"
                  >
                    <option value="Pago Móvil">Pago Móvil</option>
                    <option value="Efectivo USD">Efectivo USD</option>
                    <option value="Transferencia Bancaria Bs.">Transferencia Bancaria Bs.</option>
                    <option value="Mixto (Efectivo + Pago Móvil)">Mixto (Efectivo + Pago Móvil)</option>
                    <option value="Zelle / Transferencia Internacional">Zelle / Transferencia Internacional</option>
                  </select>
                </label>
                <label className="space-y-1 text-xs font-medium text-slate-700">
                  <span>Referencia bancaria (opcional)</span>
                  <input
                    type="text"
                    value={recibo.referencia}
                    onChange={(e) => setRecibo({ ...recibo, referencia: e.target.value })}
                    placeholder="Ej. 00458921"
                    className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm tabular-nums"
                  />
                </label>
              </div>

              <label className="block space-y-1 text-xs font-medium text-slate-700">
                <span>Concepto del pago</span>
                <textarea
                  rows={2}
                  value={recibo.concepto}
                  onChange={(e) => setRecibo({ ...recibo, concepto: e.target.value })}
                  className="w-full p-3 rounded-xl border border-slate-300 text-sm"
                />
              </label>
            </div>
          )}

          {tipo === 'constancia_trabajo' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="space-y-1 text-xs font-medium text-slate-700">
                <span>Nombre de la empresa</span>
                <input
                  type="text"
                  value={constancia.empresa}
                  onChange={(e) => setConstancia({ ...constancia, empresa: e.target.value })}
                  placeholder="Inversiones Ejemplo, C.A."
                  className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm"
                />
              </label>
              <label className="space-y-1 text-xs font-medium text-slate-700">
                <span>RIF de la empresa</span>
                <input
                  type="text"
                  value={constancia.rifEmpresa}
                  onChange={(e) => setConstancia({ ...constancia, rifEmpresa: e.target.value })}
                  placeholder="J-12345678-9"
                  className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm tabular-nums"
                />
              </label>
              <label className="sm:col-span-2 space-y-1 text-xs font-medium text-slate-700">
                <span>Dirección fiscal o sucursal</span>
                <input
                  type="text"
                  value={constancia.direccionEmpresa}
                  onChange={(e) => setConstancia({ ...constancia, direccionEmpresa: e.target.value })}
                  placeholder="Av. Francisco de Miranda, Caracas"
                  className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm"
                />
              </label>
              <label className="space-y-1 text-xs font-medium text-slate-700">
                <span>Nombre del trabajador</span>
                <input
                  type="text"
                  value={constancia.trabajador}
                  onChange={(e) => setConstancia({ ...constancia, trabajador: e.target.value })}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm"
                />
              </label>
              <label className="space-y-1 text-xs font-medium text-slate-700">
                <span>Cédula del trabajador</span>
                <input
                  type="text"
                  value={constancia.cedulaTrabajador}
                  onChange={(e) => setConstancia({ ...constancia, cedulaTrabajador: e.target.value })}
                  placeholder="V-20123456"
                  className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm tabular-nums"
                />
              </label>
              <label className="space-y-1 text-xs font-medium text-slate-700">
                <span>Cargo</span>
                <input
                  type="text"
                  value={constancia.cargo}
                  onChange={(e) => setConstancia({ ...constancia, cargo: e.target.value })}
                  placeholder="Analista Administrativo"
                  className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm"
                />
              </label>
              <label className="space-y-1 text-xs font-medium text-slate-700">
                <span>Fecha de ingreso</span>
                <input
                  type="date"
                  value={constancia.fechaIngreso}
                  onChange={(e) => setConstancia({ ...constancia, fechaIngreso: e.target.value })}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm tabular-nums"
                />
              </label>
              <div className="space-y-1 text-xs font-medium text-slate-700">
                <span>Remuneración mensual</span>
                <div className="flex gap-2">
                  <select
                    value={constancia.monedaSalario}
                    onChange={(e) =>
                      setConstancia({ ...constancia, monedaSalario: e.target.value as 'USD' | 'Bs.' })
                    }
                    className="min-h-[44px] px-2.5 rounded-xl border border-slate-300 text-sm bg-white"
                  >
                    <option value="USD">USD</option>
                    <option value="Bs.">Bs.</option>
                  </select>
                  <input
                    type="text"
                    value={constancia.salarioMensual}
                    onChange={(e) => setConstancia({ ...constancia, salarioMensual: e.target.value })}
                    placeholder="450,00"
                    className="flex-1 min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm tabular-nums"
                  />
                </div>
              </div>
              <label className="space-y-1 text-xs font-medium text-slate-700">
                <span>Ciudad y fecha de emisión</span>
                <input
                  type="text"
                  value={constancia.ciudad}
                  onChange={(e) => setConstancia({ ...constancia, ciudad: e.target.value })}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm"
                />
              </label>
              <label className="space-y-1 text-xs font-medium text-slate-700">
                <span>Nombre de quien firma</span>
                <input
                  type="text"
                  value={constancia.firmanteNombre}
                  onChange={(e) => setConstancia({ ...constancia, firmanteNombre: e.target.value })}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm"
                />
              </label>
              <label className="space-y-1 text-xs font-medium text-slate-700">
                <span>Teléfono de verificación</span>
                <input
                  type="text"
                  value={constancia.telefonoContacto}
                  onChange={(e) => setConstancia({ ...constancia, telefonoContacto: e.target.value })}
                  placeholder="0212-0000000"
                  className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm tabular-nums"
                />
              </label>
            </div>
          )}

          {tipo === 'carta_renuncia' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="space-y-1 text-xs font-medium text-slate-700">
                <span>Ciudad</span>
                <input
                  type="text"
                  value={renuncia.ciudad}
                  onChange={(e) => setRenuncia({ ...renuncia, ciudad: e.target.value })}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm"
                />
              </label>
              <label className="space-y-1 text-xs font-medium text-slate-700">
                <span>Fecha de entrega</span>
                <input
                  type="date"
                  value={renuncia.fecha}
                  onChange={(e) => setRenuncia({ ...renuncia, fecha: e.target.value })}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm tabular-nums"
                />
              </label>
              <label className="space-y-1 text-xs font-medium text-slate-700">
                <span>Empresa</span>
                <input
                  type="text"
                  value={renuncia.empresa}
                  onChange={(e) => setRenuncia({ ...renuncia, empresa: e.target.value })}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm"
                />
              </label>
              <label className="space-y-1 text-xs font-medium text-slate-700">
                <span>Destinatario / Departamento</span>
                <input
                  type="text"
                  value={renuncia.destinatario}
                  onChange={(e) => setRenuncia({ ...renuncia, destinatario: e.target.value })}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm"
                />
              </label>
              <label className="space-y-1 text-xs font-medium text-slate-700">
                <span>Tu nombre completo</span>
                <input
                  type="text"
                  value={renuncia.trabajador}
                  onChange={(e) => setRenuncia({ ...renuncia, trabajador: e.target.value })}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm"
                />
              </label>
              <label className="space-y-1 text-xs font-medium text-slate-700">
                <span>Tu cédula</span>
                <input
                  type="text"
                  value={renuncia.cedulaTrabajador}
                  onChange={(e) => setRenuncia({ ...renuncia, cedulaTrabajador: e.target.value })}
                  placeholder="V-19123456"
                  className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm tabular-nums"
                />
              </label>
              <label className="space-y-1 text-xs font-medium text-slate-700">
                <span>Cargo actual</span>
                <input
                  type="text"
                  value={renuncia.cargo}
                  onChange={(e) => setRenuncia({ ...renuncia, cargo: e.target.value })}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm"
                />
              </label>
              <label className="space-y-1 text-xs font-medium text-slate-700">
                <span>Último día de labores</span>
                <input
                  type="date"
                  value={renuncia.ultimoDia}
                  onChange={(e) => setRenuncia({ ...renuncia, ultimoDia: e.target.value })}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm tabular-nums"
                />
              </label>
              <label className="sm:col-span-2 space-y-1 text-xs font-medium text-slate-700">
                <span>Nota adicional (opcional)</span>
                <textarea
                  rows={2}
                  value={renuncia.motivoBreve}
                  onChange={(e) => setRenuncia({ ...renuncia, motivoBreve: e.target.value })}
                  className="w-full p-3 rounded-xl border border-slate-300 text-sm"
                />
              </label>
            </div>
          )}

          {tipo === 'carta_residencia' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="space-y-1 text-xs font-medium text-slate-700">
                <span>Nombre completo del residente</span>
                <input
                  type="text"
                  value={residencia.nombreResidente}
                  onChange={(e) => setResidencia({ ...residencia, nombreResidente: e.target.value })}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm"
                />
              </label>
              <label className="space-y-1 text-xs font-medium text-slate-700">
                <span>Cédula</span>
                <input
                  type="text"
                  value={residencia.cedulaResidente}
                  onChange={(e) => setResidencia({ ...residencia, cedulaResidente: e.target.value })}
                  placeholder="V-16543210"
                  className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm tabular-nums"
                />
              </label>
              <label className="space-y-1 text-xs font-medium text-slate-700">
                <span>Estado</span>
                <input
                  type="text"
                  value={residencia.estado}
                  onChange={(e) => setResidencia({ ...residencia, estado: e.target.value })}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm"
                />
              </label>
              <label className="space-y-1 text-xs font-medium text-slate-700">
                <span>Municipio</span>
                <input
                  type="text"
                  value={residencia.municipio}
                  onChange={(e) => setResidencia({ ...residencia, municipio: e.target.value })}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm"
                />
              </label>
              <label className="space-y-1 text-xs font-medium text-slate-700">
                <span>Parroquia</span>
                <input
                  type="text"
                  value={residencia.parroquia}
                  onChange={(e) => setResidencia({ ...residencia, parroquia: e.target.value })}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm"
                />
              </label>
              <label className="space-y-1 text-xs font-medium text-slate-700">
                <span>Tiempo de residencia</span>
                <input
                  type="text"
                  value={residencia.tiempoResidencia}
                  onChange={(e) => setResidencia({ ...residencia, tiempoResidencia: e.target.value })}
                  placeholder="Ej. 5 años"
                  className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm"
                />
              </label>
              <label className="sm:col-span-2 space-y-1 text-xs font-medium text-slate-700">
                <span>Consejo Comunal o Junta de Condominio</span>
                <input
                  type="text"
                  value={residencia.consejoComunal}
                  onChange={(e) => setResidencia({ ...residencia, consejoComunal: e.target.value })}
                  placeholder="Ej. Consejo Comunal San Bernardino"
                  className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm"
                />
              </label>
              <label className="sm:col-span-2 space-y-1 text-xs font-medium text-slate-700">
                <span>Dirección exacta</span>
                <textarea
                  rows={2}
                  value={residencia.direccionExacta}
                  onChange={(e) => setResidencia({ ...residencia, direccionExacta: e.target.value })}
                  placeholder="Urbanización / Sector, calle, edificio o casa, piso/apartamento"
                  className="w-full p-3 rounded-xl border border-slate-300 text-sm"
                />
              </label>
            </div>
          )}

          {tipo === 'autorizacion_viaje' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="space-y-1 text-xs font-medium text-slate-700">
                <span>Nombre del padre/madre o representante</span>
                <input
                  type="text"
                  value={viaje.representanteNombre}
                  onChange={(e) => setViaje({ ...viaje, representanteNombre: e.target.value })}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm"
                />
              </label>
              <label className="space-y-1 text-xs font-medium text-slate-700">
                <span>Cédula del representante</span>
                <input
                  type="text"
                  value={viaje.representanteCedula}
                  onChange={(e) => setViaje({ ...viaje, representanteCedula: e.target.value })}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm tabular-nums"
                />
              </label>
              <label className="space-y-1 text-xs font-medium text-slate-700">
                <span>Parentesco</span>
                <select
                  value={viaje.parentesco}
                  onChange={(e) =>
                    setViaje({
                      ...viaje,
                      parentesco: e.target.value as DatosAutorizacionViaje['parentesco'],
                    })
                  }
                  className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm bg-white"
                >
                  <option value="Madre">Madre</option>
                  <option value="Padre">Padre</option>
                  <option value="Representante Legal">Representante Legal</option>
                </select>
              </label>
              <label className="space-y-1 text-xs font-medium text-slate-700">
                <span>Nombre completo del menor</span>
                <input
                  type="text"
                  value={viaje.menorNombre}
                  onChange={(e) => setViaje({ ...viaje, menorNombre: e.target.value })}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm"
                />
              </label>
              <label className="space-y-1 text-xs font-medium text-slate-700">
                <span>Fecha de nacimiento del menor</span>
                <input
                  type="date"
                  value={viaje.menorNacimiento}
                  onChange={(e) => setViaje({ ...viaje, menorNacimiento: e.target.value })}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm tabular-nums"
                />
              </label>
              <label className="space-y-1 text-xs font-medium text-slate-700">
                <span>Partida de nacimiento o cédula</span>
                <input
                  type="text"
                  value={viaje.menorDocumento}
                  onChange={(e) => setViaje({ ...viaje, menorDocumento: e.target.value })}
                  placeholder="Ej. Partida N° 123 / V-33123456"
                  className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm"
                />
              </label>
              <label className="space-y-1 text-xs font-medium text-slate-700">
                <span>Nombre del acompañante</span>
                <input
                  type="text"
                  value={viaje.acompananteNombre}
                  onChange={(e) => setViaje({ ...viaje, acompananteNombre: e.target.value })}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm"
                />
              </label>
              <label className="space-y-1 text-xs font-medium text-slate-700">
                <span>Cédula del acompañante</span>
                <input
                  type="text"
                  value={viaje.acompananteCedula}
                  onChange={(e) => setViaje({ ...viaje, acompananteCedula: e.target.value })}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm tabular-nums"
                />
              </label>
              <label className="sm:col-span-2 space-y-1 text-xs font-medium text-slate-700">
                <span>Ciudad / país de destino</span>
                <input
                  type="text"
                  value={viaje.destino}
                  onChange={(e) => setViaje({ ...viaje, destino: e.target.value })}
                  placeholder="Ej. Isla de Margarita, Estado Nueva Esparta"
                  className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm"
                />
              </label>
              <label className="space-y-1 text-xs font-medium text-slate-700">
                <span>Fecha de salida</span>
                <input
                  type="date"
                  value={viaje.fechaSalida}
                  onChange={(e) => setViaje({ ...viaje, fechaSalida: e.target.value })}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm tabular-nums"
                />
              </label>
              <label className="space-y-1 text-xs font-medium text-slate-700">
                <span>Fecha de retorno</span>
                <input
                  type="date"
                  value={viaje.fechaRetorno}
                  onChange={(e) => setViaje({ ...viaje, fechaRetorno: e.target.value })}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm tabular-nums"
                />
              </label>
            </div>
          )}

          {tipo === 'curriculum_vitae' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="space-y-1 text-xs font-medium text-slate-700">
                <span>Nombre completo</span>
                <input
                  type="text"
                  value={cv.nombreCompleto}
                  onChange={(e) => setCv({ ...cv, nombreCompleto: e.target.value })}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm"
                />
              </label>
              <label className="space-y-1 text-xs font-medium text-slate-700">
                <span>Título profesional o cargo objetivo</span>
                <input
                  type="text"
                  value={cv.tituloProfesional}
                  onChange={(e) => setCv({ ...cv, tituloProfesional: e.target.value })}
                  placeholder="Ej. Contador Público / Desarrollador Web"
                  className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm"
                />
              </label>
              <label className="space-y-1 text-xs font-medium text-slate-700">
                <span>Ciudad y Estado</span>
                <input
                  type="text"
                  value={cv.ciudadEstado}
                  onChange={(e) => setCv({ ...cv, ciudadEstado: e.target.value })}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm"
                />
              </label>
              <label className="space-y-1 text-xs font-medium text-slate-700">
                <span>Teléfono</span>
                <input
                  type="text"
                  value={cv.telefono}
                  onChange={(e) => setCv({ ...cv, telefono: e.target.value })}
                  placeholder="0414-1234567"
                  className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm tabular-nums"
                />
              </label>
              <label className="space-y-1 text-xs font-medium text-slate-700">
                <span>Correo electrónico</span>
                <input
                  type="email"
                  value={cv.correo}
                  onChange={(e) => setCv({ ...cv, correo: e.target.value })}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm"
                />
              </label>
              <label className="space-y-1 text-xs font-medium text-slate-700">
                <span>Cédula (opcional)</span>
                <input
                  type="text"
                  value={cv.cedulaOpcional}
                  onChange={(e) => setCv({ ...cv, cedulaOpcional: e.target.value })}
                  placeholder="Opcional"
                  className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm tabular-nums"
                />
              </label>
              <label className="sm:col-span-2 space-y-1 text-xs font-medium text-slate-700">
                <span>Perfil profesional (2–3 líneas)</span>
                <textarea
                  rows={2}
                  value={cv.resumenPerfil}
                  onChange={(e) => setCv({ ...cv, resumenPerfil: e.target.value })}
                  placeholder="Resumen breve de tu experiencia y especialidad..."
                  className="w-full p-3 rounded-xl border border-slate-300 text-sm"
                />
              </label>
              <label className="sm:col-span-2 space-y-1 text-xs font-medium text-slate-700">
                <span>Experiencia laboral (una línea por cargo/logro)</span>
                <textarea
                  rows={4}
                  value={cv.experiencia}
                  onChange={(e) => setCv({ ...cv, experiencia: e.target.value })}
                  placeholder="Analista de Operaciones · Empresa X (2023–2026) — Gestión de inventario y facturación."
                  className="w-full p-3 rounded-xl border border-slate-300 text-sm"
                />
              </label>
              <label className="sm:col-span-2 space-y-1 text-xs font-medium text-slate-700">
                <span>Formación académica</span>
                <textarea
                  rows={2}
                  value={cv.educacion}
                  onChange={(e) => setCv({ ...cv, educacion: e.target.value })}
                  placeholder="Licenciatura / TSU · Universidad · Año"
                  className="w-full p-3 rounded-xl border border-slate-300 text-sm"
                />
              </label>
              <label className="space-y-1 text-xs font-medium text-slate-700">
                <span>Habilidades y herramientas</span>
                <input
                  type="text"
                  value={cv.habilidades}
                  onChange={(e) => setCv({ ...cv, habilidades: e.target.value })}
                  placeholder="Excel, Saint, Profit Plus, Atención al Cliente"
                  className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm"
                />
              </label>
              <label className="space-y-1 text-xs font-medium text-slate-700">
                <span>Idiomas</span>
                <input
                  type="text"
                  value={cv.idiomas}
                  onChange={(e) => setCv({ ...cv, idiomas: e.target.value })}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm"
                />
              </label>
            </div>
          )}

          <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs text-slate-500">
              {descargado
                ? 'PDF descargado correctamente en tu dispositivo.'
                : 'Formato carta (8.5 × 11") listo para imprimir o compartir.'}
            </span>
            <button
              type="submit"
              className="min-h-[46px] px-5 py-2.5 rounded-xl bg-[#00277A] hover:bg-[#001d5c] text-white text-sm font-semibold inline-flex items-center gap-2 transition"
            >
              <FileDown className="w-4 h-4 text-[#F8D800]" />
              <span>Descargar PDF</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
