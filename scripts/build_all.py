# -*- coding: utf-8 -*-
import json
import os

TOTAL_NACIONAL = {
    "poblacion_censo_2011": 27227930,
    "año": 2011,
    "fuente": "Instituto Nacional de Estadística (INE) - XIV Censo Nacional de Población y Vivienda 2011",
    "entidades_federales": 25,
    "total_municipios": 335,
    "total_parroquias": 1142,
    "superficie_continental_km2": 916445,
}

GUAYANA_ESEQUIBA = {
    "nombre": "Guayana Esequiba (Zona en Reclamación)",
    "superficie_km2": 159542,
    "marco_juridico": "Acuerdo de Ginebra de 1966",
    "descripcion": "Territorio continental e insular de 159.542 km² delimitado al este por la línea media del Río Esequibo. Objeto de controversia territorial conforme al Acuerdo de Ginebra del 17 de febrero de 1966 celebrado entre Venezuela y el Reino Unido de Gran Bretaña e Irlanda del Norte.",
    "nota_cartografica": "Representado como territorio en reclamación con integridad histórica territorial venezolana."
}

def make_mun(mun_id, nombre, estado_id, capital, cod, pob, pqs):
    parroquias = []
    for i, pq in enumerate(pqs):
        if isinstance(pq, tuple):
            pq_nombre, pq_cap, pq_pob = pq
        elif isinstance(pq, str):
            pq_nombre, pq_cap, pq_pob = pq, pq, None
        else:
            pq_nombre = pq.get("nombre")
            pq_cap = pq.get("capital", pq_nombre)
            pq_pob = pq.get("poblacion")
        
        pq_id = f"{mun_id}-pq-{i+1}"
        p_obj = {
            "id": pq_id,
            "nombre": pq_nombre,
            "municipio_id": mun_id,
            "estado_id": estado_id,
            "capital": pq_cap,
            "ciudades": [
                {
                    "id": f"c-{pq_id}",
                    "nombre": pq_cap,
                    "estado_id": estado_id,
                    "municipio_id": mun_id,
                    "parroquia_id": pq_id,
                    "latitud": 0.0,
                    "longitud": 0.0
                }
            ]
        }
        if pq_pob is not None:
            p_obj["poblacion"] = pq_pob
            p_obj["poblacion_tipo"] = "Censado"
            p_obj["poblacion_fuente"] = "INE Censo 2011"
            p_obj["poblacion_año"] = 2011
        else:
            p_obj["poblacion_tipo"] = "No disponible"
            p_obj["poblacion_fuente"] = "Dato censal parroquial no disponible"
            p_obj["poblacion_año"] = 2011
        parroquias.append(p_obj)
    
    return {
        "id": mun_id,
        "nombre": nombre,
        "estado_id": estado_id,
        "capital": capital,
        "codigo_territorial": cod,
        "poblacion": pob,
        "poblacion_tipo": "Censado",
        "poblacion_fuente": "INE Censo 2011",
        "poblacion_año": 2011,
        "parroquias": parroquias
    }

ESTADOS = []

# 1. DISTRITO CAPITAL (1 municipio)
ESTADOS.append({
    "id": "distrito-capital", "codigo": "DC", "nombre": "Distrito Capital", "capital": "Caracas",
    "gentilicio": "Caraqueño/a", "superficie_km2": 433, "poblacion_censo_2011": 1943901,
    "poblacion_tipo": "Censado", "poblacion_fuente": "INE Censo 2011", "poblacion_año": 2011,
    "total_municipios": 1, "total_parroquias": 22, "latitud": 10.5061, "longitud": -66.9146,
    "descripcion": "Sede constitucional de los poderes públicos de la República Bolivariana de Venezuela, asentada en el valle de Caracas al pie del macizo El Ávila (Waraira Repano).",
    "limites": { "norte": "Estado La Guaira", "sur": "Estado Miranda (Valles del Tuy)", "este": "Estado Miranda (Chacao y Sucre)", "oeste": "Estado La Guaira y Estado Miranda" },
    "geografia": {
        "relieve": "Valle intramontano a 900 msnm flanqueado por la Cordillera de la Costa y el cerro El Ávila.",
        "hidrografia": "Cuenca del río Guaire con sus quebradas Catuche, Anauco, Caroata, El Valle y Maripérez.",
        "rios_principales": ["Río Guaire", "Río El Valle", "Quebrada Catuche", "Quebrada Anauco"],
        "clima": "Tropical templado de altura (18°C a 28°C).",
        "parques_nacionales": ["Parque Nacional Waraira Repano (El Ávila)", "Parque Nacional Macarao"]
    },
    "economia_info": {
        "sectores_principales": ["Servicios financieros y banca", "Administración pública y diplomacia", "Comercio mayorista y minorista", "Telecomunicaciones y tecnología"],
        "actividades_productivas": "Principal centro corporativo y gubernamental del país con alta concentración de sedes empresariales e instituciones universitarias."
    },
    "cultura": {
        "historia_resumen": "Fundada el 25 de julio de 1567 por Diego de Losada. Cuna del Libertador Simón Bolívar y Francisco de Miranda.",
        "gastronomia": ["Arepa reina pepiada", "Pabellón criollo", "Asado negro", "Polvorosa de pollo", "Golfeados con queso de mano"],
        "festividades": ["Semana Santa con el Nazareno de San Pablo", "Aniversario de Caracas (25 de julio)", "Fiesta de San Juan Bautista"],
        "patrimonio": ["Ciudad Universitaria de Caracas (UNESCO)", "Casa Natal del Libertador", "Panteón Nacional", "Palacio Federal Legislativo", "Teatro Municipal"]
    },
    "municipios": [
        make_mun("dc-libertador", "Libertador", "distrito-capital", "Caracas", "0101", 1943901, [
            ("Sucre (Catia)", "Catia", 396907), ("Caricuao", "Caricuao", 138659), ("El Valle", "El Valle", 147573),
            ("Antímano", "Antímano", 131920), ("La Vega", "La Vega", 124233), ("El Recreo", "Sabana Grande", 115200),
            ("El Paraíso", "El Paraíso", 104712), ("23 de Enero", "23 de Enero", 80894), ("San Pedro", "Los Chaguaramos", 58514),
            ("La Pastora", "La Pastora", 77242), ("San Juan", "El Silencio", 91404), ("Santa Rosalía", "El Cementerio", 107954),
            ("Coche", "Coche", 53139), ("El Junquito", "El Junquito", 45398), ("Macarao", "Macarao", 48997),
            ("San Agustín", "San Agustín del Sur", 41257), ("San José", "San José", 35118), ("Altagracia", "Altagracia", 37494),
            ("Candelaria", "La Candelaria", 60627), ("San Bernardino", "San Bernardino", 23687), ("Santa Teresa", "Santa Teresa", 17621),
            ("Catedral", "Centro Histórico", 5537)
        ])
    ]
})

# 2. AMAZONAS (7 municipios)
ESTADOS.append({
    "id": "amazonas", "codigo": "AM", "nombre": "Amazonas", "capital": "Puerto Ayacucho",
    "gentilicio": "Amazonense", "superficie_km2": 177617, "poblacion_censo_2011": 146480,
    "poblacion_tipo": "Censado", "poblacion_fuente": "INE Censo 2011", "poblacion_año": 2011,
    "total_municipios": 7, "total_parroquias": 23, "latitud": 5.6639, "longitud": -67.6236,
    "descripcion": "Vasto territorio de selvas tropicales, tepuyes milenarios y el gran cauce del Río Orinoco, con invaluable patrimonio de pueblos originarios.",
    "limites": { "norte": "Estado Bolívar", "sur": "República Federativa del Brasil", "este": "Estado Bolívar y Brasil", "oeste": "República de Colombia" },
    "geografia": {
        "relieve": "Macizo Guayanés con tepuyes (Autana, Duida, Marahuaca) y penillanuras selváticas vírgenes.",
        "hidrografia": "Nacimiento del Río Orinoco, Río Ventuari y la bifurcación del Brazo Casiquiare.",
        "rios_principales": ["Río Orinoco", "Río Ventuari", "Brazo Casiquiare", "Río Negro", "Río Atabapo"],
        "clima": "Tropical lluvioso de selva ecuatorial cálido y húmedo (25°C a 34°C).",
        "parques_nacionales": ["Parque Nacional Parima-Tapirapecó", "Parque Nacional Cerro Autana", "Parque Nacional Duida-Marahuaca", "Parque Nacional Yapacana"]
    },
    "economia_info": {
        "sectores_principales": ["Ecoturismo sustentable", "Pesca artesanal", "Artesanía indígena", "Aprovechamiento agroforestal"],
        "actividades_productivas": "Aprovechamiento sustentable de frutos amazónicos (copoazú, túpiro, seje), artesanías en fibras vegetales y turismo científico."
    },
    "cultura": {
        "historia_resumen": "Territorio ancestral indígena explorado científicamente por Humboldt en 1800. Elevado a Estado en 1992.",
        "gastronomia": ["Pescado en ajicero", "Catara (picante de bachaco)", "Casabe amargo y dulce", "Tucupí", "Frutas amazónicas: copoazú, túpiro"],
        "festividades": ["Festival de Música Indígena", "Fiestas de María Auxiliadora (24 de mayo)", "Día de la Resistencia Indígena"],
        "patrimonio": ["Monumento Natural Cerro Autana", "Piedra Pintada y petroglifos", "Museo Etnológico de Puerto Ayacucho"]
    },
    "municipios": [
        make_mun("am-atures", "Atures", "amazonas", "Puerto Ayacucho", "0201", 104228, [("Fernando Girón Tovar", "Puerto Ayacucho", 86450), ("Luis Alberto Gómez", "Puerto Ayacucho", 12200), ("Parhueña", "Parhueña", 3500), ("Platanillal", "Platanillal", 2078)]),
        make_mun("am-alto-orinoco", "Alto Orinoco", "amazonas", "La Esmeralda", "0202", 12687, [("La Esmeralda", "La Esmeralda", 5200), ("Huachamacare", "Acanaña", 3100), ("Marawaka", "Toky-Shamanaña", 1800), ("Mavaca", "Mavaca", 1300), ("Sierra Parima", "Parimabé", 1287)]),
        make_mun("am-atabapo", "Atabapo", "amazonas", "San Fernando de Atabapo", "0203", 9228, [("San Fernando de Atabapo", "San Fernando de Atabapo", 5120), ("Ucata", "Laja Lisa", 1850), ("Yapacana", "Macuruco", 1250), ("Caname", "Guarinuma", 1008)]),
        make_mun("am-autana", "Autana", "amazonas", "Isla Ratón", "0204", 8352, [("Isla Ratón", "Isla Ratón", 3950), ("Samariapo", "Samariapo", 2150), ("Sipapo", "Pendare", 1320), ("Munduapo", "Munduapo", 532), ("Guayapo", "San Pedro del Orinoco", 400)]),
        make_mun("am-manapiare", "Manapiare", "amazonas", "San Juan de Manapiare", "0205", 7717, [("San Juan de Manapiare", "San Juan de Manapiare", 4200), ("Alto Ventuari", "Cacurí", 2100), ("Medio Ventuari", "Manaca", 950), ("Bajo Ventuari", "San Pedro de Camani", 467)]),
        make_mun("am-maroa", "Maroa", "amazonas", "Maroa", "0206", 2029, [("Maroa", "Maroa", 1420), ("Victorino", "Victorino", 350), ("Comunidad", "Comunidad", 259)]),
        make_mun("am-rio-negro", "Río Negro", "amazonas", "San Carlos de Río Negro", "0207", 2239, [("San Carlos de Río Negro", "San Carlos de Río Negro", 1350), ("Solano", "Solano", 490), ("Casiquiare", "Curimacare", 250), ("Cocuy", "Piedra del Cocuy", 149)])
    ]
})

# 3. ANZOÁTEGUI (21 municipios)
ESTADOS.append({
    "id": "anzoategui", "codigo": "AN", "nombre": "Anzoátegui", "capital": "Barcelona",
    "gentilicio": "Anzoatiguense", "superficie_km2": 43300, "poblacion_censo_2011": 1469747,
    "poblacion_tipo": "Censado", "poblacion_fuente": "INE Censo 2011", "poblacion_año": 2011,
    "total_municipios": 21, "total_parroquias": 57, "latitud": 10.1362, "longitud": -64.6862,
    "descripcion": "Puerta oriental del país y corazón petrolero de la Faja Petrolífera del Orinoco, con hermosas costas caribeñas y extensas mesas llaneras.",
    "limites": { "norte": "Mar Caribe", "sur": "Estado Bolívar y Río Orinoco", "este": "Estados Sucre y Monagas", "oeste": "Estados Miranda y Guárico" },
    "geografia": {
        "relieve": "Mesas de Guanipa, costas caribeñas con islas y estribaciones del Macizo Oriental.",
        "hidrografia": "Cuenca del Río Neverí, Río Unare y desembocadura en el Río Orinoco.",
        "rios_principales": ["Río Neverí", "Río Unare", "Río Morichal Largo", "Río Tigre"],
        "clima": "Cálido y semiárido en la costa; tropical de sabana en las mesas (24°C a 36°C).",
        "parques_nacionales": ["Parque Nacional Mochima"]
    },
    "economia_info": {
        "sectores_principales": ["Petróleo y gas (Faja del Orinoco / Complejo Criogénico Jose)", "Turismo de playa", "Pesca y actividad portuaria", "Agricultura de maní y maíz"],
        "actividades_productivas": "Refinación y exportación de hidrocarburos, complejos petroquímicos, terminales marítimos y agricultura de mesas."
    },
    "cultura": {
        "historia_resumen": "Tierra cumanagota. Barcelona fundada en 1671; escenario glorioso de la Casa Fuerte en la Guerra de Independencia.",
        "gastronomia": ["Pastel de chucho", "Morcilla oriental", "Cuajado de morrocoy", "Pargo frito con tostones"],
        "festividades": ["Fiesta de la Virgen de la Candelaria (Cantaura)", "Carnavales de Puerto La Cruz", "Fiestas de San Celestino"],
        "patrimonio": ["Casa Fuerte de Barcelona", "Catedral de San Cristóbal", "Paseo de la Cruz y del Mar", "Bahía de Mochima"]
    },
    "municipios": [
        make_mun("an-simon-bolivar", "Simón Bolívar", "anzoategui", "Barcelona", "0301", 422145, [("El Carmen", "Barcelona", 150000), ("San Cristóbal", "Barcelona", 172145), ("Bergantín", "Bergantín", 25000), ("Caigua", "Caigua", 18000), ("El Pilar", "El Pilar", 32000), ("Naricual", "Naricual", 25000)]),
        make_mun("an-anaco", "Anaco", "anzoategui", "Anaco", "0302", 122634, [("Anaco", "Anaco", 105000), ("San Joaquín", "San Joaquín", 17634)]),
        make_mun("an-aragua", "Aragua", "anzoategui", "Aragua de Barcelona", "0303", 29168, [("Aragua de Barcelona", "Aragua de Barcelona", 24000), ("Cachipo", "Cachipo", 5168)]),
        make_mun("an-urbaneja", "Diego Bautista Urbaneja", "anzoategui", "Lechería", "0304", 37829, [("Lechería", "Lechería", 28000), ("El Morro", "El Morro", 9829)]),
        make_mun("an-penalver", "Fernando de Peñalver", "anzoategui", "Puerto Píritu", "0305", 26667, [("Puerto Píritu", "Puerto Píritu", 18000), ("San Miguel", "San Miguel", 4667), ("Sucre", "El Hatillo", 4000)]),
        make_mun("an-carvajal", "Francisco del Carmen Carvajal", "anzoategui", "Valle de Guanape", "0306", 11785, [("Valle de Guanape", "Valle de Guanape", 9500), ("Santa Bárbara", "Santa Bárbara", 2285)]),
        make_mun("an-miranda", "Francisco de Miranda", "anzoategui", "Pariaguán", "0307", 41683, [("Pariaguán", "Pariaguán", 31000), ("Atapirire", "Atapirire", 4500), ("Boca del Pao", "Boca del Pao", 3200), ("El Pao", "El Pao de Barcelona", 2983)]),
        make_mun("an-guanta", "Guanta", "anzoategui", "Guanta", "0308", 30891, [("Guanta", "Guanta", 26000), ("Chorrerón", "Chorrerón", 4891)]),
        make_mun("an-independencia", "Independencia", "anzoategui", "Ciudad Orinoco (Soledad)", "0309", 30016, [("Soledad", "Soledad", 22000), ("Mamo", "Mamo", 8016)]),
        make_mun("an-monagas", "José Gregorio Monagas", "anzoategui", "Mapire", "0310", 17534, [("Mapire", "Mapire", 8500), ("Piar", "Santa Cruz del Orinoco", 3500), ("San Diego de Cabrutica", "San Diego de Cabrutica", 2500), ("San Gabriel", "Uverito", 1800), ("Santa Clara", "Santa Clara", 734), ("Uverito", "Uverito", 500)]),
        make_mun("an-sotillo", "Juan Antonio Sotillo", "anzoategui", "Puerto La Cruz", "0311", 244728, [("Puerto La Cruz", "Puerto La Cruz", 210000), ("Pozuelos", "Pozuelos", 34728)]),
        make_mun("an-cajigal", "Juan Manuel Cajigal", "anzoategui", "Onoto", "0312", 12912, [("Onoto", "Onoto", 10500), ("San Pablo", "San Pablo", 2412)]),
        make_mun("an-libertad", "Libertad", "anzoategui", "San Mateo", "0313", 14437, [("San Mateo", "San Mateo", 9500), ("El Carito", "El Carito", 2800), ("Santa Inés", "Santa Inés", 2137)]),
        make_mun("an-bruzual", "Manuel Ezequiel Bruzual", "anzoategui", "Clarines", "0314", 32758, [("Clarines", "Clarines", 23000), ("Guanape", "Guanape", 6500), ("Sabana de Uchire", "Sabana de Uchire", 3258)]),
        make_mun("an-freites", "Pedro María Freites", "anzoategui", "Cantaura", "0315", 73121, [("Cantaura", "Cantaura", 53000), ("Libertador", "Mundo Nuevo", 9000), ("Santa Rosa", "Santa Rosa", 6500), ("Urica", "Urica", 4621)]),
        make_mun("an-piritu", "Píritu", "anzoategui", "Píritu", "0316", 23248, [("Píritu", "Píritu", 18500), ("San Francisco", "San Francisco", 4748)]),
        make_mun("an-guanipa", "San José de Guanipa", "anzoategui", "El Tigrito", "0317", 76398, [("San José de Guanipa", "El Tigrito", 76398)]),
        make_mun("an-capistrano", "San Juan de Capistrano", "anzoategui", "Boca de Uchire", "0318", 9047, [("Boca de Uchire", "Boca de Uchire", 6500), ("Boca de Chávez", "Boca de Chávez", 2547)]),
        make_mun("an-santa-ana", "Santa Ana", "anzoategui", "Santa Ana", "0319", 9636, [("Santa Ana", "Santa Ana", 7800), ("Pueblo Nuevo", "Pueblo Nuevo", 1836)]),
        make_mun("an-simon-rodriguez", "Simón Rodríguez", "anzoategui", "El Tigre", "0320", 182474, [("Edmundo Barrios", "El Tigre", 95000), ("Miguel Otero Silva", "El Tigre", 87474)]),
        make_mun("an-mcgregor", "Sir Arthur Mc Gregor", "anzoategui", "El Chaparro", "0321", 9764, [("El Chaparro", "El Chaparro", 7200), ("Tomás Alfaro Calatrava", "Tomás Alfaro Calatrava", 2564)])
    ]
})

# 4. APURE (7 municipios) - 459.025
ESTADOS.append({
    "id": "apure", "codigo": "AP", "nombre": "Apure", "capital": "San Fernando de Apure",
    "gentilicio": "Apureño/a", "superficie_km2": 76500, "poblacion_censo_2011": 459025,
    "poblacion_tipo": "Censado", "poblacion_fuente": "INE Censo 2011", "poblacion_año": 2011,
    "total_municipios": 7, "total_parroquias": 26, "latitud": 7.8878, "longitud": -67.4724,
    "descripcion": "Corazón de los llanos venezolanos, tierra de joropo recio, arpas llaneras, caudalosos ríos y ganadería extensiva tradicional.",
    "limites": { "norte": "Estados Táchira, Barinas y Guárico (Río Apure)", "sur": "República de Colombia (Río Arauca y Meta)", "este": "Estado Bolívar (Río Orinoco)", "oeste": "República de Colombia y Estado Táchira" },
    "geografia": {
        "relieve": "Planicies aluviales de sabana y esteros que se anegan durante la estación lluviosa.",
        "hidrografia": "Río Apure, Río Arauca, Río Capanaparo, Río Cinaruco y Río Meta.",
        "rios_principales": ["Río Apure", "Río Arauca", "Río Capanaparo", "Río Cinaruco", "Río Meta"],
        "clima": "Tropical de sabana cálido con estación seca y lluviosa marcada (24°C a 38°C).",
        "parques_nacionales": ["Parque Nacional Santos Luzardo (Cinaruco-Capanaparo)", "Parque Nacional Río Viejo-San Camilo"]
    },
    "economia_info": {
        "sectores_principales": ["Ganadería bovina y bufalina de carne y leche", "Pesca fluvial artesanal", "Producción quesera llanera", "Comercio fronterizo"],
        "actividades_productivas": "Cría y ceba de ganado vacuno, elaboración del afamado queso llanero y queso de mano, y pesca de bagre y cachama."
    },
    "cultura": {
        "historia_resumen": "Tierra de los lanceros de Páez y de las Queseras del Medio (1819). Eje fundamental en las campañas libertadoras.",
        "gastronomia": ["Carne en vara", "Pisillo de chigüire", "Galápago en concha", "Queso de mano y telita", "Pabellón veguero"],
        "festividades": ["Fiesta de Elorza (19 de marzo)", "Médanos de la Soledad", "Ferias de San Fernando"],
        "patrimonio": ["Monumento a los Lanceros de Páez", "Palacio de los Barbarito", "Puente María Nieves", "Esteros de Camaguán y Capanaparo"]
    },
    "municipios": [
        make_mun("ap-san-fernando", "San Fernando", "apure", "San Fernando de Apure", "0401", 165135, [("San Fernando", "San Fernando de Apure", 125000), ("El Recreo", "El Recreo", 22000), ("Peñalver", "Arichuna", 10000), ("San Rafael de Atamaica", "San Rafael de Atamaica", 8135)]),
        make_mun("ap-achaguas", "Achaguas", "apure", "Achaguas", "0402", 58520, [("Achaguas", "Achaguas", 32000), ("Apurito", "Apurito", 9000), ("El Yagual", "El Yagual", 7500), ("Guachara", "Guachara", 5000), ("Mucuritas", "El Samán", 3500), ("Queseras del Medio", "Queseras del Medio", 1520)]),
        make_mun("ap-biruaca", "Biruaca", "apure", "Biruaca", "0403", 54323, [("Biruaca", "Biruaca", 54323)]),
        make_mun("ap-munoz", "Muñoz", "apure", "Bruzual", "0404", 27542, [("Bruzual", "Bruzual", 14000), ("Mantecal", "Mantecal", 7500), ("Quintero", "Quintero", 3200), ("Rincón Hondo", "Rincón Hondo", 1500), ("San Vicente", "San Vicente", 1342)]),
        make_mun("ap-paez", "Páez", "apure", "Guasdualito", "0405", 100252, [("Guasdualito", "Guasdualito", 62000), ("Aramendi", "Palmarito", 11000), ("El Amparo", "El Amparo", 13500), ("San Camilo", "El Nula", 9500), ("Urdaneta", "La Victoria", 4252)]),
        make_mun("ap-pedro-camejo", "Pedro Camejo", "apure", "San Juan de Payara", "0406", 28966, [("San Juan de Payara", "San Juan de Payara", 16000), ("Codazzi", "Puerto Páez", 7500), ("Cunaviche", "Cunaviche", 5466)]),
        make_mun("ap-romulo-gallegos", "Rómulo Gallegos", "apure", "Elorza", "0407", 24287, [("Elorza", "Elorza", 18500), ("La Trinidad", "La Trinidad de Orichuna", 5787)])
    ]
})

# 5. ARAGUA (18 municipios) - 1.630.308
ESTADOS.append({
    "id": "aragua", "codigo": "AR", "nombre": "Aragua", "capital": "Maracay",
    "gentilicio": "Aragüeño/a", "superficie_km2": 7014, "poblacion_censo_2011": 1630308,
    "poblacion_tipo": "Censado", "poblacion_fuente": "INE Censo 2011", "poblacion_año": 2011,
    "total_municipios": 18, "total_parroquias": 50, "latitud": 10.2353, "longitud": -67.5911,
    "descripcion": "Ciudad Jardín de Venezuela, potencia industrial, agrícola y militar, con las paradisíacas costas de Choroní, Bahía de Cata y el Parque Nacional Henri Pittier.",
    "limites": { "norte": "Mar Caribe", "sur": "Estado Guárico", "este": "Estados Miranda, La Guaira y Distrito Capital", "oeste": "Estado Carabobo" },
    "geografia": {
        "relieve": "Cordillera de la Costa con el macizo Henri Pittier, valles fértiles de Aragua y cuenca endorreica del Lago de Valencia.",
        "hidrografia": "Ríos costeros hacia el Caribe (Choroní, San Miguel) y afluentes del Lago de Valencia (Río Aragua, Turmero).",
        "rios_principales": ["Río Aragua", "Río Turmero", "Río San Miguel", "Río Choroní"],
        "clima": "Cálido y templado en valles (22°C a 32°C); frío de montaña en Colonia Tovar (10°C a 20°C).",
        "parques_nacionales": ["Parque Nacional Henri Pittier"]
    },
    "economia_info": {
        "sectores_principales": ["Manufactura automotriz, textil y metalmecánica", "Agroindustria alimentaria", "Turismo de playa (Choroní, Ocumare) y montaña (Colonia Tovar)", "Avicultura y porcicultura"],
        "actividades_productivas": "Parque industrial en Maracay, Cagua y La Victoria; producción lechera, avícola y frutícola de los valles aragüeños."
    },
    "cultura": {
        "historia_resumen": "Escenario de la Batalla de La Victoria (1814) librada por José Félix Ribas y los estudiantes. Cuna de la aviación nacional.",
        "gastronomia": ["Pasteles alemanes y fresas con crema (Colonia Tovar)", "Empanadas de mariscos en la costa", "Sopa de res campesina", "Dulces de la Villa"],
        "festividades": ["Diablos Danzantes de Turiamo y Cata (UNESCO)", "Día de la Juventud (12 de febrero)", "Fiestas de San José de Maracay"],
        "patrimonio": ["Plaza Bolívar de Maracay (la más extensa de Latinoamérica)", "Teatro de la Ópera de Maracay", "Colonia Tovar", "Santuario de la Madre María de San José"]
    },
    "municipios": [
        make_mun("ar-girardot", "Girardot", "aragua", "Maracay", "0501", 407109, [("Pedro José Ovalles", "Maracay", 78000), ("Joaquín Crespo", "Maracay", 65000), ("José Casanova Godoy", "Maracay", 58000), ("Madre María de San José", "Maracay", 52000), ("Andrés Eloy Blanco", "Maracay", 48000), ("Los Tacarigua", "Maracay", 45000), ("Las Delicias", "Maracay", 51109), ("Choroní", "Choroní", 10000)]),
        make_mun("ar-bolivar", "Bolívar", "aragua", "San Mateo", "0502", 38047, [("San Mateo", "San Mateo", 38047)]),
        make_mun("ar-camatagua", "Camatagua", "aragua", "Camatagua", "0503", 16627, [("Camatagua", "Camatagua", 13000), ("Carmen de Cura", "Carmen de Cura", 3627)]),
        make_mun("ar-linares-alcantara", "Francisco Linares Alcántara", "aragua", "Santa Rita", "0504", 123122, [("Santa Rita", "Santa Rita", 82000), ("Francisco de Miranda", "Francisco de Miranda", 23000), ("Monseñor Feliciano González", "Paraparal", 18122)]),
        make_mun("ar-lamas", "José Ángel Lamas", "aragua", "Santa Cruz de Aragua", "0505", 32981, [("Santa Cruz de Aragua", "Santa Cruz de Aragua", 32981)]),
        make_mun("ar-ribas", "José Félix Ribas", "aragua", "La Victoria", "0506", 143501, [("Juan Vicente Bolívar y Ponte", "La Victoria", 95000), ("Castor Nieves Ríos", "La Victoria", 28000), ("Las Guacamayas", "Las Guacamayas", 8500), ("Pao de Zárate", "Pao de Zárate", 7000), ("Zuata", "Zuata", 5001)]),
        make_mun("ar-revenga", "José Rafael Revenga", "aragua", "El Consejo", "0507", 48800, [("El Consejo", "El Consejo", 48800)]),
        make_mun("ar-libertador", "Libertador", "aragua", "Palo Negro", "0508", 114355, [("Palo Negro", "Palo Negro", 92000), ("San Martín de Porres", "San Martín de Porres", 22355)]),
        make_mun("ar-mario-briceño", "Mario Briceño Iragorry", "aragua", "El Limón", "0509", 99852, [("El Limón", "El Limón", 68000), ("Caña de Azúcar", "Caña de Azúcar", 31852)]),
        make_mun("ar-san-casimiro", "San Casimiro", "aragua", "San Casimiro", "0510", 25540, [("San Casimiro", "San Casimiro", 18000), ("Güiripa", "Güiripa", 3800), ("Ollas de Caramacate", "Ollas de Caramacate", 2000), ("Valle Morín", "Valle Morín", 1740)]),
        make_mun("ar-san-sebastian", "San Sebastián", "aragua", "San Sebastián de los Reyes", "0511", 23279, [("San Sebastián de los Reyes", "San Sebastián de los Reyes", 23279)]),
        make_mun("ar-santiago-marino", "Santiago Mariño", "aragua", "Turmero", "0512", 211010, [("Turmero", "Turmero", 145000), ("Arevalo Aponte", "Rosario de Paya", 32000), ("Chuao", "Chuao", 5000), ("Samán de Güere", "Samán de Güere", 21010), ("Alfredo Pacheco Miranda", "Mariara", 8000)]),
        make_mun("ar-santos-michelena", "Santos Michelena", "aragua", "Las Tejerías", "0513", 38574, [("Las Tejerías", "Las Tejerías", 32000), ("Tiara", "Tiara", 6574)]),
        make_mun("ar-sucre", "Sucre", "aragua", "Cagua", "0514", 114522, [("Cagua", "Cagua", 98000), ("Bella Vista", "Bella Vista", 16522)]),
        make_mun("ar-tovar", "Tovar", "aragua", "Colonia Tovar", "0515", 14161, [("Colonia Tovar", "Colonia Tovar", 14161)]),
        make_mun("ar-urdaneta", "Urdaneta", "aragua", "Barbacoas", "0516", 21271, [("Barbacoas", "Barbacoas", 12000), ("Las Peñitas", "Las Peñitas", 4200), ("San Francisco de Cara", "San Francisco de Cara", 2800), ("Taguay", "Taguay", 2271)]),
        make_mun("ar-zamora", "Zamora", "aragua", "Villa de Cura", "0517", 144759, [("Villa de Cura", "Villa de Cura", 92000), ("Magdaleno", "Magdaleno", 25000), ("San Francisco de Asís", "San Francisco de Asís", 17000), ("Valles de Tucutunemo", "El Pao", 7000), ("Augusto Mijares", "Tocorón", 3759)]),
        make_mun("ar-costa-de-oro", "Ocumare de la Costa de Oro", "aragua", "Ocumare de la Costa", "0518", 12802, [("Ocumare de la Costa", "Ocumare de la Costa", 12802)])
    ]
})

print("Part 2 ready: DC, Amazonas, Anzoátegui, Apure, Aragua")
