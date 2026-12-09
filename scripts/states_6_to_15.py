# -*- coding: utf-8 -*-
from build_all import make_mun

STATES_6_TO_15 = []

# 6. BARINAS (12 municipios) - 816.264
STATES_6_TO_15.append({
    "id": "barinas", "codigo": "BA", "nombre": "Barinas", "capital": "Barinas",
    "gentilicio": "Barinés/a", "superficie_km2": 35200, "poblacion_censo_2011": 816264,
    "poblacion_tipo": "Censado", "poblacion_fuente": "INE Censo 2011", "poblacion_año": 2011,
    "total_municipios": 12, "total_parroquias": 52, "latitud": 8.6226, "longitud": -70.2075,
    "descripcion": "Capital marquesa de los llanos occidentales, tierra agropecuaria por excelencia con estribaciones andinas y sabanas ganaderas.",
    "limites": { "norte": "Estados Trujillo, Portuguesa y Cojedes", "sur": "Estado Apure", "este": "Estado Guárico", "oeste": "Estados Mérida y Táchira" },
    "geografia": {
        "relieve": "Transición entre la cordillera andina (piedemonte barinés) y los llanos altos y bajos occidentales.",
        "hidrografia": "Ríos Santo Domingo, Masparro, Boconó, Canaguá, Pagüey y Ticoporo tributarios del Río Apure.",
        "rios_principales": ["Río Santo Domingo", "Río Masparro", "Río Pagüey", "Río Canaguá"],
        "clima": "Tropical de sabana cálido y húmedo (23°C a 34°C).",
        "parques_nacionales": ["Parque Nacional Sierra Nevada (vertiente oriental)", "Parque Nacional Tapo-Caparo"]
    },
    "economia_info": {
        "sectores_principales": ["Ganadería de carne y leche", "Cultivo de maíz, arroz y plátano", "Producción maderera y forestal", "Explotación petrolera liviana"],
        "actividades_productivas": "Principal productor de carne bovina y leche del occidente, agroindustria de granos y aprovechamiento maderero."
    },
    "cultura": {
        "historia_resumen": "Fundada en 1577 por Juan Andrés Varela. Durante la gesta patria fue cuna de la Batalla de Santa Inés librada en 1859.",
        "gastronomia": ["Picadillo de carne seca", "Ternera llanera", "Arroz con pato", "Chigüire en coco", "Queso de mano"],
        "festividades": ["Fiestas Patronales de Nuestra Señora del Pilar (octubre)", "Fiesta de los Reyes Magos", "Ferias de Barinas"],
        "patrimonio": ["Catedral Nuestra Señora del Pilar", "Casa de la Cultura Napoleón Sebastián Arteaga", "Palacio del Marqués"]
    },
    "municipios": [
        make_mun("ba-barinas", "Barinas", "barinas", "Barinas", "0601", 351456, [("Barinas", "Barinas", 120000), ("Alto Barinas", "Alto Barinas", 85000), ("Corazón de Jesús", "Barinas", 45000), ("El Carmen", "Barinas", 35000), ("Rómulo Betancourt", "Barinas", 32000), ("San Silvestre", "San Silvestre", 12000), ("Santa Inés", "Santa Inés", 8456), ("Torunos", "Torunos", 6000), ("Alfredo Arvelo Larriva", "Quebrada Seca", 8000)]),
        make_mun("ba-alberto-arvelo", "Alberto Arvelo Torrealba", "barinas", "Sabaneta", "0602", 41232, [("Sabaneta", "Sabaneta", 32000), ("Rodríguez Domínguez", "Veguitas", 9232)]),
        make_mun("ba-andres-eloy-blanco", "Andrés Eloy Blanco", "barinas", "El Cantón", "0603", 16144, [("El Cantón", "El Cantón", 9500), ("Santa Cruz de Guacas", "Santa Cruz de Guacas", 3800), ("Puerto Vivas", "Puerto Vivas", 2844)]),
        make_mun("ba-antonio-jose-de-sucre", "Antonio José de Sucre", "barinas", "Socopó", "0604", 81665, [("Socopó", "Socopó", 62000), ("Nicolás Pulido", "Chameta", 11000), ("Andrés Bello", "Bum Bum", 8665)]),
        make_mun("ba-arismendi", "Arismendi", "barinas", "Arismendi", "0605", 23727, [("Arismendi", "Arismendi", 11000), ("Guadarrama", "Guadarrama", 4500), ("La Unión", "La Unión", 5200), ("San Antonio", "San Antonio", 3027)]),
        make_mun("ba-bolivar", "Bolívar", "barinas", "Barinitas", "0606", 52872, [("Barinitas", "Barinitas", 38000), ("Altamira de Cáceres", "Altamira de Cáceres", 7872), ("Calderas", "Calderas", 7000)]),
        make_mun("ba-cruz-paredes", "Cruz Paredes", "barinas", "Barrancas", "0607", 26042, [("Barrancas", "Barrancas", 19000), ("El Socorro", "La Yuca", 4200), ("Masparrito", "Masparrito", 2842)]),
        make_mun("ba-ezequiel-zamora", "Ezequiel Zamora", "barinas", "Santa Bárbara", "0608", 53580, [("Santa Bárbara", "Santa Bárbara", 38000), ("Pedro Briceño Méndez", "Capitanejo", 7500), ("Ramón Ignacio Méndez", "Punta de Piedra", 4800), ("José Ignacio del Pumar", "Pedraza La Vieja", 3280)]),
        make_mun("ba-obispos", "Obispos", "barinas", "Obispos", "0609", 37493, [("Obispos", "Obispos", 22000), ("Guasimitos", "Guasimitos", 8500), ("El Real", "El Real", 4200), ("La Luz", "La Luz", 2793)]),
        make_mun("ba-pedraza", "Pedraza", "barinas", "Ciudad Bolivia", "0610", 65241, [("Ciudad Bolivia", "Ciudad Bolivia", 44000), ("Ignacio Briceño", "Maporal", 8500), ("José Félix Ribas", "Curbatí", 6500), ("Páez", "San Rafael de Canaguá", 6241)]),
        make_mun("ba-rojas", "Rojas", "barinas", "Libertad", "0611", 40126, [("Libertad", "Libertad", 24000), ("Dolores", "Dolores", 7500), ("Santa Rosa", "Santa Rosa", 5200), ("Palacio Fajardo", "Mijagual", 3426)]),
        make_mun("ba-sosa", "Sosa", "barinas", "Ciudad de Nutrias", "0612", 24148, [("Ciudad de Nutrias", "Ciudad de Nutrias", 14000), ("El Regalo", "El Regalo", 4200), ("Puerto de Nutrias", "Puerto de Nutrias", 3800), ("Santa Catalina", "Santa Catalina", 2148)])
    ]
})

# 7. BOLÍVAR (11 municipios) - 1.410.964
STATES_6_TO_15.append({
    "id": "bolivar", "codigo": "BO", "nombre": "Bolívar", "capital": "Ciudad Bolívar",
    "gentilicio": "Bolivarense", "superficie_km2": 240520, "poblacion_censo_2011": 1410964,
    "poblacion_tipo": "Censado", "poblacion_fuente": "INE Censo 2011", "poblacion_año": 2011,
    "total_municipios": 11, "total_parroquias": 47, "latitud": 8.1292, "longitud": -63.5408,
    "descripcion": "El estado más extenso de Venezuela, emporio hidroeléctrico, minero y siderúrgico, cuna del Parque Nacional Canaima y el Salto Ángel (Kerepakupai Vená).",
    "limites": { "norte": "Estados Guárico, Anzoátegui, Monagas y Delta Amacuro (Río Orinoco)", "sur": "Brasil", "este": "Guayana Esequiba (Zona en Reclamación)", "oeste": "Estado Amazonas" },
    "geografia": {
        "relieve": "Escudo Guayanés precámbrico, tepuyes de cumbres planas (Auyantepui, Roraima), sabanas de la Gran Sabana.",
        "hidrografia": "Río Caroní (con las presas Guri y Macagua), Río Caura, Río Paragua y Río Orinoco.",
        "rios_principales": ["Río Orinoco", "Río Caroní", "Río Caura", "Río Paragua", "Río Cuyuní"],
        "clima": "Ecuatorial húmedo y de sabana (22°C a 34°C); fresco en la Gran Sabana.",
        "parques_nacionales": ["Parque Nacional Canaima (Patrimonio Mundial UNESCO)", "Parque Nacional Jaua-Sarisariñama"]
    },
    "economia_info": {
        "sectores_principales": ["Generación hidroeléctrica nacional (Guri/Macagua)", "Industrias básicas (hierro, acero, aluminio en Ciudad Guayana)", "Minería de oro y diamantes", "Turismo ecológico internacional"],
        "actividades_productivas": "Genera más del 70% de la energía eléctrica nacional; siderurgia, fundición de aluminio y ecoturismo en Canaima."
    },
    "cultura": {
        "historia_resumen": "Angostura fue sede del célebre Congreso de Angostura (1819) donde Bolívar proclamó la Gran Colombia.",
        "gastronomia": ["Sapoara frita o rellena", "Lau-lau ahumado", "Pelao guayanés", "Queso Guayanés y de mano", "Dulce de merey"],
        "festividades": ["Calipso de El Callao (Patrimonio Cultural Inmaterial UNESCO)", "Feria de la Sapoara en Ciudad Bolívar (agosto)"],
        "patrimonio": ["Casco Histórico de Ciudad Bolívar", "Salto Ángel (Kerepakupai Vená)", "Monte Roraima", "Represa de Guri"]
    },
    "municipios": [
        make_mun("bo-caroni", "Caroní", "bolivar", "Ciudad Guayana", "0701", 706736, [("Cachamay", "Puerto Ordaz", 85000), ("Chirica", "San Félix", 115000), ("Dalla Costa", "San Félix", 98000), ("Once de Abril", "San Félix", 92000), ("Simón Bolívar", "San Félix", 88000), ("Unare", "Puerto Ordaz", 145000), ("Universidad", "Puerto Ordaz", 62000), ("Vista al Sol", "San Félix", 15736), ("Pozo Verde", "Pozo Verde", 6000)]),
        make_mun("bo-angostura-orinoco", "Angostura del Orinoco", "bolivar", "Ciudad Bolívar", "0702", 342280, [("Catedral", "Ciudad Bolívar", 75000), ("Agua Salada", "Ciudad Bolívar", 68000), ("La Sabanita", "Ciudad Bolívar", 82000), ("Vista Hermosa", "Ciudad Bolívar", 58000), ("Marhuanta", "Ciudad Bolívar", 35000), ("José Antonio Páez", "Ciudad Bolívar", 18280), ("Orinoco", "Orinoco", 3000), ("Panapana", "Panapana", 3000)]),
        make_mun("bo-cedeno", "Cedeño", "bolivar", "Caicara del Orinoco", "0703", 67000, [("Caicara del Orinoco", "Caicara del Orinoco", 42000), ("Altagracia", "Altagracia", 11000), ("Ascensión Farreras", "Santa Rosalía", 7500), ("Guaniamo", "El Milagro", 4000), ("La Urbana", "La Urbana", 2500)]),
        make_mun("bo-el-callao", "El Callao", "bolivar", "El Callao", "0704", 29211, [("El Callao", "El Callao", 29211)]),
        make_mun("bo-gran-sabana", "Gran Sabana", "bolivar", "Santa Elena de Uairén", "0705", 28450, [("Santa Elena de Uairén", "Santa Elena de Uairén", 21000), ("Ikabarú", "Ikabarú", 7450)]),
        make_mun("bo-padre-pedro-chien", "Padre Pedro Chien", "bolivar", "El Palmar", "0706", 15488, [("El Palmar", "El Palmar", 15488)]),
        make_mun("bo-piar", "Piar", "bolivar", "Upata", "0707", 98274, [("Upata", "Upata", 82000), ("Andrés Eloy Blanco", "El Pao", 10000), ("Pedro Cova", "El Manteco", 6274)]),
        make_mun("bo-bolivariano-angostura", "Bolivariano Angostura", "bolivar", "Ciudad Piar", "0708", 40927, [("Ciudad Piar", "Ciudad Piar", 24000), ("San Francisco", "San Francisco", 9000), ("Barceloneta", "La Paragua", 7927)]),
        make_mun("bo-roscio", "Roscio", "bolivar", "Guasipati", "0709", 21750, [("Guasipati", "Guasipati", 17500), ("Salóm", "Salóm", 4250)]),
        make_mun("bo-sifontes", "Sifontes", "bolivar", "Tumeremo", "0710", 50082, [("Tumeremo", "Tumeremo", 32000), ("Dalla Costa", "El Dorado", 11000), ("San Isidro", "Las Claritas", 7082)]),
        make_mun("bo-sucre", "Sucre", "bolivar", "Maripa", "0711", 20306, [("Maripa", "Maripa", 12000), ("Aripao", "Aripao", 3500), ("Guarataro", "Guarataro", 3000), ("Las Majadas", "Las Majadas", 1806)])
    ]
})

# 8. CARABOBO (14 municipios) - 2.245.744
STATES_6_TO_15.append({
    "id": "carabobo", "codigo": "CA", "nombre": "Carabobo", "capital": "Valencia",
    "gentilicio": "Carabobeño/a", "superficie_km2": 4650, "poblacion_censo_2011": 2245744,
    "poblacion_tipo": "Censado", "poblacion_fuente": "INE Censo 2011", "poblacion_año": 2011,
    "total_municipios": 14, "total_parroquias": 38, "latitud": 10.1620, "longitud": -68.0077,
    "descripcion": "Capital industrial de Venezuela y cuna de la libertad en el Campo de Carabobo, con el principal puerto marítimo del país en Puerto Cabello.",
    "limites": { "norte": "Mar Caribe", "sur": "Estados Cojedes y Guárico", "este": "Estado Aragua", "oeste": "Estado Yaracuy" },
    "geografia": {
        "relieve": "Valle central de Valencia, serranía del Litoral y del Interior de la Cordillera de la Costa y llanura costera.",
        "hidrografia": "Cuenca del Lago de Valencia y vertiente marítima hacia Puerto Cabello.",
        "rios_principales": ["Río Cabriales", "Río Guacara", "Río San Esteban", "Río Morón"],
        "clima": "Tropical cálido (20°C a 32°C); brisa marina en la costa.",
        "parques_nacionales": ["Parque Nacional San Esteban", "Parque Nacional Henri Pittier (extremo oriental)"]
    },
    "economia_info": {
        "sectores_principales": ["Industria automotriz, metalmecánica, química y alimentos", "Comercio marítimo y portuario (Puerto Cabello)", "Refinación petroquímica (El Palito)", "Agricultura y avicultura"],
        "actividades_productivas": "Mayor concentración manufacturera del país, puerto de mayor tonelaje de importación y exportación, y refinación petrolera."
    },
    "cultura": {
        "historia_resumen": "Escenario de la gloriosa Batalla de Carabobo el 24 de junio de 1821, sello definitivo de la independencia de Venezuela.",
        "gastronomia": ["Arepa de maíz pelado", "Queso de mano de Guacara", "Pan de San Joaquín", "Pescado frito en Puerto Cabello"],
        "festividades": ["Conmemoración de la Batalla de Carabobo (24 de junio)", "Diablos Danzantes de Patanemo y San Millán (UNESCO)", "Fiesta de Nuestra Señora del Socorro"],
        "patrimonio": ["Campo de Carabobo y Arco de Triunfo", "Centro Histórico de Puerto Cabello", "Fortín Solano", "Acuario de Valencia"]
    },
    "municipios": [
        make_mun("ca-valencia", "Valencia", "carabobo", "Valencia", "0801", 829856, [("San José", "Valencia", 145000), ("Rafael Urdaneta", "Valencia", 210000), ("Miguel Peña", "Valencia", 270000), ("Santa Rosa", "Valencia", 72000), ("San Blas", "Valencia", 45000), ("El Socorro", "Valencia", 38000), ("Catedral", "Valencia", 25000), ("Negro Primero", "Los Naranjos", 24856)]),
        make_mun("ca-bejuma", "Bejuma", "carabobo", "Bejuma", "0802", 48538, [("Bejuma", "Bejuma", 34000), ("Canoabo", "Canoabo", 9500), ("Simón Bolívar", "Chirgua", 5038)]),
        make_mun("ca-carlos-arvelo", "Carlos Arvelo", "carabobo", "Güigüe", "0803", 150277, [("Güigüe", "Güigüe", 92000), ("Belén", "Belén", 18277), ("Tacarigua", "Central Tacarigua", 40000)]),
        make_mun("ca-diego-ibarra", "Diego Ibarra", "carabobo", "Mariara", "0804", 104536, [("Mariara", "Mariara", 82000), ("Aguas Calientes", "Aguas Calientes", 22536)]),
        make_mun("ca-guacara", "Guacara", "carabobo", "Guacara", "0805", 176218, [("Guacara", "Guacara", 135000), ("Ciudad Alianza", "Ciudad Alianza", 25000), ("Yagua", "Yagua", 16218)]),
        make_mun("ca-juan-jose-mora", "Juan José Mora", "carabobo", "Morón", "0806", 69236, [("Morón", "Morón", 55000), ("Urama", "Urama", 14236)]),
        make_mun("ca-libertador", "Libertador", "carabobo", "Tocuyito", "0807", 166166, [("Tocuyito", "Tocuyito", 115000), ("Independencia", "Campo Carabobo", 51166)]),
        make_mun("ca-los-guayos", "Los Guayos", "carabobo", "Los Guayos", "0808", 149606, [("Los Guayos", "Los Guayos", 149606)]),
        make_mun("ca-miranda", "Miranda", "carabobo", "Miranda", "0809", 29092, [("Miranda", "Miranda", 29092)]),
        make_mun("ca-montalban", "Montalbán", "carabobo", "Montalbán", "0810", 24908, [("Montalbán", "Montalbán", 24908)]),
        make_mun("ca-naguanagua", "Naguanagua", "carabobo", "Naguanagua", "0811", 157437, [("Naguanagua", "Naguanagua", 157437)]),
        make_mun("ca-puerto-cabello", "Puerto Cabello", "carabobo", "Puerto Cabello", "0812", 182493, [("Fraternidad", "Puerto Cabello", 42000), ("Unión", "Puerto Cabello", 38000), ("Juan José Flores", "Puerto Cabello", 35000), ("Bartolomé Salom", "Puerto Cabello", 32000), ("Democracia", "Puerto Cabello", 18000), ("Goaigoaza", "Puerto Cabello", 10000), ("Patanemo", "Patanemo", 4493), ("Borburata", "Borburata", 3000)]),
        make_mun("ca-san-diego", "San Diego", "carabobo", "San Diego", "0813", 93257, [("San Diego", "San Diego", 93257)]),
        make_mun("ca-san-joaquin", "San Joaquín", "carabobo", "San Joaquín", "0814", 64121, [("San Joaquín", "San Joaquín", 64121)])
    ]
})

# 9. COJEDES (9 municipios) - 323.109
STATES_6_TO_15.append({
    "id": "cojedes", "codigo": "CO", "nombre": "Cojedes", "capital": "San Carlos",
    "gentilicio": "Cojedeño/a", "superficie_km2": 14800, "poblacion_censo_2011": 323109,
    "poblacion_tipo": "Censado", "poblacion_fuente": "INE Censo 2011", "poblacion_año": 2011,
    "total_municipios": 9, "total_parroquias": 15, "latitud": 9.6612, "longitud": -68.5827,
    "descripcion": "Tierra de extensas sabanas llaneras, mangas de coleo, ganadería y producción arrocera en el corazón de los llanos centrales.",
    "limites": { "norte": "Estados Carabobo y Yaracuy", "sur": "Estado Barinas", "este": "Estado Guárico", "oeste": "States Portuguesa y Lara" },
    "geografia": {
        "relieve": "Serranía del Interior en el norte y amplias llanuras aluviales al sur.",
        "hidrografia": "Ríos Cojedes, Pao, San Carlos y Tinaco pertenecientes a la cuenca del Orinoco.",
        "rios_principales": ["Río Cojedes", "Río Pao", "Río San Carlos", "Río Tinaco"],
        "clima": "Tropical de sabana cálido (24°C a 36°C).",
        "parques_nacionales": ["Parque Nacional Tirgua (General Manuel Manrique)"]
    },
    "economia_info": {
        "sectores_principales": ["Agricultura de arroz, maíz y sorgo", "Ganadería bovina y porcina", "Agroindustria molinera", "Comercio regional"],
        "actividades_productivas": "Producción cerealera, centros de acopio y secado de granos, queseras artesanales y ganadería de engorde."
    },
    "cultura": {
        "historia_resumen": "Fundada en 1678 por fray Pedro de Berja. Sitio histórico de la Batalla de Taguanes (1813).",
        "gastronomia": ["Majarete llanero", "Carne asada en leña", "Pabellón cojedeño", "Pan de horno"],
        "festividades": ["Fiesta de la Divina Pastora de Cojedes", "Toros Coleados de San Carlos", "San Juan Bautista en El Baúl"],
        "patrimonio": ["Iglesia Santo Domingo de San Carlos", "Monumento a la Batalla de Taguanes", "Embalse Pao-Cachinche"]
    },
    "municipios": [
        make_mun("co-ezequiel-zamora", "Ezequiel Zamora", "cojedes", "San Carlos", "0901", 106760, [("San Carlos de Austria", "San Carlos", 88000), ("Juan Ángel Bravo", "La Sierra", 11000), ("Manuel Manrique", "Manrique", 7760)]),
        make_mun("co-anzoategui", "Anzoátegui", "cojedes", "Cojedes", "0902", 17030, [("Cojedes", "Cojedes", 13000), ("Juan de Mata Suárez", "Apartaderos", 4030)]),
        make_mun("co-girardot", "Girardot", "cojedes", "El Baúl", "0903", 11906, [("El Baúl", "El Baúl", 9500), ("Sucre", "Sucre", 2406)]),
        make_mun("co-lima-blanco", "Lima Blanco", "cojedes", "Macapo", "0904", 9462, [("Macapo", "Macapo", 7200), ("La Aguadita", "La Aguadita", 2262)]),
        make_mun("co-pao", "Pao de San Juan Bautista", "cojedes", "El Pao", "0905", 16810, [("El Pao", "El Pao", 16810)]),
        make_mun("co-ricaurte", "Ricaurte", "cojedes", "Libertad", "0906", 12657, [("Libertad", "Libertad", 9200), ("El Amparo", "El Amparo", 3457)]),
        make_mun("co-romulo-gallegos", "Rómulo Gallegos", "cojedes", "Las Vegas", "0907", 18297, [("Rómulo Gallegos", "Las Vegas", 18297)]),
        make_mun("co-tinaco", "Tinaco", "cojedes", "Tinaco", "0908", 32564, [("Tinaco", "Tinaco", 32564)]),
        make_mun("co-tinaquillo", "Tinaquillo", "cojedes", "Tinaquillo", "0909", 97623, [("Tinaquillo", "Tinaquillo", 97623)])
    ]
})

# 10. DELTA AMACURO (4 municipios) - 167.676
STATES_6_TO_15.append({
    "id": "delta-amacuro", "codigo": "DA", "nombre": "Delta Amacuro", "capital": "Tucupita",
    "gentilicio": "Deltano/a", "superficie_km2": 40200, "poblacion_censo_2011": 167676,
    "poblacion_tipo": "Censado", "poblacion_fuente": "INE Censo 2011", "poblacion_año": 2011,
    "total_municipios": 4, "total_parroquias": 20, "latitud": 9.0579, "longitud": -62.0527,
    "descripcion": "El laberinto acuático del Delta del Orinoco, cuna ancestral de los warao (gente del agua), con exuberantes manglares y salida atlántica.",
    "limites": { "norte": "Golfo de Paria y Océano Atlántico", "sur": "Estado Bolívar", "este": "Océano Atlántico y Guayana Esequiba", "oeste": "Estados Monagas y Bolívar" },
    "geografia": {
        "relieve": "Planicie deltáica aluvial con caños, islas cenagosas, manglares y la Serranía de Imataca al sur.",
        "hidrografia": "Boca Grande del Río Orinoco, Caño Manamo, Caño Macareo, Caño Pedernales.",
        "rios_principales": ["Río Orinoco", "Caño Manamo", "Caño Macareo", "Caño Araguao", "Río Amacuro"],
        "clima": "Tropical húmedo de selva y pantano marítimo (24°C a 33°C).",
        "parques_nacionales": ["Parque Nacional Delta del Orinoco (Mariusa)"]
    },
    "economia_info": {
        "sectores_principales": ["Pesca marina y fluvial (camarón, bagre, cangrejo)", "Artesanía en palma de moriche", "Explotación petrolera costera (Pedernales)", "Ecoturismo fluvial"],
        "actividades_productivas": "Captura y procesamiento pesquero, artesanía tradicional warao y agricultura en tierras fértiles de caños."
    },
    "cultura": {
        "historia_resumen": "Hábitat milenario de la nación Warao. Territorio Federal creado en 1884 y elevado a Estado en 1991.",
        "gastronomia": ["Gusano de moriche (chontacuro)", "Casabe de yuruma (harina de moriche)", "Pescado asado en hoja de plátano", "Sopa de cangrejo azul"],
        "festividades": ["Fiesta de San José de Tucupita (marzo)", "Día del Indígena Warao", "Festival del Moriche"],
        "patrimonio": ["Catedral Divina Pastora de Tucupita", "Caños vírgenes del Delta del Orinoco", "Palafitos warao", "Isla Guasina"]
    },
    "municipios": [
        make_mun("da-tucupita", "Tucupita", "delta-amacuro", "Tucupita", "1001", 102877, [("San José", "Tucupita", 45000), ("Argimiro García", "Tucupita", 28000), ("José Vidal Marcano", "Capure", 12000), ("Leonardo Ruiz Pineda", "Tucupita", 8000), ("Mariscal Antonio José de Sucre", "Paloma", 5000), ("Monseñor Argimiro García", "Tucupita", 2877), ("San Rafael", "San Rafael", 1500), ("Virgen del Valle", "Tucupita", 500)]),
        make_mun("da-antonio-diaz", "Antonio Díaz", "delta-amacuro", "Curiapo", "1002", 26655, [("Curiapo", "Curiapo", 8500), ("Almirante Luis Brión", "Manoa", 4500), ("Francisco Aniceto Lugo", "Boca de Cuyubini", 4000), ("Manuel Renaud", "Guayo", 5000), ("Padre Barral", "San Francisco de Guayo", 3000), ("Santos de Abelgas", "Araguabisi", 1655)]),
        make_mun("da-casacoima", "Casacoima", "delta-amacuro", "Sierra Imataca", "1003", 29555, [("Imataca", "Sierra Imataca", 14000), ("Cinco de Julio", "La Horqueta", 6500), ("Juan Bautista Arismendi", "Piacoa", 4800), ("Manuel Piar", "Santa Catalina", 2500), ("Rómulo Gallegos", "Los Castillos", 1755)]),
        make_mun("da-pedernales", "Pedernales", "delta-amacuro", "Pedernales", "1004", 6421, [("Pedernales", "Pedernales", 4800), ("Quiroga", "Capure", 1621)])
    ]
})

# 11. FALCÓN (25 municipios) - 902.847
STATES_6_TO_15.append({
    "id": "falcon", "codigo": "FA", "nombre": "Falcón", "capital": "Santa Ana de Coro",
    "gentilicio": "Falconiano/a", "superficie_km2": 24800, "poblacion_censo_2011": 902847,
    "poblacion_tipo": "Censado", "poblacion_fuente": "INE Censo 2011", "poblacion_año": 2011,
    "total_municipios": 25, "total_parroquias": 83, "latitud": 11.4045, "longitud": -69.6734,
    "descripcion": "Tierra de los Médanos de Coro (Patrimonio Mundial UNESCO), la Península de Paraguaná, el Parque Nacional Morrocoy y el gran Complejo Refinador Paraguaná.",
    "limites": { "norte": "Mar Caribe y Golfo de Venezuela", "sur": "Estados Lara y Yaracuy", "este": "Mar Caribe y Golfo Triste", "oeste": "Estado Zulia y Golfo de Venezuela" },
    "geografia": {
        "relieve": "Médanos costeros, la Península de Paraguaná con el cerro Santa Ana, y la Sierra de San Luis y Churuguara.",
        "hidrografia": "Ríos Tocuyo, Hueque y Mitare; costas marítimas con cayos coralinos de Morrocoy.",
        "rios_principales": ["Río Tocuyo", "Río Mitare", "Río Hueque", "Río Pedregal"],
        "clima": "Árido y semiárido cálido en costas y médanos (24°C a 36°C); templado en la sierra.",
        "parques_nacionales": ["Parque Nacional Médanos de Coro", "Parque Nacional Morrocoy", "Parque Nacional Sierra de San Luis", "Monumento Natural Cerro Santa Ana"]
    },
    "economia_info": {
        "sectores_principales": ["Refinación petrolera (Complejo Refinador de Paraguaná - Amuay y Cardón)", "Turismo de playa (Morrocoy, Paraguaná)", "Pesca artesanal e industrial", "Capricultura y producción quesera caprina"],
        "actividades_productivas": "Refinación masiva de petróleo, Zona Libre de Paraguaná, cría de chivos y quesos de cabra artesanales."
    },
    "cultura": {
        "historia_resumen": "Coro fundada el 26 de julio de 1527 por Juan de Ampíes; primera capital de la Provincia de Venezuela y sede del primer obispado de Sudamérica.",
        "gastronomia": ["Chivo en coco", "Dulce de leche de cabra", "Selse coriano", "Arepa pelada", "Queso de cabra"],
        "festividades": ["Fiesta de San Benito en Coro y Paraguaná", "Tambor coriano", "Fiestas de la Virgen de Guadalupe en Carrizal"],
        "patrimonio": ["Coro y su Puerto Real de La Vela (Patrimonio Mundial UNESCO)", "Médanos de Coro", "Cayos de Morrocoy", "Catedral de Coro"]
    },
    "municipios": [
        make_mun("fa-miranda", "Miranda", "falcon", "Santa Ana de Coro", "1101", 211537, [("San Antonio", "Coro", 75000), ("San Gabriel", "Coro", 68000), ("Santa Ana", "Coro", 35000), ("Guzmán Guillermo", "La Negrita", 12000), ("Mitare", "Mitare", 8000), ("Río Seco", "Río Seco", 7537), ("Sabaneta", "Sabaneta", 6000)]),
        make_mun("fa-carirubana", "Carirubana", "falcon", "Punto Fijo", "1102", 239444, [("Carirubana", "Punto Fijo", 95000), ("Norte", "Punto Fijo", 72000), ("Punta Cardón", "Punta Cardón", 48000), ("Santa Ana", "Santa Ana", 24444)]),
        make_mun("fa-los-taques", "Los Taques", "falcon", "Santa Cruz de Los Taques", "1103", 41579, [("Los Taques", "Santa Cruz de Los Taques", 28000), ("Judibana", "Judibana", 13579)]),
        make_mun("fa-falcon", "Falcón", "falcon", "Pueblo Nuevo", "1104", 46884, [("Pueblo Nuevo", "Pueblo Nuevo", 18000), ("Adícora", "Adícora", 9000), ("Baraived", "Baraived", 5500), ("Buena Vista", "Buena Vista", 4800), ("Jadacaquiva", "Jadacaquiva", 4000), ("Moruy", "Moruy", 3500), ("El Vínculo", "El Vínculo", 1500), ("El Hato", "El Hato", 584)]),
        make_mun("fa-colina", "Colina", "falcon", "La Vela de Coro", "1105", 41510, [("La Vela de Coro", "La Vela de Coro", 28000), ("Acurigua", "Acurigua", 5500), ("Guaibacoa", "Guaibacoa", 4200), ("Las Calderas", "Las Calderas", 2500), ("Mataruca", "Mataruca", 1310)]),
        make_mun("fa-silva", "Silva", "falcon", "Tucacas", "1106", 32193, [("Tucacas", "Tucacas", 25000), ("Boca de Aroa", "Boca de Aroa", 7193)]),
        make_mun("fa-monseñor-iturriza", "Monseñor Iturriza", "falcon", "Chichiriviche", "1107", 19300, [("Chichiriviche", "Chichiriviche", 13000), ("Boca de Tocuyo", "Boca de Tocuyo", 4200), ("Tocuyo de la Costa", "Tocuyo de la Costa", 2100)]),
        make_mun("fa-acosta", "Acosta", "falcon", "San Juan de los Cayos", "1108", 19045, [("San Juan de los Cayos", "San Juan de los Cayos", 11000), ("Capadare", "Capadare", 4000), ("La Pastora", "La Pastora", 2500), ("Libertador", "El Mene", 1545)]),
        make_mun("fa-bolivar", "Bolívar", "falcon", "San Luis", "1109", 8539, [("San Luis", "San Luis", 5500), ("Aracua", "Aracua", 1800), ("La Peña", "La Peña", 1239)]),
        make_mun("fa-buchivacoa", "Buchivacoa", "falcon", "Capatárida", "1110", 22897, [("Capatárida", "Capatárida", 11000), ("Borojó", "Borojó", 4200), ("Seque", "San José de Seque", 3500), ("Valle de Eroa", "El Chural", 2200), ("Zazárida", "Zazárida", 1997)]),
        make_mun("fa-cacique-manaure", "Cacique Manaure", "falcon", "Yaracal", "1111", 10874, [("Cacique Manaure", "Yaracal", 10874)]),
        make_mun("fa-dabajuro", "Dabajuro", "falcon", "Dabajuro", "1112", 23388, [("Dabajuro", "Dabajuro", 23388)]),
        make_mun("fa-democracia", "Democracia", "falcon", "Pedregal", "1113", 9985, [("Pedregal", "Pedregal", 4500), ("Agua Clara", "Agua Clara", 2000), ("Acurigua", "Acurigua", 1800), ("Piedra Grande", "Piedra Grande", 1000), ("Purureche", "Purureche", 685)]),
        make_mun("fa-federacion", "Federación", "falcon", "Churuguara", "1114", 29251, [("Churuguara", "Churuguara", 16000), ("Agua Larga", "Agua Larga", 5200), ("El Paují", "El Paují", 4000), ("Independencia", "El Tupí", 2500), ("Mapararí", "Mapararí", 1551)]),
        make_mun("fa-jacura", "Jacura", "falcon", "Jacura", "1115", 11232, [("Jacura", "Jacura", 6500), ("Agua Linda", "Agua Linda", 2800), ("Araurima", "Araurima", 1932)]),
        make_mun("fa-mauroa", "Mauroa", "falcon", "Mene de Mauroa", "1116", 21468, [("Mene de Mauroa", "Mene de Mauroa", 14000), ("Casigua", "Casigua", 4800), ("San Félix", "San Félix", 2668)]),
        make_mun("fa-palmasola", "Palmasola", "falcon", "Palmasola", "1117", 7077, [("Palmasola", "Palmasola", 7077)]),
        make_mun("fa-petit", "Petit", "falcon", "Cabure", "1118", 13725, [("Cabure", "Cabure", 8200), ("Colina", "Pueblo Nuevo de la Sierra", 3200), ("Curimagua", "Curimagua", 2325)]),
        make_mun("fa-piritu", "Píritu", "falcon", "Píritu", "1119", 10621, [("Píritu", "Píritu", 7500), ("San José de la Costa", "San José de la Costa", 3121)]),
        make_mun("fa-san-francisco", "San Francisco", "falcon", "Mirimire", "1120", 11030, [("Mirimire", "Mirimire", 11030)]),
        make_mun("fa-sucre", "Sucre", "falcon", "La Cruz de Taratara", "1121", 5781, [("Sucre", "La Cruz de Taratara", 3800), ("Pecaya", "Pecaya", 1981)]),
        make_mun("fa-tocopero", "Tocópero", "falcon", "Tocópero", "1122", 5519, [("Tocópero", "Tocópero", 5519)]),
        make_mun("fa-union", "Unión", "falcon", "Santa Cruz de Bucaral", "1123", 15660, [("Santa Cruz de Bucaral", "Santa Cruz de Bucaral", 9500), ("El Charal", "El Charal", 3500), ("Las Vegas del Tuy", "Las Vegas del Tuy", 2660)]),
        make_mun("fa-urumaco", "Urumaco", "falcon", "Urumaco", "1124", 8349, [("Urumaco", "Urumaco", 6200), ("Bruzual", "San José de Bruzual", 2149)]),
        make_mun("fa-zamora", "Zamora", "falcon", "Puerto Cumarebo", "1125", 33209, [("Puerto Cumarebo", "Puerto Cumarebo", 22000), ("La Ciénaga", "La Ciénaga", 5200), ("La Soledad", "La Soledad", 3500), ("Pueblo Cumarebo", "Pueblo Cumarebo", 1500), ("Zazárida", "Zazárida", 1009)])
    ]
})

# 12. GUÁRICO (15 municipios) - 747.773
STATES_6_TO_15.append({
    "id": "guarico", "codigo": "GU", "nombre": "Guárico", "capital": "San Juan de los Morros",
    "gentilicio": "Guariqueño/a", "superficie_km2": 64986, "poblacion_censo_2011": 747773,
    "poblacion_tipo": "Censado", "poblacion_fuente": "INE Censo 2011", "poblacion_año": 2011,
    "total_municipios": 15, "total_parroquias": 39, "latitud": 9.9115, "longitud": -67.3538,
    "descripcion": "El corazón llanero de Venezuela, granero cerealero nacional con los Morros de San Juan, el sistema de riego del Río Guárico y Calabozo colonial.",
    "limites": { "norte": "Estados Miranda, Aragua y Carabobo", "sur": "Estados Apure y Bolívar (Río Orinoco)", "este": "Estado Anzoátegui", "oeste": "Estados Cojedes y Barinas" },
    "geografia": {
        "relieve": "Serranía del Interior con los Morros calcáreos de San Juan y extensas llanuras aluviales llaneras.",
        "hidrografia": "Ríos Guárico, Orituco, Manapire, Tibe y tributarios hacia el Apure y Orinoco.",
        "rios_principales": ["Río Guárico", "Río Orituco", "Río Manapire", "Río Zuata"],
        "clima": "Tropical de sabana cálido (24°C a 38°C).",
        "parques_nacionales": ["Parque Nacional Guatopo (vertiente sur)", "Monumento Natural Arístides Rojas (Morros de San Juan)"]
    },
    "economia_info": {
        "sectores_principales": ["Cultivo mecanizado de arroz y maíz (Sistema de Riego Calabozo)", "Ganadería de carne y leche", "Explotación de gas natural", "Agroindustria harinera"],
        "actividades_productivas": "Mayor productor nacional de arroz, cultivo masivo de sorgo y maíz, y extracción de gas no asociado en Yucal-Placer."
    },
    "cultura": {
        "historia_resumen": "Villa de Todos los Santos de Calabozo fundada en 1724. Capital trasladada a San Juan de los Morros en 1934.",
        "gastronomia": ["Carne en vara con yuca y guasacaca", "Pisillo de venado y baba", "Mondongo llanero", "Dulce de lechosa y toronja"],
        "festividades": ["Fiesta de San Juan Bautista (San Juan de los Morros)", "Feria de la Candelaria en Valle de la Pascua", "Carnavales de Zaraza"],
        "patrimonio": ["Morros de San Juan", "Centro Histórico de Calabozo", "Represa de Calabozo (Embalse Guárico)", "Aguas Termales de San Juan"]
    },
    "municipios": [
        make_mun("gu-juan-german-roscio", "Juan Germán Roscio", "guarico", "San Juan de los Morros", "1201", 126178, [("San Juan de los Morros", "San Juan de los Morros", 105000), ("Cantagallo", "Cantagallo", 12000), ("Parapara", "Parapara", 9178)]),
        make_mun("gu-leonardo-infante", "Leonardo Infante", "guarico", "Valle de la Pascua", "1202", 120889, [("Valle de la Pascua", "Valle de la Pascua", 108000), ("Espino", "Espino", 12889)]),
        make_mun("gu-francisco-de-miranda", "Francisco de Miranda", "guarico", "Calabozo", "1203", 141807, [("Calabozo", "Calabozo", 112000), ("El Calvario", "El Calvario", 12000), ("El Rastro", "El Rastro", 10000), ("Guardatinajas", "Guardatinajas", 7807)]),
        make_mun("gu-camaguan", "Camaguán", "guarico", "Camaguán", "1204", 24391, [("Camaguán", "Camaguán", 18000), ("Puerto Miranda", "Puerto Miranda", 4200), ("Uverito", "Uverito", 2191)]),
        make_mun("gu-chaguaramas", "Chaguaramas", "guarico", "Chaguaramas", "1205", 12966, [("Chaguaramas", "Chaguaramas", 12966)]),
        make_mun("gu-el-socorro", "El Socorro", "guarico", "El Socorro", "1206", 17097, [("El Socorro", "El Socorro", 17097)]),
        make_mun("gu-jose-felix-ribas", "José Félix Ribas", "guarico", "Tucupido", "1207", 38401, [("Tucupido", "Tucupido", 31000), ("San Rafael de Laya", "San Rafael de Laya", 7401)]),
        make_mun("gu-jose-tadeo-monagas", "José Tadeo Monagas", "guarico", "Altagracia de Orituco", "1208", 74559, [("Altagracia de Orituco", "Altagracia de Orituco", 52000), ("Lezama", "Lezama", 7500), ("Libertad de Orituco", "Libertad de Orituco", 5200), ("Paso Real de Macaira", "Paso Real de Macaira", 4200), ("San Francisco de Macaira", "San Francisco de Macaira", 3000), ("San Rafael de Orituco", "San Rafael de Orituco", 1800), ("Soublette", "Sabana Grande de Orituco", 859)]),
        make_mun("gu-juan-jose-rondon", "Juan José Rondón", "guarico", "Las Mercedes del Llano", "1209", 33025, [("Las Mercedes del Llano", "Las Mercedes del Llano", 25000), ("Cabruta", "Cabruta", 5500), ("Santa Rita de Manapire", "Santa Rita", 2525)]),
        make_mun("gu-julian-mellado", "Julián Mellado", "guarico", "El Sombrero", "1210", 27662, [("El Sombrero", "El Sombrero", 22000), ("Sosa", "Sosa", 5662)]),
        make_mun("gu-ortiz", "Ortiz", "guarico", "Ortiz", "1211", 23755, [("Ortiz", "Ortiz", 15000), ("San Francisco de Tiznados", "San Francisco de Tiznados", 4200), ("San José de Tiznados", "San José de Tiznados", 2800), ("San Lorenzo de Tiznados", "San Lorenzo de Tiznados", 1755)]),
        make_mun("gu-pedro-zaraza", "Pedro Zaraza", "guarico", "Zaraza", "1212", 62027, [("Zaraza", "Zaraza", 54000), ("San José de Unare", "San José de Unare", 8027)]),
        make_mun("gu-san-geronimo-guayabal", "San Gerónimo de Guayabal", "guarico", "Guayabal", "1213", 20206, [("Guayabal", "Guayabal", 14000), ("Cazorla", "Cazorla", 6206)]),
        make_mun("gu-san-jose-guaribe", "San José de Guaribe", "guarico", "San José de Guaribe", "1214", 11426, [("San José de Guaribe", "San José de Guaribe", 11426)]),
        make_mun("gu-santa-maria-ipire", "Santa María de Ipire", "guarico", "Santa María de Ipire", "1215", 13384, [("Santa María de Ipire", "Santa María de Ipire", 10500), ("Altamira", "Altamira", 2884)])
    ]
})

# 13. LA GUAIRA / VARGAS (1 municipio) - 352.920
STATES_6_TO_15.append({
    "id": "vargas", "codigo": "VA", "nombre": "La Guaira", "capital": "La Guaira",
    "gentilicio": "Guaireño/a", "superficie_km2": 1497, "poblacion_censo_2011": 352920,
    "poblacion_tipo": "Censado", "poblacion_fuente": "INE Censo 2011", "poblacion_año": 2011,
    "total_municipios": 1, "total_parroquias": 11, "latitud": 10.6018, "longitud": -66.9329,
    "descripcion": "Puerta de entrada aérea y marítima de Venezuela, con el Aeropuerto Internacional Simón Bolívar de Maiquetía, el Puerto de La Guaira y hermosas playas caribeñas.",
    "limites": { "norte": "Mar Caribe", "sur": "Distrito Capital y Estado Miranda", "este": "Estado Miranda", "oeste": "Estado Aragua" },
    "geografia": {
        "relieve": "Vertiente marítima abrupta de la Cordillera de la Costa que desciende directamente al Mar Caribe.",
        "hidrografia": "Ríos torrenciales de cuenca corta: Camurí Grande, San Julián, Osorio, Piedras Negras y Naiguatá.",
        "rios_principales": ["Río Camurí Grande", "Río San Julián", "Río Osorio", "Río Naiguatá"],
        "clima": "Cálido tropical costero (24°C a 34°C); fresco en Galipán y alturas del Ávila.",
        "parques_nacionales": ["Parque Nacional Waraira Repano (vertiente norte)"]
    },
    "economia_info": {
        "sectores_principales": ["Transporte aéreo internacional (Aeropuerto de Maiquetía)", "Actividad portuaria comercial (Puerto de La Guaira)", "Turismo de costa y recreación", "Pesca marítima"],
        "actividades_productivas": "Aduanas marítimas y aéreas, logística de comercio exterior, hotelería y servicios turísticos costeros."
    },
    "cultura": {
        "historia_resumen": "Fundada en 1589 como puerto de Caracas. Escenario histórico de la defensa de la costa ante corsarios y de la Guipuzcoana.",
        "gastronomia": ["Pescado frito con tostones", "Sopa de mariscos", "Hervido de pescado", "Arepa con cazón"],
        "festividades": ["Tambores de San Juan en Naiguatá, Caraballeda y Caruao", "Diablos Danzantes de Naiguatá (UNESCO)", "Entierro de la Sardina"],
        "patrimonio": ["Casco Colonial de La Guaira", "Fortín El Vigía", "Casa Guipuzcoana", "Pueblo de Galipán"]
    },
    "municipios": [
        make_mun("va-vargas", "Vargas", "vargas", "La Guaira", "2301", 352920, [
            ("Catia La Mar", "Catia La Mar", 95000), ("Maiquetía", "Maiquetía", 62000), ("Caraballeda", "Caraballeda", 52000),
            ("Carayaca", "Carayaca", 42000), ("Carlos Soublette", "10 de Marzo", 38000), ("La Guaira", "La Guaira", 25000),
            ("Macuto", "Macuto", 18000), ("Naiguatá", "Naiguatá", 12000), ("Urimare", "Playa Verde", 5000),
            ("El Junko", "El Junko", 2500), ("Caruao", "Chuspa", 1420)
        ])
    ]
})

# 14. LARA (9 municipios) - 1.774.867
STATES_6_TO_15.append({
    "id": "lara", "codigo": "LA", "nombre": "Lara", "capital": "Barquisimeto",
    "gentilicio": "Larense", "superficie_km2": 19800, "poblacion_censo_2011": 1774867,
    "poblacion_tipo": "Censado", "poblacion_fuente": "INE Censo 2011", "poblacion_año": 2011,
    "total_municipios": 9, "total_parroquias": 58, "latitud": 10.0678, "longitud": -69.3474,
    "descripcion": "Capital musical de Venezuela y encrucijada del occidente, famosa por la procesión de la Divina Pastora, el crepúsculo arrebolado y su gran producción hortícola y azucarera.",
    "limites": { "norte": "Estado Falcón", "sur": "Estados Portuguesa y Trujillo", "este": "Estado Yaracuy", "oeste": "Estados Zulia y Trujillo" },
    "geografia": {
        "relieve": "Depresión de Barquisimeto-Carora, estribaciones andinas (sierra de Portuguesa) y serranía de Matatere.",
        "hidrografia": "Río Tocuyo, Río Turbio, Río Morere y Río Sarare.",
        "rios_principales": ["Río Tocuyo", "Río Turbio", "Río Morere", "Río Claro"],
        "clima": "Semiárido cálido en Barquisimeto y Carora (22°C a 35°C); templado de montaña en Sanare y Cubiro.",
        "parques_nacionales": ["Parque Nacional Yacambú", "Parque Nacional Terepaima", "Parque Nacional Dinira", "Parque Nacional Cerro Saroche"]
    },
    "economia_info": {
        "sectores_principales": ["Comercio mayorista y centro de distribución del occidente", "Agricultura de hortalizas (valle de Quíbor), caña de azúcar y café", "Industria vitivinícola (Carora)", "Agroindustria láctea y ganadería caprina y bovina"],
        "actividades_productivas": "Principal centro productor de cebolla y tomate de Venezuela, procesamiento azucarero (Central La Pastora y El Palmar), vinos y licores."
    },
    "cultura": {
        "historia_resumen": "Fundada en 1552 por Juan de Villegas como Nueva Segovia de Barquisimeto. Cuna del prócer Juan Jacinto Lara.",
        "gastronomia": ["Chivo larense (en coco o asado)", "Mondongo de chivo", "Tostadas caroreñas", "Lomo prensado", "Queso de mano y de cabra"],
        "festividades": ["Procesión de la Divina Pastora (14 de enero, la más multitudinaria de América Latina)", "Tamunangue o Golpes Larenses (fiesta de San Antonio de Padua en junio)", "Zaragozas de Sanare (28 de diciembre)"],
        "patrimonio": ["Catedral Metropolitana de Barquisimeto", "Monumento Manto de María", "Obelisco de Barquisimeto", "Flor de Venezuela (obra de Fruto Vivas)", "Casco Histórico de Carora"]
    },
    "municipios": [
        make_mun("la-iribarren", "Iribarren", "lara", "Barquisimeto", "1301", 996230, [("Catedral", "Barquisimeto", 185000), ("Concepción", "Barquisimeto", 160000), ("Santa Rosa", "Santa Rosa", 145000), ("Unión", "Barquisimeto", 175000), ("Juan de Villegas (Guerrera Ana Soto)", "Barquisimeto", 250000), ("Aguedo Felipe Alvarado", "Bobare", 35000), ("Buena Vista", "Buena Vista", 18000), ("Juárez", "Río Claro", 18230), ("Tamaca", "Tamaca", 10000)]),
        make_mun("la-torres", "Torres", "lara", "Carora", "1302", 185275, [("Trinidad Samuel", "Carora", 115000), ("Antonio Díaz", "Curarigua", 12000), ("Camacaro", "Río Tocuyo", 11000), ("Castañeda", "Atarigua", 8500), ("Cecilio Zubillaga", "La Pastora", 8000), ("Chiquinquirá", "Aregue", 7500), ("El Blanco", "Quebrada Arriba", 6500), ("Espinoza de los Monteros", "Arenales", 5500), ("Lara", "San Pedro", 4500), ("Manuel Morillo", "El Empedrado", 3500), ("Montes de Oca", "San Francisco", 2000), ("Torres", "Altagracia", 1275)]),
        make_mun("la-palavecino", "Palavecino", "lara", "Cabudare", "1303", 174099, [("Cabudare", "Cabudare", 115000), ("José Gregorio Bastidas", "Los Rastrojos", 45000), ("Agua Viva", "Agua Viva", 14099)]),
        make_mun("la-moran", "Morán", "lara", "El Tocuyo", "1304", 123880, [("Bolívar", "El Tocuyo", 78000), ("Anzoátegui", "Anzoátegui", 12000), ("Guárico", "Guárico", 11000), ("Hilario Luna y Luna", "Villanueva", 9000), ("Humocaro Alto", "Humocaro Alto", 6000), ("Humocaro Bajo", "Humocaro Bajo", 4500), ("La Concepción", "La Concepción", 2000), ("Morán", "Barbacoas", 1380)]),
        make_mun("la-jimenez", "Jiménez", "lara", "Quíbor", "1305", 100995, [("Juan Bautista Rodríguez", "Quíbor", 68000), ("Cuara", "Cuara", 9500), ("Diego de Lozada", "Cubiro", 8500), ("Paraíso de San José", "Agua Negra", 5500), ("San Miguel", "San Miguel", 4500), ("Tintorero", "Tintorero", 3500), ("José Bernardo Dorante", "El Hato", 1495)]),
        make_mun("la-crespo", "Crespo", "lara", "Duaca", "1306", 49958, [("Fréitez", "Duaca", 38000), ("José María Blanco", "El Eneal", 11958)]),
        make_mun("la-andres-eloy-blanco", "Andrés Eloy Blanco", "lara", "Sanare", "1307", 47245, [("Pío Tamayo", "Sanare", 32000), ("Yacambú", "La Escalera", 8500), ("Quebrada Honda de Guache", "La Fila", 6745)]),
        make_mun("la-urdaneta", "Urdaneta", "lara", "Siquisique", "1308", 61381, [("Siquisique", "Siquisique", 35000), ("Moroturo", "Santa Inés", 14000), ("San Miguel", "Baragua", 8000), ("Xaguas", "Aguada Grande", 4381)]),
        make_mun("la-simon-planas", "Simón Planas", "lara", "Sarare", "1309", 35804, [("Sarare", "Sarare", 24000), ("Buría", "Manzanita", 7500), ("Gustavo Vega", "La Miel", 4304)])
    ]
})

# 15. MÉRIDA (23 municipios) - 828.592
STATES_6_TO_15.append({
    "id": "merida", "codigo": "ME", "nombre": "Mérida", "capital": "Mérida",
    "gentilicio": "Merideño/a", "superficie_km2": 11300, "poblacion_censo_2011": 828592,
    "poblacion_tipo": "Censado", "poblacion_fuente": "INE Censo 2011", "poblacion_año": 2011,
    "total_municipios": 23, "total_parroquias": 86, "latitud": 8.5983, "longitud": -71.1450,
    "descripcion": "Ciudad de los Caballeros y cumbre de los Andes venezolanos, coronada por el Pico Bolívar a 4.978 msnm, el teleférico Mukumbarí y la ilustre Universidad de Los Andes (ULA).",
    "limites": { "norte": "Estados Zulia y Trujillo", "sur": "Estados Táchira y Barinas", "este": "Estado Barinas", "oeste": "Estado Táchira y Estado Zulia" },
    "geografia": {
        "relieve": "Cordillera de Mérida con los picos más elevados de Venezuela: Bolívar, Humboldt, Bonpland, La Concha y El Toro.",
        "hidrografia": "Ríos Chama, Albarregas, Mucujún, Mocotíes y Santo Domingo que vierten hacia el Lago de Maracaibo o la cuenca del Orinoco.",
        "rios_principales": ["Río Chama", "Río Albarregas", "Río Mocotíes", "Río Santo Domingo"],
        "clima": "Pisos térmicos desde tropical cálido en El Vigía hasta gélido de páramo y nieves perpetuas (-2°C a 20°C).",
        "parques_nacionales": ["Parque Nacional Sierra Nevada", "Parque Nacional Sierra de La Culata", "Parque Nacional Tapo-Caparo"]
    },
    "economia_info": {
        "sectores_principales": ["Turismo de montaña, ecoturismo y aventura", "Agricultura de altura (papa, hortalizas, ajo, fresas)", "Educación superior y servicios universitarios (ULA)", "Floricultura y truchicultura"],
        "actividades_productivas": "Principal centro turístico andino, producción de más del 60% de las hortalizas de piso alto del país y cría comercial de trucha arcoíris."
    },
    "cultura": {
        "historia_resumen": "Fundada en 1558 por Juan Rodríguez Suárez. Cuna de la ULA (1785), dio el título de 'Libertador' a Simón Bolívar en mayo de 1813 durante la Campaña Admirable.",
        "gastronomia": ["Pisca andina con huevo y queso", "Arepa de trigo andina", "Trucha al ajillo o a la plancha", "Pastelitos andinos de carne y arroz", "Dulces abrillantados y chicha andina"],
        "festividades": ["Feria Internacional del Sol (Carnavales)", "Fiesta de San Benito en Mucuchíes", "Paraduras del Niño Jesús (diciembre a febrero)"],
        "patrimonio": ["Teleférico Mukumbarí (el más alto y segundo más largo del mundo)", "Pico Bolívar y glaciares andinos", "Catedral Basílica Menor de Mérida", "Pueblo de Los Nevados", "Laguna de Mucubají"]
    },
    "municipios": [
        make_mun("me-libertador", "Libertador", "merida", "Mérida", "1401", 217537, [("El Sagrario", "Mérida", 18000), ("Milla", "Mérida", 38000), ("Spinetti Dini", "Mérida", 32000), ("El Llano", "Mérida", 28000), ("Osuna Rodríguez", "Mérida", 25000), ("Lasso de la Vega", "Mérida", 22000), ("Domingo Peña", "Mérida", 20000), ("Gonzalo Picón Febres", "Mérida", 16000), ("Mariano Picón Salas", "Mérida", 12000), ("Arias", "Mérida", 4537), ("Caracciolo Parra Pérez", "Mérida", 2000), ("Jacinto Plaza", "Mérida", 1000), ("Los Nevados", "Los Nevados", 1000)]),
        make_mun("me-alberto-adriani", "Alberto Adriani", "merida", "El Vigía", "1402", 132681, [("Presidente Betancourt", "El Vigía", 48000), ("Gabriel Picón González", "La Palmita", 28000), ("Héctor Amable Mora", "Mucujepe", 22000), ("José Nucete Sardi", "El Vigía", 18000), ("Pulido Méndez", "El Vigía", 10000), ("Rómulo Betancourt", "El Vigía", 5000), ("Rómulo Gallegos", "El Vigía", 1681)]),
        make_mun("me-andres-bello", "Andrés Bello", "merida", "La Azulita", "1403", 14238, [("La Azulita", "La Azulita", 14238)]),
        make_mun("me-antonio-pinto-salinas", "Antonio Pinto Salinas", "merida", "Santa Cruz de Mora", "1404", 24006, [("Santa Cruz de Mora", "Santa Cruz de Mora", 17000), ("Mesa Bolívar", "Mesa Bolívar", 4500), ("Mesa de las Palmas", "Mesa de las Palmas", 2506)]),
        make_mun("me-aricagua", "Aricagua", "merida", "Aricagua", "1405", 4242, [("Aricagua", "Aricagua", 3200), ("San Antonio", "San Antonio", 1042)]),
        make_mun("me-arzobispo-chacon", "Arzobispo Chacón", "merida", "Canaguá", "1406", 13083, [("Canaguá", "Canaguá", 5200), ("Capurí", "Capurí", 2100), ("Chacantá", "Chacantá", 1800), ("El Molino", "El Molino", 1500), ("Guaimaral", "El Viento", 1200), ("Mucutuy", "Mucutuy", 800), ("Mucuchachí", "Mucuchachí", 483)]),
        make_mun("me-campo-elias", "Campo Elías", "merida", "Ejido", "1407", 99873, [("Matriz", "Ejido", 45000), ("Montalbán", "Ejido", 28000), ("Fernández Peña", "Ejido", 14000), ("San José del Sur", "San José", 5000), ("Jají", "Jají", 4500), ("Acequias", "Acequias", 2000), ("La Mesa", "La Mesa", 1373)]),
        make_mun("me-caracciolo-parra", "Caracciolo Parra Olmedo", "merida", "Tucaní", "1408", 27632, [("Tucaní", "Tucaní", 22000), ("Florencio Ramírez", "El Charal", 5632)]),
        make_mun("me-cardenal-quintero", "Cardenal Quintero", "merida", "Santo Domingo", "1409", 9441, [("Santo Domingo", "Santo Domingo", 6800), ("Las Piedras", "Las Piedras", 2641)]),
        make_mun("me-guaraque", "Guaraque", "merida", "Guaraque", "1410", 9064, [("Guaraque", "Guaraque", 5200), ("Mesa de Quintero", "Mesa de Quintero", 2500), ("Río Negro", "Río Negro", 1364)]),
        make_mun("me-julio-cesar-salas", "Julio César Salas", "merida", "Arapuey", "1411", 14666, [("Arapuey", "Arapuey", 11000), ("Palmira", "Palmira", 3666)]),
        make_mun("me-justo-briceno", "Justo Briceño", "merida", "Torondoy", "1412", 4891, [("Torondoy", "Torondoy", 3500), ("San Cristóbal de Torondoy", "San Cristóbal", 1391)]),
        make_mun("me-miranda", "Miranda", "merida", "Timotes", "1413", 21882, [("Timotes", "Timotes", 15000), ("Andrés Eloy Blanco", "Chachopo", 4000), ("Piñango", "Piñango", 1882), ("La Venta", "La Venta", 1000)]),
        make_mun("me-obispo-ramos", "Obispo Ramos de Lora", "merida", "Santa Elena de Arenales", "1414", 24774, [("Santa Elena de Arenales", "Santa Elena de Arenales", 17000), ("Eloy Paredes", "Guayabones", 5000), ("San Rafael de Alcázar", "Alcázar", 2774)]),
        make_mun("me-padre-noguera", "Padre Noguera", "merida", "Santa María de Caparo", "1415", 3188, [("Santa María de Caparo", "Santa María de Caparo", 3188)]),
        make_mun("me-pueblo-llano", "Pueblo Llano", "merida", "Pueblo Llano", "1416", 10704, [("Pueblo Llano", "Pueblo Llano", 10704)]),
        make_mun("me-rangel", "Rangel", "merida", "Mucuchíes", "1417", 15204, [("Mucuchíes", "Mucuchíes", 8000), ("Cacute", "Cacute", 2500), ("La Toma", "La Toma", 2000), ("Mucurubá", "Mucurubá", 1800), ("San Rafael", "San Rafael de Mucuchíes", 904)]),
        make_mun("me-rivas-davila", "Rivas Dávila", "merida", "Bailadores", "1418", 20128, [("Bailadores", "Bailadores", 16000), ("Gerónimo Maldonado", "La Playa", 4128)]),
        make_mun("me-santos-marquina", "Santos Marquina", "merida", "Tabay", "1419", 18067, [("Tabay", "Tabay", 18067)]),
        make_mun("me-sucre", "Sucre", "merida", "Lagunillas", "1420", 55840, [("Sucre", "Lagunillas", 32000), ("Chiguará", "Chiguará", 9500), ("Estánquez", "Estánquez", 5500), ("San Juan", "San Juan", 5000), ("Pueblo Nuevo del Sur", "Pueblo Nuevo", 2500), ("La Trampa", "La Trampa", 1340)]),
        make_mun("me-tovar", "Tovar", "merida", "Tovar", "1421", 38455, [("Tovar", "Tovar", 28000), ("El Amparo", "El Amparo", 4500), ("San Francisco", "San Francisco", 3500), ("El Llano", "Tovar", 2455)]),
        make_mun("me-tulio-febres-cordero", "Tulio Febres Cordero", "merida", "Nueva Bolivia", "1422", 34030, [("Nueva Bolivia", "Nueva Bolivia", 22000), ("Independencia", "Palmarito", 6500), ("María de la Concepción Palacios", "Las Virtudes", 3500), ("Santa Apolonia", "Santa Apolonia", 2030)]),
        make_mun("me-zea", "Zea", "merida", "Zea", "1423", 9610, [("Zea", "Zea", 7500), ("Caño El Tigre", "Caño El Tigre", 2110)])
    ]
})

print("States 6 to 15 defined successfully")
