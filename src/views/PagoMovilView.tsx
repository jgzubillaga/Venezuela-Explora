import React, { useEffect, useMemo, useRef, useState } from 'react';
import QRCode from 'qrcode';
import {
  AMANO_BTN_PRIMARY,
  AMANO_BTN_SECONDARY,
  AMANO_CARD_CLASS,
  AMANO_INPUT_CLASS,
  AMANO_SUBCARD_CLASS,
  EmptyState,
  PageHeader,
  SegmentedTabs,
} from '../components/ui/DesignSystem';
import {
  IconBanca,
  IconBuscar,
  IconCargando,
  IconCerrar,
  IconCheck,
  IconCompartir,
  IconCopiar,
  IconDescargar,
  IconEliminar,
  IconMas,
  IconPagoMovil,
  IconPerfil,
  IconQr,
  IconTelefono,
} from '../components/brand/AManoIcons';
import { mostrarToast } from '../components/ui/ToastProvider';
import { BANCOS_VENEZUELA, PREFIJOS_MOVILES_VE } from '../data/bancosVenezuelaData';
import { obtenerTasasOffline, guardarTasasOffline } from '../services/favoritosService';

interface PerfilPagoMovil {
  id: string;
  alias: string;
  categoria: 'propia' | 'contacto';
  codigoBanco: string;
  tipoDoc: 'V' | 'E' | 'J' | 'G';
  cedula: string;
  prefijo: string;
  telefono: string;
}

const STORAGE_KEY = 'vx_pagomovil_perfiles_v1';

function leerPerfiles(): PerfilPagoMovil[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function guardarPerfiles(items: PerfilPagoMovil[]) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  } catch {
    // ignorar cuota excedida
  }
}

export const PagoMovilView: React.FC = () => {
  const [tab, setTab] = useState<'billetera' | 'bancos'>('billetera');
  const [perfiles, setPerfiles] = useState<PerfilPagoMovil[]>(() => leerPerfiles());
  const [perfilActivoId, setPerfilActivoId] = useState<string | null>(() => {
    const iniciales = leerPerfiles();
    return iniciales[0]?.id ?? null;
  });

  const [alias, setAlias] = useState('Mi Pago Móvil Principal');
  const [categoria, setCategoria] = useState<'propia' | 'contacto'>('propia');
  const [codigoBanco, setCodigoBanco] = useState('0102');
  const [tipoDoc, setTipoDoc] = useState<'V' | 'E' | 'J' | 'G'>('V');
  const [cedula, setCedula] = useState('');
  const [prefijo, setPrefijo] = useState('0414');
  const [telefono, setTelefono] = useState('');

  const [montoUsd, setMontoUsd] = useState('');
  const [montoVesManual, setMontoVesManual] = useState('');
  const [tasaBcv, setTasaBcv] = useState<number>(() => obtenerTasasOffline()?.usdBcv || 0);
  const [fechaBcv, setFechaBcv] = useState<string>(() => obtenerTasasOffline()?.fechaActualizacion || '');
  const [cargandoTasa, setCargandoTasa] = useState(false);

  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const inputAliasRef = useRef<HTMLInputElement>(null);
  const [copiadoKey, setCopiadoKey] = useState<string | null>(null);
  const [busquedaPerfil, setBusquedaPerfil] = useState('');
  const [filtroCatPerfil, setFiltroCatPerfil] = useState<'todas' | 'propia' | 'contacto'>('todas');
  const [busquedaBanco, setBusquedaBanco] = useState('');
  const [filtroTipoBanco, setFiltroTipoBanco] = useState<'Todos' | 'Público' | 'Privado'>('Todos');

  const cargarTasaBcv = async () => {
    setCargandoTasa(true);
    try {
      const res = await fetch('/api/servicios/bcv');
      if (res.ok) {
        const data = await res.json();
        const usd = Number(data?.tasas?.USD?.tasa_bs ?? data?.tasas?.USD ?? 0);
        const eur = Number(data?.tasas?.EUR?.tasa_bs ?? data?.tasas?.EUR ?? 0);
        if (usd > 0) {
          setTasaBcv(usd);
          const fecha = data?.fecha_efectiva || new Date().toLocaleDateString('es-VE');
          setFechaBcv(fecha);
          const prev = obtenerTasasOffline();
          guardarTasasOffline({
            usdBcv: usd,
            eurBcv: eur || prev?.eurBcv || 0,
            usdtP2p: prev?.usdtP2p || 0,
            fechaActualizacion: fecha,
            fuenteBcv: data?.fuente || 'BCV',
          });
        }
      }
    } catch {
      // mantiene caché offline
    } finally {
      setCargandoTasa(false);
    }
  };

  useEffect(() => {
    cargarTasaBcv();
  }, []);

  const datosActivos = useMemo(() => {
    const encontrado = perfiles.find((p) => p.id === perfilActivoId);
    if (encontrado) return encontrado;
    return {
      id: 'borrador',
      alias: alias.trim() || 'Pago Móvil',
      categoria,
      codigoBanco,
      tipoDoc,
      cedula: cedula.replace(/\D/g, ''),
      prefijo,
      telefono: telefono.replace(/\D/g, '').slice(0, 7),
    };
  }, [perfiles, perfilActivoId, alias, categoria, codigoBanco, tipoDoc, cedula, prefijo, telefono]);

  const bancoActivo = useMemo(
    () => BANCOS_VENEZUELA.find((b) => b.codigo === datosActivos.codigoBanco) || BANCOS_VENEZUELA[0],
    [datosActivos.codigoBanco]
  );

  const montoBsCalculado = useMemo(() => {
    const usdNum = parseFloat(montoUsd.replace(',', '.'));
    if (!Number.isNaN(usdNum) && usdNum > 0 && tasaBcv > 0) {
      return Number((usdNum * tasaBcv).toFixed(2));
    }
    const vesNum = parseFloat(montoVesManual.replace(',', '.'));
    if (!Number.isNaN(vesNum) && vesNum > 0) {
      return Number(vesNum.toFixed(2));
    }
    return 0;
  }, [montoUsd, montoVesManual, tasaBcv]);

  const telefonoCompleto = `${datosActivos.prefijo}${datosActivos.telefono}`;
  const documentoCompleto = datosActivos.cedula ? `${datosActivos.tipoDoc}-${datosActivos.cedula}` : '';
  const datosValidos = datosActivos.cedula.length >= 5 && datosActivos.telefono.length === 7;

  const textoCompartir = useMemo(() => {
    const lineas = [
      `Datos Pago Móvil — ${datosActivos.alias}`,
      `Banco: ${bancoActivo.codigo} · ${bancoActivo.nombreCorto}`,
      `Cédula/RIF: ${documentoCompleto || 'Por completar'}`,
      `Teléfono: ${datosActivos.prefijo}-${datosActivos.telefono || '0000000'}`,
    ];
    if (montoBsCalculado > 0) {
      const usdNum = parseFloat(montoUsd.replace(',', '.'));
      lineas.push(
        `Monto: Bs. ${montoBsCalculado.toLocaleString('es-VE', {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        })}${
          !Number.isNaN(usdNum) && usdNum > 0 && tasaBcv > 0
            ? ` (Ref. $${usdNum.toFixed(2)} a tasa BCV Bs. ${tasaBcv.toFixed(2)})`
            : ''
        }`
      );
    }
    return lineas.join('\n');
  }, [datosActivos, bancoActivo, documentoCompleto, montoBsCalculado, montoUsd, tasaBcv]);

  useEffect(() => {
    if (!datosValidos) {
      setQrDataUrl('');
      return;
    }
    let activo = true;
    QRCode.toDataURL(textoCompartir, {
      width: 240,
      margin: 2,
      color: { dark: '#173F46', light: '#FFFFFF' },
    })
      .then((url) => {
        if (activo) setQrDataUrl(url);
      })
      .catch(() => {
        if (activo) setQrDataUrl('');
      });
    return () => {
      activo = false;
    };
  }, [textoCompartir, datosValidos]);

  const copiar = async (clave: string, valor: string) => {
    try {
      await navigator.clipboard.writeText(valor);
      setCopiadoKey(clave);
      setTimeout(() => setCopiadoKey(null), 1800);
      mostrarToast('Copiado al portapapeles');
    } catch {
      // ignorar
    }
  };

  const handleGuardarPerfil = (e: React.FormEvent) => {
    e.preventDefault();
    const cedLimpia = cedula.replace(/\D/g, '');
    const telLimpio = telefono.replace(/\D/g, '').slice(0, 7);
    if (cedLimpia.length < 5 || telLimpio.length !== 7) return;

    const nuevo: PerfilPagoMovil = {
      id: `pm-${Date.now()}`,
      alias: alias.trim() || `${bancoActivo.nombreCorto} ${tipoDoc}-${cedLimpia}`,
      categoria,
      codigoBanco,
      tipoDoc,
      cedula: cedLimpia,
      prefijo,
      telefono: telLimpio,
    };
    const actualizados = [nuevo, ...perfiles];
    setPerfiles(actualizados);
    guardarPerfiles(actualizados);
    setPerfilActivoId(nuevo.id);
    mostrarToast(`Cuenta «${nuevo.alias}» guardada`);
  };

  const handleEliminarPerfil = (id: string) => {
    const idx = perfiles.findIndex((p) => p.id === id);
    const eliminado = idx >= 0 ? perfiles[idx] : null;
    if (!eliminado) return;
    const restantes = perfiles.filter((p) => p.id !== id);
    setPerfiles(restantes);
    guardarPerfiles(restantes);
    if (perfilActivoId === id) {
      setPerfilActivoId(restantes[0]?.id ?? null);
    }
    mostrarToast({
      mensaje: `Cuenta «${eliminado.alias}» eliminada`,
      tipo: 'alerta',
      deshacer: () => {
        setPerfiles((prev) => {
          if (prev.some((p) => p.id === eliminado.id)) return prev;
          const copia = [...prev];
          copia.splice(Math.min(idx, copia.length), 0, eliminado);
          guardarPerfiles(copia);
          return copia;
        });
        setPerfilActivoId(eliminado.id);
        mostrarToast('Cuenta restaurada');
      },
    });
  };

  const handleCargarEnFormulario = (p: PerfilPagoMovil) => {
    setPerfilActivoId(p.id);
    setAlias(p.alias);
    setCategoria(p.categoria);
    setCodigoBanco(p.codigoBanco);
    setTipoDoc(p.tipoDoc);
    setCedula(p.cedula);
    setPrefijo(p.prefijo);
    setTelefono(p.telefono);
  };

  const perfilesFiltrados = useMemo(() => {
    const q = busquedaPerfil.toLowerCase().trim();
    return perfiles.filter((p) => {
      if (filtroCatPerfil !== 'todas' && p.categoria !== filtroCatPerfil) return false;
      if (!q) return true;
      const b = BANCOS_VENEZUELA.find((x) => x.codigo === p.codigoBanco);
      return (
        p.alias.toLowerCase().includes(q) ||
        p.codigoBanco.includes(q) ||
        p.cedula.includes(q) ||
        `${p.prefijo}${p.telefono}`.includes(q) ||
        (b?.nombreCorto.toLowerCase().includes(q) ?? false)
      );
    });
  }, [perfiles, busquedaPerfil, filtroCatPerfil]);

  const bancosFiltrados = useMemo(() => {
    const q = busquedaBanco.toLowerCase().trim();
    return BANCOS_VENEZUELA.filter((b) => {
      if (filtroTipoBanco !== 'Todos' && b.tipo !== filtroTipoBanco) return false;
      if (!q) return true;
      return (
        b.codigo.includes(q) ||
        b.nombre.toLowerCase().includes(q) ||
        b.nombreCorto.toLowerCase().includes(q) ||
        (b.smsPagoMovil && b.smsPagoMovil.includes(q))
      );
    });
  }, [busquedaBanco, filtroTipoBanco]);

  return (
    <div className="space-y-5 max-w-6xl mx-auto">
      <PageHeader
        titulo="Billetera de Pago Móvil y Códigos Bancarios"
        descripcion="Guarda tus cuentas y contactos frecuentes en tu dispositivo, genera QR y texto listo para WhatsApp con conversión BCV, y consulta los códigos SUDEBAN."
        herramientaId="fin-pagomovil"
      />

      <SegmentedTabs
        ariaLabel="Secciones de Pago Móvil"
        activeId={tab}
        onChange={setTab}
        items={[
          { id: 'billetera', label: 'Mi Billetera y QR', icono: IconPagoMovil },
          {
            id: 'bancos',
            label: 'Códigos Bancarios SUDEBAN',
            icono: IconBanca,
            badge: BANCOS_VENEZUELA.length,
          },
        ]}
      />

      {tab === 'billetera' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-7 space-y-4">
            {perfiles.length === 0 ? (
              <EmptyState
                compacto
                icono={IconQr}
                variante="crear"
                titulo="Aún no tienes cuentas Pago Móvil guardadas"
                descripcion="Registra tu primera cuenta o contacto frecuente abajo para generar tu código QR y compartir datos por WhatsApp en un toque."
                etiquetaAccion="Agregar primera cuenta"
                onAccion={() => {
                  inputAliasRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                  inputAliasRef.current?.focus();
                  inputAliasRef.current?.select();
                }}
              />
            ) : (
              <section className={`${AMANO_CARD_CLASS} p-4 space-y-3`}>
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-sm font-black text-[#263B2B] dark:text-[#F5F1E5]">
                    Cuentas y contactos guardados ({perfiles.length})
                  </h2>
                  <button
                    type="button"
                    onClick={() => {
                      setPerfilActivoId(null);
                      setAlias('Nueva Cuenta');
                      setCedula('');
                      setTelefono('');
                      inputAliasRef.current?.focus();
                    }}
                    className={`${AMANO_BTN_SECONDARY} !min-h-[36px] !px-2.5 !py-1 !text-xs`}
                  >
                    <IconMas className="w-3.5 h-3.5" />
                    <span>Nuevo</span>
                  </button>
                </div>

                <div className="flex flex-col sm:flex-row gap-2 items-stretch sm:items-center">
                  <div className="relative flex-1">
                    <IconBuscar className="w-4 h-4 text-[#5C6E5F] dark:text-[#A3B09A] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="search"
                      value={busquedaPerfil}
                      onChange={(e) => setBusquedaPerfil(e.target.value)}
                      placeholder="Filtrar por alias, banco, cédula o teléfono..."
                      className={`${AMANO_INPUT_CLASS} !min-h-[40px] !pl-9 !pr-8`}
                    />
                    {busquedaPerfil && (
                      <button
                        type="button"
                        onClick={() => setBusquedaPerfil('')}
                        aria-label="Limpiar búsqueda de cuentas"
                        className="absolute right-1.5 top-1/2 -translate-y-1/2 w-6 h-6 rounded-md flex items-center justify-center text-[#5C6E5F] dark:text-[#A3B09A]"
                      >
                        <IconCerrar className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                  <SegmentedTabs
                    ariaLabel="Tipo de cuenta"
                    activeId={filtroCatPerfil}
                    onChange={setFiltroCatPerfil}
                    items={[
                      { id: 'todas', label: 'Todas' },
                      { id: 'propia', label: 'Propias' },
                      { id: 'contacto', label: 'Contactos' },
                    ]}
                  />
                </div>

                {perfilesFiltrados.length === 0 ? (
                  <EmptyState
                    compacto
                    icono={IconBuscar}
                    variante="buscar"
                    titulo="Sin cuentas con ese filtro"
                    descripcion="Prueba con otro nombre, código bancario o cambia el filtro de tipo."
                    etiquetaAccion="Ver todas las cuentas"
                    onAccion={() => {
                      setBusquedaPerfil('');
                      setFiltroCatPerfil('todas');
                    }}
                  />
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {perfilesFiltrados.map((p) => {
                      const b = BANCOS_VENEZUELA.find((x) => x.codigo === p.codigoBanco);
                      const activo = perfilActivoId === p.id;
                      return (
                        <div
                          key={p.id}
                          className={`p-3 rounded-xl border transition flex items-center justify-between gap-2 ${
                            activo
                              ? 'border-[#173F46] dark:border-[#B7C77A] bg-[#173F46]/10 dark:bg-[#B7C77A]/15'
                              : 'border-[#E2DDD0] dark:border-[#2F4736] hover:border-[#718653] dark:hover:border-[#B7C77A] bg-[#F5F1E5] dark:bg-[#111B14]'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => handleCargarEnFormulario(p)}
                            className="text-left min-w-0 flex-1"
                          >
                            <div className="text-xs font-black text-[#263B2B] dark:text-[#F5F1E5] truncate">
                              {p.alias}
                            </div>
                            <div className="text-[11px] text-[#5C6E5F] dark:text-[#A3B09A] truncate tabular-nums mt-0.5">
                              {p.codigoBanco} {b?.nombreCorto} · {p.tipoDoc}-{p.cedula}
                            </div>
                            <div className="text-[11px] text-[#5C6E5F] dark:text-[#A3B09A] tabular-nums">
                              {p.prefijo}-{p.telefono} · {p.categoria === 'propia' ? 'Cuenta propia' : 'Contacto'}
                            </div>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleEliminarPerfil(p.id)}
                            className="min-h-[36px] min-w-[36px] rounded-lg text-[#5C6E5F] dark:text-[#A3B09A] hover:text-[#9E3B33] dark:hover:text-[#EB8B83] hover:bg-[#9E3B33]/10 flex items-center justify-center shrink-0 transition"
                            aria-label={`Eliminar ${p.alias}`}
                          >
                            <IconEliminar className="w-4 h-4" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            )}

            <form
              onSubmit={handleGuardarPerfil}
              className={`${AMANO_CARD_CLASS} p-4 sm:p-5 space-y-4`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-black text-[#263B2B] dark:text-[#F5F1E5]">
                  {perfilActivoId ? 'Editar o crear nuevo perfil' : 'Configurar datos de Pago Móvil'}
                </h2>
                <span className="text-xs text-[#5C6E5F] dark:text-[#A3B09A]">
                  Almacenamiento 100% local en tu equipo
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="space-y-1 text-xs font-bold text-[#3E5343] dark:text-[#D7D2C2]">
                  <span>Nombre o alias</span>
                  <input
                    ref={inputAliasRef}
                    type="text"
                    value={alias}
                    onChange={(e) => {
                      setPerfilActivoId(null);
                      setAlias(e.target.value);
                    }}
                    placeholder="Ej. Mi Banesco / Condominio / Bodega"
                    className={AMANO_INPUT_CLASS}
                  />
                </label>

                <label className="space-y-1 text-xs font-bold text-[#3E5343] dark:text-[#D7D2C2]">
                  <span>Tipo de perfil</span>
                  <select
                    value={categoria}
                    onChange={(e) => {
                      setPerfilActivoId(null);
                      setCategoria(e.target.value as 'propia' | 'contacto');
                    }}
                    className={AMANO_INPUT_CLASS}
                  >
                    <option value="propia">Cuenta propia (para cobrar)</option>
                    <option value="contacto">Contacto o comercio frecuente</option>
                  </select>
                </label>
              </div>

              <label className="block space-y-1 text-xs font-bold text-[#3E5343] dark:text-[#D7D2C2]">
                <span>Banco (Código SUDEBAN)</span>
                <select
                  value={codigoBanco}
                  onChange={(e) => {
                    setPerfilActivoId(null);
                    setCodigoBanco(e.target.value);
                  }}
                  className={`${AMANO_INPUT_CLASS} tabular-nums`}
                >
                  {BANCOS_VENEZUELA.map((b) => (
                    <option key={b.codigo} value={b.codigo}>
                      {b.codigo} — {b.nombreCorto}
                    </option>
                  ))}
                </select>
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1 text-xs font-bold text-[#3E5343] dark:text-[#D7D2C2]">
                  <span>Cédula o RIF</span>
                  <div className="flex gap-2">
                    <select
                      value={tipoDoc}
                      onChange={(e) => {
                        setPerfilActivoId(null);
                        setTipoDoc(e.target.value as 'V' | 'E' | 'J' | 'G');
                      }}
                      className={`${AMANO_INPUT_CLASS} !w-20 font-bold`}
                      aria-label="Tipo de documento"
                    >
                      <option value="V">V</option>
                      <option value="E">E</option>
                      <option value="J">J</option>
                      <option value="G">G</option>
                    </select>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={cedula}
                      onChange={(e) => {
                        setPerfilActivoId(null);
                        setCedula(e.target.value.replace(/\D/g, '').slice(0, 10));
                      }}
                      placeholder="Ej. 18456789"
                      className={`${AMANO_INPUT_CLASS} flex-1 tabular-nums`}
                    />
                  </div>
                </div>

                <div className="space-y-1 text-xs font-bold text-[#3E5343] dark:text-[#D7D2C2]">
                  <span>Teléfono afiliado</span>
                  <div className="flex gap-2">
                    <select
                      value={prefijo}
                      onChange={(e) => {
                        setPerfilActivoId(null);
                        setPrefijo(e.target.value);
                      }}
                      className={`${AMANO_INPUT_CLASS} !w-24 font-bold tabular-nums`}
                      aria-label="Prefijo móvil"
                    >
                      {PREFIJOS_MOVILES_VE.map((p) => (
                        <option key={p.prefijo} value={p.prefijo}>
                          {p.prefijo}
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={telefono}
                      onChange={(e) => {
                        setPerfilActivoId(null);
                        setTelefono(e.target.value.replace(/\D/g, '').slice(0, 7));
                      }}
                      placeholder="1234567"
                      className={`${AMANO_INPUT_CLASS} flex-1 tabular-nums`}
                    />
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-[#E2DDD0] dark:border-[#2F4736] space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-bold text-[#3E5343] dark:text-[#D7D2C2]">
                    Monto opcional a cobrar (se incluye en el QR y WhatsApp)
                  </span>
                  <button
                    type="button"
                    onClick={cargarTasaBcv}
                    disabled={cargandoTasa}
                    className="text-[#173F46] dark:text-[#9FD0D6] hover:underline inline-flex items-center gap-1 font-bold tabular-nums"
                  >
                    <IconCargando className={`w-3.5 h-3.5 ${cargandoTasa ? 'animate-spin' : ''}`} />
                    <span>
                      {tasaBcv > 0
                        ? `BCV: Bs. ${tasaBcv.toFixed(2)}/USD${fechaBcv ? ` (${fechaBcv})` : ''}`
                        : 'Actualizar BCV'}
                    </span>
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="space-y-1 text-xs font-bold text-[#5C6E5F] dark:text-[#A3B09A]">
                    <span>Monto en USD (convierte a Bs. BCV)</span>
                    <input
                      type="text"
                      inputMode="decimal"
                      value={montoUsd}
                      onChange={(e) => {
                        setMontoUsd(e.target.value);
                        if (e.target.value) setMontoVesManual('');
                      }}
                      placeholder="Ej. 15.00"
                      className={`${AMANO_INPUT_CLASS} tabular-nums`}
                    />
                  </label>

                  <label className="space-y-1 text-xs font-bold text-[#5C6E5F] dark:text-[#A3B09A]">
                    <span>O monto directo en Bolívares (Bs.)</span>
                    <input
                      type="text"
                      inputMode="decimal"
                      value={montoVesManual}
                      onChange={(e) => {
                        setMontoVesManual(e.target.value);
                        if (e.target.value) setMontoUsd('');
                      }}
                      placeholder="Ej. 1250.50"
                      className={`${AMANO_INPUT_CLASS} tabular-nums`}
                    />
                  </label>
                </div>
              </div>

              <div className="flex flex-wrap gap-2 pt-1">
                <button type="submit" disabled={!datosValidos} className={AMANO_BTN_PRIMARY}>
                  <IconMas className="w-4 h-4 amano-icon-on-accent" />
                  <span>Guardar en mi billetera local</span>
                </button>
              </div>
            </form>
          </div>

          <div className="lg:col-span-5">
            <section className={`${AMANO_CARD_CLASS} p-5 space-y-4`}>
              <div className="flex items-start justify-between gap-2 pb-3 border-b border-[#E2DDD0] dark:border-[#2F4736]">
                <div>
                  <p className="text-xs text-[#5C6E5F] dark:text-[#A3B09A]">Tarjeta lista para compartir</p>
                  <h3 className="text-lg font-black text-[#173F46] dark:text-[#B7C77A]">
                    {datosActivos.alias}
                  </h3>
                </div>
                <IconPerfil className="w-5 h-5 text-[#5C6E5F] dark:text-[#A3B09A] shrink-0" />
              </div>

              <div className="divide-y divide-[#E2DDD0] dark:divide-[#2F4736] text-sm">
                <div className="py-2.5 flex items-center justify-between gap-2">
                  <div>
                    <div className="text-[11px] text-[#5C6E5F] dark:text-[#A3B09A]">Banco</div>
                    <div className="font-bold text-[#263B2B] dark:text-[#F5F1E5] tabular-nums">
                      {bancoActivo.codigo} · {bancoActivo.nombreCorto}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => copiar('banco', bancoActivo.codigo)}
                    className={`${AMANO_BTN_SECONDARY} !min-h-[36px] !px-2.5 !py-1 !text-xs`}
                  >
                    {copiadoKey === 'banco' ? (
                      <IconCheck className="w-3.5 h-3.5 text-[#556B3A] dark:text-[#B7C77A]" />
                    ) : (
                      <IconCopiar className="w-3.5 h-3.5" />
                    )}
                    <span>Código</span>
                  </button>
                </div>

                <div className="py-2.5 flex items-center justify-between gap-2">
                  <div>
                    <div className="text-[11px] text-[#5C6E5F] dark:text-[#A3B09A]">Cédula / RIF</div>
                    <div className="font-bold text-[#263B2B] dark:text-[#F5F1E5] tabular-nums">
                      {documentoCompleto || 'Ingresa cédula o RIF'}
                    </div>
                  </div>
                  {datosActivos.cedula && (
                    <button
                      type="button"
                      onClick={() => copiar('cedula', datosActivos.cedula)}
                      className={`${AMANO_BTN_SECONDARY} !min-h-[36px] !px-2.5 !py-1 !text-xs`}
                    >
                      {copiadoKey === 'cedula' ? (
                        <IconCheck className="w-3.5 h-3.5 text-[#556B3A] dark:text-[#B7C77A]" />
                      ) : (
                        <IconCopiar className="w-3.5 h-3.5" />
                      )}
                      <span>Copiar</span>
                    </button>
                  )}
                </div>

                <div className="py-2.5 flex items-center justify-between gap-2">
                  <div>
                    <div className="text-[11px] text-[#5C6E5F] dark:text-[#A3B09A]">Teléfono</div>
                    <div className="font-bold text-[#263B2B] dark:text-[#F5F1E5] tabular-nums">
                      {datosActivos.telefono ? `${datosActivos.prefijo}-${datosActivos.telefono}` : 'Ingresa 7 dígitos'}
                    </div>
                  </div>
                  {datosActivos.telefono.length === 7 && (
                    <button
                      type="button"
                      onClick={() => copiar('telefono', telefonoCompleto)}
                      className={`${AMANO_BTN_SECONDARY} !min-h-[36px] !px-2.5 !py-1 !text-xs`}
                    >
                      {copiadoKey === 'telefono' ? (
                        <IconCheck className="w-3.5 h-3.5 text-[#556B3A] dark:text-[#B7C77A]" />
                      ) : (
                        <IconCopiar className="w-3.5 h-3.5" />
                      )}
                      <span>Copiar</span>
                    </button>
                  )}
                </div>

                {montoBsCalculado > 0 && (
                  <div className="py-2.5 flex items-center justify-between gap-2">
                    <div>
                      <div className="text-[11px] text-[#5C6E5F] dark:text-[#A3B09A]">
                        Monto exacto en Bolívares
                      </div>
                      <div className="font-black text-[#173F46] dark:text-[#B7C77A] text-base tabular-nums">
                        Bs.{' '}
                        {montoBsCalculado.toLocaleString('es-VE', {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => copiar('monto', montoBsCalculado.toFixed(2))}
                      className={`${AMANO_BTN_SECONDARY} !min-h-[36px] !px-2.5 !py-1 !text-xs`}
                    >
                      {copiadoKey === 'monto' ? (
                        <IconCheck className="w-3.5 h-3.5 text-[#556B3A] dark:text-[#B7C77A]" />
                      ) : (
                        <IconCopiar className="w-3.5 h-3.5" />
                      )}
                      <span>Copiar</span>
                    </button>
                  </div>
                )}
              </div>

              <div className="pt-2 flex flex-col items-center justify-center text-center space-y-2.5">
                {qrDataUrl ? (
                  <>
                    <div className="p-3 bg-white rounded-2xl border border-[#E2DDD0] inline-block">
                      <img
                        src={qrDataUrl}
                        alt={`Código QR Pago Móvil ${datosActivos.alias}`}
                        className="w-44 h-44 object-contain"
                      />
                    </div>
                    <p className="text-[11px] text-[#5C6E5F] dark:text-[#A3B09A]">
                      Muestra este QR en caja o descárgalo para recibir pagos sin dictar datos.
                    </p>
                  </>
                ) : (
                  <div className={`${AMANO_SUBCARD_CLASS} w-full py-8 px-4 border-dashed text-xs text-[#5C6E5F] dark:text-[#A3B09A]`}>
                    Completa cédula (mín. 5 dígitos) y teléfono (7 dígitos) para generar el QR al instante.
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                <button
                  type="button"
                  disabled={!datosValidos}
                  onClick={() => copiar('todo', textoCompartir)}
                  className={AMANO_BTN_PRIMARY}
                >
                  {copiadoKey === 'todo' ? (
                    <IconCheck className="w-4 h-4 amano-icon-on-accent" />
                  ) : (
                    <IconCopiar className="w-4 h-4 amano-icon-on-accent" />
                  )}
                  <span>{copiadoKey === 'todo' ? 'Copiado' : 'Copiar resultado'}</span>
                </button>

                <a
                  href={datosValidos ? `https://wa.me/?text=${encodeURIComponent(textoCompartir)}` : undefined}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-disabled={!datosValidos}
                  className={`min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-black inline-flex items-center justify-center gap-2 transition ${
                    datosValidos
                      ? 'bg-[#556B3A] dark:bg-[#718653] hover:opacity-92 text-[#F5F1E5]'
                      : 'bg-[#F5F1E5] dark:bg-[#213326] text-[#5C6E5F] dark:text-[#A3B09A] pointer-events-none'
                  }`}
                >
                  <IconCompartir className={`w-4 h-4 ${datosValidos ? 'amano-icon-on-accent' : ''}`} />
                  <span>Enviar por WhatsApp</span>
                </a>
              </div>

              {qrDataUrl && (
                <a
                  href={qrDataUrl}
                  download={`QR_PagoMovil_${datosActivos.alias.replace(/\s+/g, '_')}.png`}
                  className={`${AMANO_BTN_SECONDARY} w-full`}
                >
                  <IconDescargar className="w-4 h-4" />
                  <span>Descargar imagen QR (PNG)</span>
                </a>
              )}
            </section>
          </div>
        </div>
      )}

      {tab === 'bancos' && (
        <section className={`${AMANO_CARD_CLASS} p-4 sm:p-5 space-y-4`}>
          <div className="flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between">
            <div className="relative flex-1 max-w-md">
              <IconBuscar className="w-4 h-4 text-[#5C6E5F] dark:text-[#A3B09A] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={busquedaBanco}
                onChange={(e) => setBusquedaBanco(e.target.value)}
                placeholder="Buscar por código (ej. 0134) o nombre del banco..."
                className={`${AMANO_INPUT_CLASS} !pl-9`}
              />
            </div>

            <SegmentedTabs
              ariaLabel="Tipo de entidad bancaria"
              activeId={filtroTipoBanco}
              onChange={setFiltroTipoBanco}
              items={[
                { id: 'Todos', label: 'Todos' },
                { id: 'Privado', label: 'Privado' },
                { id: 'Público', label: 'Público' },
              ]}
            />
          </div>

          <div className="divide-y divide-[#E2DDD0] dark:divide-[#2F4736]">
            {bancosFiltrados.map((b) => (
              <div
                key={b.codigo}
                className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="min-w-0 space-y-0.5">
                  <div className="flex items-baseline gap-2.5">
                    <span className="font-mono text-base font-black text-[#173F46] dark:text-[#B7C77A] tabular-nums">
                      {b.codigo}
                    </span>
                    <span className="text-sm font-black text-[#263B2B] dark:text-[#F5F1E5]">
                      {b.nombreCorto}
                    </span>
                    <span className="text-xs text-[#5C6E5F] dark:text-[#A3B09A]">· {b.tipo}</span>
                  </div>
                  <p className="text-xs text-[#5C6E5F] dark:text-[#A3B09A]">{b.nombre}</p>
                  {b.smsPagoMovil && (
                    <p className="text-xs text-[#3E5343] dark:text-[#D7D2C2] tabular-nums">
                      SMS Pago Móvil:{' '}
                      <strong className="text-[#263B2B] dark:text-[#F5F1E5]">{b.smsPagoMovil}</strong> ·{' '}
                      {b.formatoSms}
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => copiar(`cod-${b.codigo}`, b.codigo)}
                    className={`${AMANO_BTN_SECONDARY} !min-h-[40px] !px-3 !text-xs`}
                  >
                    {copiadoKey === `cod-${b.codigo}` ? (
                      <IconCheck className="w-3.5 h-3.5 text-[#556B3A] dark:text-[#B7C77A]" />
                    ) : (
                      <IconCopiar className="w-3.5 h-3.5" />
                    )}
                    <span>{copiadoKey === `cod-${b.codigo}` ? 'Copiado' : `Copiar ${b.codigo}`}</span>
                  </button>

                  <a
                    href={`tel:${b.telefonoAtencion.replace(/[^0-9+]/g, '')}`}
                    className="min-h-[40px] px-3 rounded-xl bg-[#173F46]/10 dark:bg-[#173F46]/35 hover:opacity-85 text-xs font-bold text-[#173F46] dark:text-[#9FD0D6] inline-flex items-center gap-1.5 tabular-nums transition"
                  >
                    <IconTelefono className="w-3.5 h-3.5" />
                    <span>{b.telefonoAtencion}</span>
                  </a>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
