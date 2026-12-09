import React, { useState, useEffect } from 'react';
import { ServicioPreparadoCard } from '../../components/ServicioPreparadoCard';
import { Newspaper, ExternalLink, Calendar, Filter, Globe } from 'lucide-react';

export const NoticiasView: React.FC = () => {
  const [categoria, setCategoria] = useState<string>('Todas');
  const [estadoProveedor, setEstadoProveedor] = useState<{
    configurado: boolean;
    mensaje: string;
    estado: string;
  }>({
    configurado: false,
    mensaje: 'Servicio preparado para conexión oficial.',
    estado: 'sin_configurar',
  });

  const categorias = ['Todas', 'Economía', 'Nacional', 'Regiones', 'Tecnología', 'Cultura'];

  useEffect(() => {
    fetch('/api/el-renglon/noticias')
      .then((r) => r.json())
      .then((data) => {
        setEstadoProveedor({
          configurado: data.estado === 'disponible',
          mensaje: data.mensaje,
          estado: data.estado,
        });
      })
      .catch(() => {});
  }, []);

  return (
    <div className="space-y-6">
      {/* Encabezado del Área D */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-3 border-b border-slate-200">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-[#00277A] uppercase tracking-wider mb-1">
            <span className="w-2 h-2 rounded-full bg-[#C80010]"></span>
            <span>Área D · Actualidad Venezolana</span>
          </div>
          <h1 className="font-marmelad text-3xl font-bold text-[#00277A]">
            Noticias y Titulares Nacionales
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Monitoreo plural de titulares de prensa y medios nacionales con enlaces directos a las publicaciones originales.
          </p>
        </div>
      </div>

      {/* Selector de Categorías */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-2 scrollbar-none">
        {categorias.map((cat) => (
          <button
            key={cat}
            onClick={() => setCategoria(cat)}
            className={`px-4 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition ${
              categoria === cat
                ? 'bg-[#00277A] text-white shadow-xs'
                : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Tarjeta de Servicio Preparado para El Renglón */}
      <div className="max-w-4xl mx-auto space-y-6">
        <ServicioPreparadoCard
          nombreServicio="Agregador de Noticias y Titulares Venezolanos"
          descripcion="Este módulo integra la recopilación automática de titulares de medios venezolanos a través de la API oficial de El Renglón, presentando la fuente emisora y enlazando a la noticia original para salvaguardar los derechos de autor y la pluralidad informativa."
          proveedorOficial="El Renglón (Oficial)"
          variableRequerida="EL_RENGLON_API_KEY"
          estado={estadoProveedor.estado as any}
          especificaciones={[
            { etiqueta: 'Endpoint del Adaptador', valor: 'GET /api/el-renglon/noticias' },
            { etiqueta: 'Categorías soportadas', valor: 'Economía, Nacional, Regiones, Tecnología, Cultura' },
            { etiqueta: 'Política de enlaces', valor: 'Redirección a la publicación original del medio' },
            { etiqueta: 'Filtrado y pluralidad', valor: 'Múltiples cabeceras de prensa venezolana' },
          ]}
        />
      </div>
    </div>
  );
};
