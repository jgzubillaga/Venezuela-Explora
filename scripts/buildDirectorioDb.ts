/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Script reproducible de construcción e ingesta por lotes del
 * Directorio Nacional de Servicios de Venezuela Explora (Fase 12).
 *
 * Fuentes abiertas reales procesadas:
 * 1. HOTOSM / OpenStreetMap Venezuela (ODbL): Salud, Educación, Seguridad, Organismos y Utilidad Pública.
 * 2. Venezuela Digital Observatory / NIC-VE (.gob.ve) (CC0 / MIT): Organismos Públicos y Servicios Públicos.
 * 3. Wikidata SPARQL (CC0): Universidades, Hospitales y Bibliotecas de Venezuela.
 */

import fs from 'fs';
import path from 'path';
import {
  ImportadorDirectorio,
  RegistroEntradaCrudo,
  limpiarCadena,
  normalizarTexto,
  parsearGeoJsonEstablecimientos,
  sanitizarUrl,
} from '../server/services/directorioImporter';
import {
  CategoriaDirectorioId,
  DirectorioDbFile,
  TipoGestion,
} from '../server/services/directorioTipos';
import { obtenerDetalleCodigoPostal } from '../server/services/postalService';

const SRC_DIR = '/tmp/ve_dir_sources';
const OUT_FILE = path.resolve(process.cwd(), 'server/data/directorio_nacional_db.json');

function inferirGestionPorNombre(nombre: string, operatorType?: string | null): TipoGestion {
  const op = normalizarTexto(operatorType);
  if (op === 'government' || op === 'public' || op === 'community') return 'publico';
  if (op === 'private' || op === 'religious' || op === 'ngo') return 'privado';

  const n = normalizarTexto(nombre);
  if (
    /\b(hospital universitario|hospital general|hospital central|hospital militar|hospital dr|ambulatorio|cdi|sri|cpt|ivss|ipostel|saime|seniat|intt|corpoelec|cantv|movilnet|hidro|alcaldia|gobernacion|ministerio|bomberos|proteccion civil|policia|pnb|cicpc|gnb|registro|notaria|escuela basica|escuela bolivariana|unidad educativa nacional|liceo bolivariano|liceo nacional|u e n|e b n|universidad central|universidad de los andes|universidad del zulia|universidad de carabobo|universidad de oriente|universidad simon bolivar|unefa|unexpo|upel|unesr|unellez|ucla|uneg|unet|ubv|unerg|unefm|uney|biblioteca publica|biblioteca nacional)\b/.test(
      n
    )
  ) {
    return 'publico';
  }
  if (
    /\b(clinica|policlinica|centro medico|farmatodo|locatel|farmahorro|saas|farmacia|fundacion|universidad catolica|ucab|ucat|unimet|universidad metropolitana|universidad monteavila|universidad santa maria|universidad jose antonio paez|universidad yacambu|universidad rafael belloso|urbe|colegio privado|laboratorio clinico)\b/.test(
      n
    )
  ) {
    return 'privado';
  }
  return 'desconocido';
}

function clasificarSalud(props: Record<string, any>): {
  categoria_id: CategoriaDirectorioId;
  subcategoria_id: string;
  tipo_gestion: TipoGestion;
} | null {
  const nombre = normalizarTexto(props.name_es || props.name || '');
  const amenity = String(props.amenity || '').toLowerCase().trim();
  const hc = String(props.healthcare || '').toLowerCase().trim();
  const gestion = inferirGestionPorNombre(props.name_es || props.name || '', props.operator_type);

  if (amenity.includes('pharmacy') || hc.includes('pharmacy') || /\b(farmacia|farmatodo|locatel|farmahorro|botica|drogueria|saas)\b/.test(nombre)) {
    return { categoria_id: 'salud', subcategoria_id: 'farmacia', tipo_gestion: gestion === 'desconocido' ? 'privado' : gestion };
  }
  if (/\bbanco de sangre\b/.test(nombre) || hc.includes('blood')) {
    return { categoria_id: 'salud', subcategoria_id: 'banco_sangre', tipo_gestion: gestion };
  }
  if (/\b(vacunacion|inmunizacion)\b/.test(nombre)) {
    return { categoria_id: 'salud', subcategoria_id: 'centro_vacunacion', tipo_gestion: gestion };
  }
  if (hc.includes('laboratory') || /\b(laboratorio|bioanalisis|patologia)\b/.test(nombre)) {
    return { categoria_id: 'salud', subcategoria_id: 'laboratorio', tipo_gestion: gestion };
  }
  if (amenity === 'dentist' || hc === 'dentist' || /\b(odontolog|dental|dentista)\b/.test(nombre)) {
    return { categoria_id: 'salud', subcategoria_id: 'centro_odontologico', tipo_gestion: gestion };
  }
  if (hc.includes('rehabilitation') || /\b(rehabilitacion|fisioterapia|sri|sala de rehabilitacion)\b/.test(nombre)) {
    return { categoria_id: 'salud', subcategoria_id: 'rehabilitacion', tipo_gestion: gestion };
  }
  if (/\b(cdi|centro de diagnostico|diagnostico integral|imagenologia|rayos x|resonancia)\b/.test(nombre)) {
    return { categoria_id: 'salud', subcategoria_id: 'centro_diagnostico', tipo_gestion: gestion };
  }
  if (/\b(ambulatorio|cpt|consultorio popular|modulo asistencial|medicatura|dispensario)\b/.test(nombre) || amenity === 'health_post') {
    return { categoria_id: 'salud', subcategoria_id: 'ambulatorio', tipo_gestion: gestion === 'desconocido' ? 'publico' : gestion };
  }
  if (/\b(maternidad|pediatrico|oncologico|cardiologico|psiquiatrico|oftalmologico|ortopedico|infantil|materno)\b/.test(nombre)) {
    return { categoria_id: 'salud', subcategoria_id: 'hospital_especializado', tipo_gestion: gestion };
  }
  if (amenity === 'hospital' || hc === 'hospital' || /\bhospital\b/.test(nombre)) {
    return { categoria_id: 'salud', subcategoria_id: 'hospital', tipo_gestion: gestion };
  }
  if (amenity === 'clinic' || hc === 'clinic' || /\b(clinica|policlinica|centro medico)\b/.test(nombre)) {
    return { categoria_id: 'salud', subcategoria_id: 'clinica', tipo_gestion: gestion };
  }
  if (amenity === 'doctors' || hc === 'doctor' || /\b(consultorio|medico|dr |dra )\b/.test(nombre)) {
    return { categoria_id: 'salud', subcategoria_id: 'consultorio', tipo_gestion: gestion };
  }
  return { categoria_id: 'salud', subcategoria_id: 'clinica', tipo_gestion: gestion };
}

function clasificarEducacion(props: Record<string, any>): {
  categoria_id: CategoriaDirectorioId;
  subcategoria_id: string;
  tipo_gestion: TipoGestion;
} | null {
  const nombre = normalizarTexto(props.name_es || props.name || '');
  const amenity = String(props.amenity || '').toLowerCase().trim();
  const gestion = inferirGestionPorNombre(props.name_es || props.name || '', props.operator_type);

  if (amenity === 'library' || /\bbiblioteca\b/.test(nombre)) {
    return { categoria_id: 'educacion', subcategoria_id: 'biblioteca', tipo_gestion: gestion };
  }
  if (/\b(iut|instituto universitario de tecnologia|instituto tecnologico|politecnico|tecnologico)\b/.test(nombre)) {
    return { categoria_id: 'educacion', subcategoria_id: 'instituto_tecnologico', tipo_gestion: gestion };
  }
  if (/\b(instituto universitario|colegio universitario)\b/.test(nombre)) {
    return { categoria_id: 'educacion', subcategoria_id: 'instituto_universitario', tipo_gestion: gestion };
  }
  if (amenity === 'university' || /\b(universidad|ucv|ucab|usb|ula|luz|unefa|unexpo|upel|unellez|ucla|uneg|unet|udo|unimet|urbe|ubv)\b/.test(nombre)) {
    return { categoria_id: 'educacion', subcategoria_id: 'universidad', tipo_gestion: gestion };
  }
  if (/\b(escuela tecnica|eti |eta |tecnica industrial|tecnica agropecuaria|tecnica comercial)\b/.test(nombre)) {
    return { categoria_id: 'educacion', subcategoria_id: 'escuela_tecnica', tipo_gestion: gestion };
  }
  if (/\b(inces|formacion profesional|capacitacion|academia|instituto de formacion)\b/.test(nombre) || amenity === 'college') {
    return { categoria_id: 'educacion', subcategoria_id: 'formacion_profesional', tipo_gestion: gestion };
  }
  if (amenity === 'kindergarten' || /\b(preescolar|maternal|simoncito|jardin de infancia|educacion inicial|cei |ceib )\b/.test(nombre)) {
    return { categoria_id: 'educacion', subcategoria_id: 'educacion_inicial', tipo_gestion: gestion };
  }
  if (/\b(liceo|bachillerato|ciclo diversificado|u e n|unidad educativa nacional)\b/.test(nombre)) {
    return { categoria_id: 'educacion', subcategoria_id: 'liceo', tipo_gestion: gestion };
  }
  if (amenity === 'school') {
    return { categoria_id: 'educacion', subcategoria_id: 'escuela', tipo_gestion: gestion };
  }
  return null;
}

function clasificarPoiPublico(props: Record<string, any>): {
  categoria_id: CategoriaDirectorioId;
  subcategoria_id: string;
  tipo_gestion: TipoGestion;
} | null {
  const amenity = String(props.amenity || '').toLowerCase().trim();
  const nombre = normalizarTexto(props.name_es || props.name || '');

  // Seguridad y emergencias
  if (amenity === 'fire_station' || /\bbombero/.test(nombre)) {
    return { categoria_id: 'seguridad', subcategoria_id: 'bomberos', tipo_gestion: 'publico' };
  }
  if (/\bproteccion civil\b/.test(nombre)) {
    return { categoria_id: 'seguridad', subcategoria_id: 'proteccion_civil', tipo_gestion: 'publico' };
  }
  if (/\bdefensa civil\b/.test(nombre)) {
    return { categoria_id: 'seguridad', subcategoria_id: 'defensa_civil', tipo_gestion: 'publico' };
  }
  if (/\b(ven 911|911|emergencia|rescate|ambulancia)\b/.test(nombre) && (amenity === 'police' || amenity === 'public_building' || amenity === 'social_facility')) {
    return { categoria_id: 'seguridad', subcategoria_id: 'emergencias', tipo_gestion: 'publico' };
  }
  if (amenity === 'police') {
    return { categoria_id: 'seguridad', subcategoria_id: 'policia', tipo_gestion: 'publico' };
  }

  // Bibliotecas (en POI)
  if (amenity === 'library') {
    return { categoria_id: 'educacion', subcategoria_id: 'biblioteca', tipo_gestion: inferirGestionPorNombre(nombre) };
  }

  // Organismos públicos
  if (amenity === 'townhall' || /\balcaldia\b/.test(nombre)) {
    return { categoria_id: 'organismos_publicos', subcategoria_id: 'alcaldia', tipo_gestion: 'publico' };
  }
  if (/\bgobernacion\b/.test(nombre) && (amenity === 'public_building' || amenity === 'townhall')) {
    return { categoria_id: 'organismos_publicos', subcategoria_id: 'gobernacion', tipo_gestion: 'publico' };
  }
  if (/\bsaime\b/.test(nombre)) {
    return { categoria_id: 'organismos_publicos', subcategoria_id: 'saime', tipo_gestion: 'publico' };
  }
  if (/\bseniat\b/.test(nombre)) {
    return { categoria_id: 'organismos_publicos', subcategoria_id: 'seniat', tipo_gestion: 'publico' };
  }
  if (/\bivss\b/.test(nombre) && amenity !== 'hospital') {
    return { categoria_id: 'organismos_publicos', subcategoria_id: 'ivss', tipo_gestion: 'publico' };
  }
  if (/\bintt\b/.test(nombre)) {
    return { categoria_id: 'organismos_publicos', subcategoria_id: 'intt', tipo_gestion: 'publico' };
  }
  if (/\b(registro civil|registro publico|registro principal|registro mercantil|saren)\b/.test(nombre)) {
    return { categoria_id: 'organismos_publicos', subcategoria_id: 'registro_publico', tipo_gestion: 'publico' };
  }
  if (/\bnotaria\b/.test(nombre)) {
    return { categoria_id: 'organismos_publicos', subcategoria_id: 'notaria', tipo_gestion: 'publico' };
  }
  if (amenity === 'courthouse' || amenity === 'public_building') {
    const esRegional = /\b(municipal|concejo|contraloria municipal|prefectura|jefatura civil)\b/.test(nombre);
    return {
      categoria_id: 'organismos_publicos',
      subcategoria_id: esRegional ? 'institucion_regional_municipal' : 'institucion_nacional',
      tipo_gestion: 'publico',
    };
  }

  // Servicios públicos
  if (/\b(corpoelec|cadafe|electricidad de|enelven|enelbar|seneca|energia electrica)\b/.test(nombre)) {
    return { categoria_id: 'servicios_publicos', subcategoria_id: 'energia_electrica', tipo_gestion: 'publico' };
  }
  if (/\b(hidrocapital|hidrocentro|hidrolago|hidrocaribe|hidroandes|hidrolara|hidrollanos|hidrofalcon|hidrobolivar|hidrosuroeste|hidropaez|aguas de)\b/.test(nombre)) {
    return { categoria_id: 'servicios_publicos', subcategoria_id: 'agua_potable', tipo_gestion: 'publico' };
  }
  if (/\b(pdvsa gas|gas comunal|tigasco|vengas|gas domestico)\b/.test(nombre)) {
    return { categoria_id: 'servicios_publicos', subcategoria_id: 'gas', tipo_gestion: 'publico' };
  }
  if (/\b(cantv|movilnet|movistar|digitel|conatel)\b/.test(nombre)) {
    const pub = /\b(cantv|movilnet|conatel)\b/.test(nombre);
    return { categoria_id: 'servicios_publicos', subcategoria_id: 'telecomunicaciones', tipo_gestion: pub ? 'publico' : 'privado' };
  }

  // Otros servicios de utilidad pública
  if (amenity === 'post_office') {
    const pub = /\bipostel\b/.test(nombre);
    return { categoria_id: 'otros_utilidad_publica', subcategoria_id: 'correos_postal', tipo_gestion: pub ? 'publico' : 'privado' };
  }
  if (amenity === 'bus_station' || amenity === 'ferry_terminal') {
    return { categoria_id: 'otros_utilidad_publica', subcategoria_id: 'transporte_publico', tipo_gestion: 'publico' };
  }
  if (amenity === 'community_centre' || amenity === 'social_facility') {
    return { categoria_id: 'otros_utilidad_publica', subcategoria_id: 'centro_comunitario', tipo_gestion: inferirGestionPorNombre(nombre) };
  }

  return null;
}

function clasificarDominioGobVe(org: string, domain: string): {
  categoria_id: CategoriaDirectorioId;
  subcategoria_id: string;
} {
  const txt = normalizarTexto(`${org} ${domain}`);
  if (/\b(bombero|bomberos)\b/.test(txt)) return { categoria_id: 'seguridad', subcategoria_id: 'bomberos' };
  if (/\b(proteccion civil|pcivil)\b/.test(txt)) return { categoria_id: 'seguridad', subcategoria_id: 'proteccion_civil' };
  if (/\b(funvisis|inameh|gestion de riesgo|sismolog)\b/.test(txt)) return { categoria_id: 'seguridad', subcategoria_id: 'gestion_riesgos' };
  if (/\b(policia|cicpc|pnb|poli|seguridad ciudadana)\b/.test(txt)) return { categoria_id: 'seguridad', subcategoria_id: 'policia' };
  if (/\b(hospital|salud|sanidad|ivss|farmapatria|mpps|corposalud|insalud)\b/.test(txt) && !/\bivss\.gob\.ve\b/.test(domain)) {
    return { categoria_id: 'salud', subcategoria_id: /\bhospital\b/.test(txt) ? 'hospital' : 'ambulatorio' };
  }
  if (/\b(universidad|opsu|mppeu|iut|upt|biblioteca|educacion|inces|fundayacucho)\b/.test(txt)) {
    if (/\bbiblioteca\b/.test(txt)) return { categoria_id: 'educacion', subcategoria_id: 'biblioteca' };
    if (/\b(iut|upt|tecnolog)\b/.test(txt)) return { categoria_id: 'educacion', subcategoria_id: 'instituto_tecnologico' };
    if (/\binces\b/.test(txt)) return { categoria_id: 'educacion', subcategoria_id: 'formacion_profesional' };
    return { categoria_id: 'educacion', subcategoria_id: 'universidad' };
  }
  if (/\b(corpoelec|electric|energi)\b/.test(txt)) return { categoria_id: 'servicios_publicos', subcategoria_id: 'energia_electrica' };
  if (/\b(hidro|aguas de|acueducto|hidrologica)\b/.test(txt)) return { categoria_id: 'servicios_publicos', subcategoria_id: 'agua_potable' };
  if (/\b(gas|gascomunal|pdvsagas)\b/.test(txt)) return { categoria_id: 'servicios_publicos', subcategoria_id: 'gas' };
  if (/\b(cantv|movilnet|conatel|telecom|abae|cnti)\b/.test(txt)) return { categoria_id: 'servicios_publicos', subcategoria_id: 'telecomunicaciones' };
  if (/\b(atencion al ciudadano|defensoria)\b/.test(txt)) return { categoria_id: 'servicios_publicos', subcategoria_id: 'atencion_ciudadano' };
  if (/\b(metro|ferrocarril|ife|conviasa|inea|inac|transporte|fontur|sitssa|transbarca|transmiranda|bus)\b/.test(txt)) {
    return { categoria_id: 'otros_utilidad_publica', subcategoria_id: 'transporte_publico' };
  }
  if (/\bipostel\b/.test(txt)) return { categoria_id: 'otros_utilidad_publica', subcategoria_id: 'correos_postal' };
  if (/\b(alcaldia|alcaldiade)\b/.test(txt)) return { categoria_id: 'organismos_publicos', subcategoria_id: 'alcaldia' };
  if (/\b(gobernacion|gob)\b/.test(normalizarTexto(org))) return { categoria_id: 'organismos_publicos', subcategoria_id: 'gobernacion' };
  if (/\bsaime\b/.test(txt)) return { categoria_id: 'organismos_publicos', subcategoria_id: 'saime' };
  if (/\bseniat\b/.test(txt)) return { categoria_id: 'organismos_publicos', subcategoria_id: 'seniat' };
  if (/\bivss\b/.test(txt)) return { categoria_id: 'organismos_publicos', subcategoria_id: 'ivss' };
  if (/\bintt\b/.test(txt)) return { categoria_id: 'organismos_publicos', subcategoria_id: 'intt' };
  if (/\b(saren|registro|notaria)\b/.test(txt)) {
    return { categoria_id: 'organismos_publicos', subcategoria_id: /\bnotaria\b/.test(txt) ? 'notaria' : 'registro_publico' };
  }
  if (/\b(contraloria municipal|concejo municipal|consejo legislativo|cleb|clem|clez|instituto municipal|servicio municipal|catastro|sedemat|sebat|sumat|semat|samat)\b/.test(txt)) {
    return { categoria_id: 'organismos_publicos', subcategoria_id: 'institucion_regional_municipal' };
  }
  return { categoria_id: 'organismos_publicos', subcategoria_id: 'institucion_nacional' };
}

async function main() {
  console.log('=== Iniciando construcción del Directorio Nacional de Servicios (Fase 12) ===');
  const importador = new ImportadorDirectorio();
  let descartadosSinNombre = 0;

  // 1. HOTOSM Salud
  const healthGeo = JSON.parse(fs.readFileSync(path.join(SRC_DIR, 'health_facilities.geojson'), 'utf8'));
  const healthSinNombre = healthGeo.features.filter((f: any) => !limpiarCadena(f?.properties?.name_es || f?.properties?.name)).length;
  descartadosSinNombre += healthSinNombre;
  const entradasSalud = parsearGeoJsonEstablecimientos(healthGeo, 'hotosm_openstreetmap', clasificarSalud);
  const rSalud = importador.importarLote(entradasSalud);
  console.log('1. HOTOSM Salud:', rSalud, 'sin nombre omitidos:', healthSinNombre);

  // 2. HOTOSM Educación
  const eduGeo = JSON.parse(fs.readFileSync(path.join(SRC_DIR, 'education_facilities.geojson'), 'utf8'));
  const eduSinNombre = eduGeo.features.filter((f: any) => !limpiarCadena(f?.properties?.name_es || f?.properties?.name)).length;
  descartadosSinNombre += eduSinNombre;
  const entradasEdu = parsearGeoJsonEstablecimientos(eduGeo, 'hotosm_openstreetmap', clasificarEducacion);
  const rEdu = importador.importarLote(entradasEdu);
  console.log('2. HOTOSM Educación:', rEdu, 'sin nombre omitidos:', eduSinNombre);

  // 3. HOTOSM Puntos de Interés Públicos (Seguridad, Organismos, Servicios Públicos, Bibliotecas, Transporte, Postales)
  const poiGeo = JSON.parse(fs.readFileSync(path.join(SRC_DIR, 'points_of_interest.geojson'), 'utf8'));
  const entradasPoi = parsearGeoJsonEstablecimientos(poiGeo, 'hotosm_openstreetmap', clasificarPoiPublico);
  const rPoi = importador.importarLote(entradasPoi);
  console.log('3. HOTOSM POI Públicos:', rPoi);

  // 4. Wikidata SPARQL (Universidades, Hospitales, Bibliotecas con sitios web oficiales y coordenadas)
  let rWiki = {
    procesados: 0,
    incorporados: 0,
    actualizados_por_duplicado: 0,
    duplicados_omitidos: 0,
    descartados_invalidos: 0,
    errores: [] as string[],
  };
  const wikiPath = path.join(SRC_DIR, 'wikidata_ve.json');
  if (fs.existsSync(wikiPath)) {
    const wikiRaw = JSON.parse(fs.readFileSync(wikiPath, 'utf8'));
    const bindings = wikiRaw?.results?.bindings || [];
    const entradasWiki: RegistroEntradaCrudo[] = [];

    for (const row of bindings) {
      const nombre = limpiarCadena(row.itemLabel?.value);
      if (!nombre || /^Q\d+$/.test(nombre)) continue;

      const tipo = normalizarTexto(row.tipoLabel?.value);
      let categoria_id: CategoriaDirectorioId = 'educacion';
      let subcategoria_id = 'universidad';
      if (tipo.includes('hospital')) {
        categoria_id = 'salud';
        subcategoria_id = 'hospital';
      } else if (tipo.includes('biblioteca') || tipo.includes('library')) {
        categoria_id = 'educacion';
        subcategoria_id = 'biblioteca';
      }

      let lat: number | null = null;
      let lng: number | null = null;
      const coordVal = row.coord?.value || '';
      const m = coordVal.match(/Point\(([-\d.]+)\s+([-\d.]+)\)/);
      if (m) {
        lng = Number(m[1]);
        lat = Number(m[2]);
      }

      const adminTxt = limpiarCadena(row.adminLabel?.value);
      entradasWiki.push({
        id_externo: row.item?.value || null,
        nombre,
        categoria_id,
        subcategoria_id,
        ciudad_localidad: adminTxt,
        estado_texto: adminTxt,
        municipio_texto: adminTxt,
        latitud: lat,
        longitud: lng,
        pagina_web: sanitizarUrl(row.website?.value),
        tipo_gestion: inferirGestionPorNombre(nombre),
        estado_operativo: 'no_verificado',
        fuente_id: 'wikidata_cc0',
        url_procedencia: row.item?.value || 'https://www.wikidata.org/',
        fecha_obtencion: '2026-11-24',
      });
    }

    rWiki = importador.importarLote(entradasWiki);
    console.log('4. Wikidata CC0:', rWiki);
  }

  // 5. Venezuela Digital Observatory (.gob.ve WHOIS + estado en línea)
  const whoisRaw = JSON.parse(fs.readFileSync(path.join(SRC_DIR, 'whois_gobve.json'), 'utf8'));
  const statusRaw = JSON.parse(fs.readFileSync(path.join(SRC_DIR, 'status_gobve.json'), 'utf8'));
  const statusMap = new Map<string, any>();
  for (const s of statusRaw.domains || []) {
    if (s.domain) statusMap.set(s.domain.toLowerCase(), s);
  }

  const entradasGob: RegistroEntradaCrudo[] = [];
  for (const d of whoisRaw.domains || []) {
    const domain = limpiarCadena(d.domain)?.toLowerCase();
    const org = limpiarCadena(d.org);
    if (!domain || !org || org.length < 3) continue;
    // Excluir registros genéricos de prueba o sin nombre institucional claro
    if (/^(redacted|n\/a|none|prueba|test)$/i.test(org)) continue;

    const st = statusMap.get(domain);
    const isOnline = st?.status === 'online';
    // Priorizar portales en línea o entes clave (alcaldías, gobernaciones, servicios, ministerios, hospitales, universidades)
    const clasif = clasificarDominioGobVe(org, domain);
    const esEntePrioritario =
      isOnline ||
      ['alcaldia', 'gobernacion', 'saime', 'seniat', 'ivss', 'intt', 'bomberos', 'proteccion_civil', 'energia_electrica', 'agua_potable', 'gas', 'telecomunicaciones', 'universidad', 'hospital'].includes(
        clasif.subcategoria_id
      );
    if (!esEntePrioritario) continue;

    // Cruzar código postal del WHOIS (campo city en NIC-VE suele ser el código postal de 4 dígitos)
    // directamente con nuestra base postal de Fase 11 (IPOSTEL / MadGeoTools)
    let estado_id: string | null = null;
    let estado_texto: string | null = null;
    let municipio_texto: string | null = null;
    let ciudad_localidad: string | null = null;
    let codigo_postal: string | null = null;

    const cityRaw = limpiarCadena(d.city);
    if (cityRaw && /^\d{4}$/.test(cityRaw)) {
      codigo_postal = cityRaw;
      const detalleCp = obtenerDetalleCodigoPostal(cityRaw);
      if (detalleCp) {
        estado_id = detalleCp.estado_id;
        estado_texto = detalleCp.estado_nombre;
        municipio_texto = detalleCp.municipios[0] || null;
        ciudad_localidad = detalleCp.ciudades[0] || null;
      }
    } else if (cityRaw && !/^\d+$/.test(cityRaw)) {
      ciudad_localidad = cityRaw;
      estado_texto = cityRaw;
      municipio_texto = cityRaw;
    }

    entradasGob.push({
      id_externo: domain,
      nombre: org,
      categoria_id: clasif.categoria_id,
      subcategoria_id: clasif.subcategoria_id,
      descripcion: isOnline
        ? `Organismo público con portal oficial activo (${domain}) registrado en NIC-VE.`
        : `Organismo público registrado en NIC-VE (${domain}). Portal web reportado sin respuesta al último monitoreo.`,
      estado_id,
      estado_texto,
      municipio_texto,
      ciudad_localidad,
      codigo_postal,
      pagina_web: `https://${domain}`,
      tipo_gestion: 'publico',
      estado_operativo: isOnline ? 'confirmado' : 'reportado',
      fuente_id: 'venezuela_digital_observatory',
      url_procedencia: 'https://github.com/ggangix/venezuela-digital-observatory',
      fecha_obtencion: '2026-11-24',
      fecha_ultima_verificacion: isOnline ? (st?.checkedAt?.slice(0, 10) || '2026-11-24') : null,
    });
  }

  const rGob = importador.importarLote(entradasGob);
  console.log('5. Venezuela Digital Observatory (.gob.ve):', rGob);

  const todos = importador.obtenerRegistros();
  const totalGeorref = todos.filter((e) => e.latitud !== null && e.longitud !== null).length;
  const totalIncompletos = todos.filter((e) => (e.campos_incompletos?.length || 0) > 0).length;
  const entidadesConDatos = new Set(todos.map((e) => e.estado_id).filter(Boolean)).size;
  const duplicadosDetectados =
    rSalud.actualizados_por_duplicado +
    rSalud.duplicados_omitidos +
    rEdu.actualizados_por_duplicado +
    rEdu.duplicados_omitidos +
    rPoi.actualizados_por_duplicado +
    rPoi.duplicados_omitidos +
    rWiki.actualizados_por_duplicado +
    rWiki.duplicados_omitidos +
    rGob.actualizados_por_duplicado +
    rGob.duplicados_omitidos;
  const duplicadosFusionados =
    rSalud.actualizados_por_duplicado +
    rEdu.actualizados_por_duplicado +
    rPoi.actualizados_por_duplicado +
    rWiki.actualizados_por_duplicado +
    rGob.actualizados_por_duplicado;

  const dbFile: DirectorioDbFile = {
    meta: {
      version: '12.0.0',
      generado_en: new Date().toISOString(),
      total_registros: todos.length,
      total_georreferenciados: totalGeorref,
      total_incompletos: totalIncompletos,
      duplicados_detectados: duplicadosDetectados,
      duplicados_fusionados: duplicadosFusionados,
      registros_descartados_sin_nombre: descartadosSinNombre,
      entidades_con_datos: entidadesConDatos,
    },
    establecimientos: todos,
  };

  fs.mkdirSync(path.dirname(OUT_FILE), { recursive: true });
  fs.writeFileSync(OUT_FILE, JSON.stringify(dbFile), 'utf8');

  const sizeMb = (fs.statSync(OUT_FILE).size / (1024 * 1024)).toFixed(2);
  console.log('=== Base generada exitosamente ===');
  console.log('Archivo:', OUT_FILE, `(${sizeMb} MB)`);
  console.log('Meta:', dbFile.meta);

  // Resumen por categoría y estado
  const porCat: Record<string, number> = {};
  const porEst: Record<string, number> = {};
  for (const e of todos) {
    porCat[e.categoria_id] = (porCat[e.categoria_id] || 0) + 1;
    const keyEst = e.estado_id || 'pendiente_revision';
    porEst[keyEst] = (porEst[keyEst] || 0) + 1;
  }
  console.log('Por categoría:', porCat);
  console.log('Por estado:', Object.entries(porEst).sort((a, b) => b[1] - a[1]));
}

main().catch((err) => {
  console.error('Error construyendo directorio:', err);
  process.exit(1);
});
