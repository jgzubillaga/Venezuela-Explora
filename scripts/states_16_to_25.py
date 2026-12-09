# -*- coding: utf-8 -*-
from build_all import make_mun

STATES_16_TO_25 = []

# 16. MIRANDA (21 municipios) - 2.675.165
STATES_16_TO_25.append({
    "id": "miranda", "codigo": "MI", "nombre": "Miranda", "capital": "Los Teques",
    "gentilicio": "Mirandino/a", "superficie_km2": 7950, "poblacion_censo_2011": 2675165,
    "poblacion_tipo": "Censado", "poblacion_fuente": "INE Censo 2011", "poblacion_año": 2011,
    "total_municipios": 21, "total_parroquias": 55, "latitud": 10.3445, "longitud": -67.0433,
    "descripcion": "El segundo estado más poblado del país, corazón del Área Metropolitana de Caracas, los Altos Mirandinos, los Valles del Tuy, Guarenas-Guatire y las fértiles tierras de Barlovento.",
    "limites": { "norte": "Mar Caribe, Distrito Capital y Estado La Guaira", "sur": "Estados Guárico y Aragua", "este": "Mar Caribe y Estado Anzoátegui", "oeste": "Estados Aragua y Distrito Capital" },
    "geografia": {
        "relieve": "Cordillera de la Costa (serranía del Litoral y serranía del Interior), valles del Tuy y planicie aluvial costera de Barlovento.",
        "hidrografia": "Ríos Tuy, Guaire, Guarenas, Cúpira y costas marítimas de Barlovento.",
        "rios_principales": ["Río Tuy", "Río Guaire", "Río Guarenas", "Río Capaya", "Río Cúpira"],
        "clima": "Desde templado de montaña en San Antonio y Los Teques (16°C a 24°C) hasta tropical cálido en Barlovento y Valles del Tuy (24°C a 34°C).",
        "parques_nacionales": ["Parque Nacional Waraira Repano", "Parque Nacional Guatopo", "Parque Nacional Macarao", "Monumento Natural Cueva Alfredo Jahn"]
    },
    "economia_info": {
        "sectores_principales": ["Servicios metropolitanos, banca y comercio (Chacao, Baruta, Sucre)", "Industria manufacturera y farmacéutica (Guarenas, Guatire, Los Cortijos)", "Cacao de fino aroma y plátano (Barlovento)", "Floricultura y hortalizas (Altos Mirandinos)"],
        "actividades_productivas": "Mayor centro de negocios y servicios corporativos en el este de Caracas, producción del mundialmente galardonado Cacao Carenero Superior de Barlovento."
    },
    "cultura": {
        "historia_resumen": "Lleva el nombre del Generalísimo Francisco de Miranda. Cuna de los célebres Diablos Danzantes de Yare y de la rica tradición afrovenezolana del tambor de San Juan.",
        "gastronomia": ["Cafunga barloventeña", "Golfeados de San Antonio de los Altos", "Beso de coco", "Sancocho de pescado en Higuerote", "Hallaca mirandina"],
        "festividades": ["Diablos Danzantes de Yare (Corpus Christi, Patrimonio Cultural Inmaterial UNESCO)", "Parranda de San Pedro de Guarenas y Guatire (UNESCO)", "Tambores de San Juan Bautista en Barlovento"],
        "patrimonio": ["Catedral San Felipe Neri de Los Teques", "Santuario de la Virgen de Betania", "Pueblo colonial de El Hatillo", "Playas de Higuerote y Río Chico"]
    },
    "municipios": [
        make_mun("mi-sucre", "Sucre", "miranda", "Petare", "1501", 600378, [("Petare", "Petare", 410000), ("Leoncio Martínez", "Los Dos Caminos", 75000), ("Caucagüita", "Caucagüita", 55000), ("Filas de Mariche", "Mariche", 42000), ("La Dolorita", "La Dolorita", 18378)]),
        make_mun("mi-guaicaipuro", "Guaicaipuro", "miranda", "Los Teques", "1502", 252242, [("Los Teques", "Los Teques", 165000), ("Cecilio Acosta", "San Diego de los Altos", 28000), ("El Jarillo", "El Jarillo", 12000), ("Paracotos", "Paracotos", 18000), ("San Pedro", "San Pedro de los Altos", 15000), ("Tacata", "Tacata", 8242), ("Altagracia de la Montaña", "Altagracia", 6000)]),
        make_mun("mi-baruta", "Baruta", "miranda", "Nuestra Señora del Rosario de Baruta", "1503", 240755, [("Baruta", "Baruta", 185000), ("El Cafetal", "El Cafetal", 38000), ("Las Minas de Baruta", "Las Minas", 17755)]),
        make_mun("mi-plaza", "Plaza", "miranda", "Guarenas", "1504", 209987, [("Guarenas", "Guarenas", 209987)]),
        make_mun("mi-zamora", "Zamora", "miranda", "Guatire", "1505", 187075, [("Guatire", "Guatire", 155000), ("Bolívar", "Araira", 32075)]),
        make_mun("mi-lander", "Tomás Lander", "miranda", "Ocumare del Tuy", "1506", 144947, [("Ocumare del Tuy", "Ocumare del Tuy", 112000), ("La Democracia", "La Democracia", 18000), ("Santa Bárbara", "Santa Bárbara", 14947)]),
        make_mun("mi-independencia", "Independencia", "miranda", "Santa Teresa del Tuy", "1507", 138776, [("Santa Teresa del Tuy", "Santa Teresa del Tuy", 115000), ("El Cartanal", "El Cartanal", 23776)]),
        make_mun("mi-urdaneta", "Urdaneta", "miranda", "Cúa", "1508", 135432, [("Cúa", "Cúa", 118000), ("Nueva Cúa", "Nueva Cúa", 17432)]),
        make_mun("mi-cristobal-rojas", "Cristóbal Rojas", "miranda", "Charallave", "1509", 117888, [("Charallave", "Charallave", 98000), ("Las Brisas", "Las Brisas", 19888)]),
        make_mun("mi-paz-castillo", "Paz Castillo", "miranda", "Santa Lucía", "1510", 111147, [("Santa Lucía", "Santa Lucía", 111147)]),
        make_mun("mi-acevedo", "Acevedo", "miranda", "Caucagua", "1511", 87371, [("Caucagua", "Caucagua", 38000), ("Aragüita", "Aragüita", 14000), ("Arévalo González", "El Clavo", 9000), ("Capaya", "Capaya", 8500), ("El Café", "El Café", 7500), ("Marizapa", "Marizapa", 5500), ("Panaquire", "Panaquire", 3000), ("Ribas", "Tapipa", 1871)]),
        make_mun("mi-los-salias", "Los Salias", "miranda", "San Antonio de los Altos", "1512", 68255, [("San Antonio de los Altos", "San Antonio de los Altos", 68255)]),
        make_mun("mi-paez", "Páez", "miranda", "Río Chico", "1513", 62723, [("Río Chico", "Río Chico", 28000), ("El Guapo", "El Guapo", 14000), ("Paparo", "Paparo", 9500), ("San Fernando del Guapo", "San Fernando", 6500), ("Tacarigua de la Laguna", "Tacarigua", 4723)]),
        make_mun("mi-chacao", "Chacao", "miranda", "Chacao", "1514", 61213, [("Chacao", "Chacao", 61213)]),
        make_mun("mi-brion", "Brión", "miranda", "Higuerote", "1515", 58940, [("Higuerote", "Higuerote", 36000), ("Curiepe", "Curiepe", 14000), ("Tacarigua de Brión", "Tacarigua", 8940)]),
        make_mun("mi-el-hatillo", "El Hatillo", "miranda", "El Hatillo", "1516", 58152, [("El Hatillo", "El Hatillo", 58152)]),
        make_mun("mi-carrizal", "Carrizal", "miranda", "Carrizal", "1517", 51360, [("Carrizal", "Carrizal", 51360)]),
        make_mun("mi-simon-bolivar", "Simón Bolívar", "miranda", "San Antonio de Yare", "1518", 42597, [("San Antonio de Yare", "San Antonio de Yare", 35000), ("San Francisco de Yare", "San Francisco", 7597)]),
        make_mun("mi-buroz", "Buroz", "miranda", "Mamporal", "1519", 27515, [("Mamporal", "Mamporal", 27515)]),
        make_mun("mi-pedro-gual", "Pedro Gual", "miranda", "Cúpira", "1520", 21831, [("Cúpira", "Cúpira", 16000), ("Machurucuto", "Machurucuto", 5831)]),
        make_mun("mi-andres-bello", "Andrés Bello", "miranda", "San José de Barlovento", "1521", 20981, [("San José de Barlovento", "San José de Barlovento", 15000), ("Cumbo", "Cumbo", 5981)])
    ]
})

# 17. MONAGAS (13 municipios) - 905.443
STATES_16_TO_25.append({
    "id": "monagas", "codigo": "MO", "nombre": "Monagas", "capital": "Maturín",
    "gentilicio": "Monaguense", "superficie_km2": 28900, "poblacion_censo_2011": 905443,
    "poblacion_tipo": "Censado", "poblacion_fuente": "INE Censo 2011", "poblacion_año": 2011,
    "total_municipios": 13, "total_parroquias": 44, "latitud": 9.7456, "longitud": -63.1832,
    "descripcion": "Corazón petrolero y gasífero del oriente venezolano, tierra de la Cueva del Guácharo (primer monumento natural de Venezuela), morichales y plantaciones de pino Caribe.",
    "limites": { "norte": "Estado Sucre", "sur": "Estados Bolívar y Anzoátegui (Río Orinoco)", "este": "Estado Delta Amacuro y Golfo de Paria", "oeste": "Estado Anzoátegui" },
    "geografia": {
        "relieve": "Macizo de Caripe en el norte (cuevas cársticas) y sabanas planas de mesas y morichales al sur.",
        "hidrografia": "Ríos Guarapiche, Morichal Largo, Guanipa, San Juan y Tigre.",
        "rios_principales": ["Río Guarapiche", "Río Morichal Largo", "Río San Juan", "Río Guanipa"],
        "clima": "Cálido tropical en las sabanas (24°C a 36°C); templado y fresco en Caripe (16°C a 24°C).",
        "parques_nacionales": ["Parque Nacional El Guácharo", "Parque Nacional Turuépano (límite norte)"]
    },
    "economia_info": {
        "sectores_principales": ["Extracción y procesamiento de petróleo y gas (El Furrial, Jusepín)", "Producción forestal de Pino Caribe (Uverito)", "Agricultura de café, cítricos y hortalizas (Caripe)", "Ganadería de carne y leche"],
        "actividades_productivas": "Mayor centro productor de crudo liviano y mediano del oriente (campo El Furrial), complejo gasífero y bosque de pino plantado más grande del mundo."
    },
    "cultura": {
        "historia_resumen": "Maturín fundada en 1760 por fray Lucas de Zaragoza. Escenario de las cinco batallas heroicas de Maturín en 1813 y 1814.",
        "gastronomia": ["Torta de cazabe con queso", "Sancocho de guaraguara", "Carne asada con casabe", "Dulce de berenjena y toronja"],
        "festividades": ["Fiesta de la Virgen del Valle", "Carnavales de Maturín", "Baile del Mono de Caicara de Maturín (28 de diciembre)"],
        "patrimonio": ["Monumento Natural Cueva del Guácharo", "Catedral Nuestra Señora del Carmen de Maturín", "Caicara de Maturín"]
    },
    "municipios": [
        make_mun("mo-maturin", "Maturín", "monagas", "Maturín", "1601", 542259, [("Alto de Los Godos", "Maturín", 145000), ("Boquerón", "Maturín", 98000), ("Las Cocuizas", "Maturín", 88000), ("San Simón", "Maturín", 95000), ("Santa Cruz", "Maturín", 45000), ("El Corozo", "El Corozo", 18000), ("El Furrial", "El Furrial", 16000), ("Jusepín", "Jusepín", 15000), ("La Pica", "La Pica", 14000), ("San Vicente", "San Vicente", 8259)]),
        make_mun("mo-acosta", "Acosta", "monagas", "San Antonio de Capayacuar", "1602", 19138, [("San Antonio de Maturín", "San Antonio", 14000), ("San Francisco de Maturín", "San Francisco", 5138)]),
        make_mun("mo-aguasay", "Aguasay", "monagas", "Aguasay", "1603", 11850, [("Aguasay", "Aguasay", 11850)]),
        make_mun("mo-bolivar", "Bolívar", "monagas", "Caripito", "1604", 38635, [("Caripito", "Caripito", 38635)]),
        make_mun("mo-caripe", "Caripe", "monagas", "Caripe", "1605", 33738, [("Caripe", "Caripe", 18000), ("El Guácharo", "El Guácharo", 5500), ("La Guanota", "La Guanota", 4200), ("Sabana de Piedra", "Sabana de Piedra", 3500), ("San Agustín", "San Agustín", 1500), ("Teresén", "Teresén", 1038)]),
        make_mun("mo-cedeno", "Cedeño", "monagas", "Caicara de Maturín", "1606", 34463, [("Caicara", "Caicara de Maturín", 21000), ("Areo", "Areo", 5500), ("San Félix de Cantalicio", "San Félix", 4500), ("Viento Fresco", "Viento Fresco", 3463)]),
        make_mun("mo-ezequiel-zamora", "Ezequiel Zamora", "monagas", "Punta de Mata", "1607", 53583, [("Punta de Mata", "Punta de Mata", 42000), ("El Tejero", "El Tejero", 11583)]),
        make_mun("mo-libertador", "Libertador", "monagas", "Temblador", "1608", 48025, [("Temblador", "Temblador", 31000), ("Chaguaramas", "Chaguaramas", 7500), ("Las Alhuacas", "Las Alhuacas", 5000), ("Tabasca", "Tabasca", 4525)]),
        make_mun("mo-piar", "Piar", "monagas", "Aragua de Maturín", "1609", 46610, [("Aragua", "Aragua de Maturín", 24000), ("Aparicio", "Aparicio", 6500), ("Chaguamal", "Chaguamal", 5500), ("El Pinto", "El Pinto", 4500), ("Guanaguana", "Guanaguana", 3500), ("La Toscana", "La Toscana", 1800), ("Taguaya", "Taguaya", 810)]),
        make_mun("mo-punceres", "Punceres", "monagas", "Quiriquire", "1610", 28069, [("Quiriquire", "Quiriquire", 19000), ("Cachipo", "Cachipo", 9069)]),
        make_mun("mo-santa-barbara", "Santa Bárbara", "monagas", "Santa Bárbara", "1611", 9809, [("Santa Bárbara", "Santa Bárbara", 9809)]),
        make_mun("mo-sotillo", "Sotillo", "monagas", "Barrancas del Orinoco", "1612", 24221, [("Barrancas", "Barrancas", 18000), ("Los Barrancos de Fajardo", "Los Barrancos", 6221)]),
        make_mun("mo-uracoa", "Uracoa", "monagas", "Uracoa", "1613", 15043, [("Uracoa", "Uracoa", 15043)])
    ]
})

# 18. NUEVA ESPARTA (11 municipios) - 491.610
STATES_16_TO_25.append({
    "id": "nueva-esparta", "codigo": "NE", "nombre": "Nueva Esparta", "capital": "La Asunción",
    "gentilicio": "Neoespartano/a (Margariteño/a)", "superficie_km2": 1150, "poblacion_censo_2011": 491610,
    "poblacion_tipo": "Censado", "poblacion_fuente": "INE Censo 2011", "poblacion_año": 2011,
    "total_municipios": 11, "total_parroquias": 23, "latitud": 11.0267, "longitud": -63.8628,
    "descripcion": "La Perla del Caribe, conformada por las islas de Margarita, Coche y Cubagua, santuario de la Virgen del Valle, polo turístico internacional y puerto libre comercial.",
    "limites": { "norte": "Mar Caribe", "sur": "Canal de Margarita y Estado Sucre", "este": "Mar Caribe", "oeste": "Mar Caribe" },
    "geografia": {
        "relieve": "Dos secciones montañosas unidas por el istmo de la Laguna de La Restinga (Península de Macanao y Cerro El Copey).",
        "hidrografia": "Ríos de régimen estacional: Asunción, El Valle y San Juan; albuferas marinas de La Restinga y Las Marites.",
        "rios_principales": ["Río Asunción", "Río El Valle", "Río San Juan"],
        "clima": "Seco tropical y semiárido cálido con sol perenne (24°C a 33°C).",
        "parques_nacionales": ["Parque Nacional Laguna de La Restinga", "Parque Nacional Cerro El Copey", "Monumento Natural Laguna de Las Marites", "Monumento Natural Tetas de María Guevara"]
    },
    "economia_info": {
        "sectores_principales": ["Turismo internacional y nacional", "Régimen especial de Puerto Libre comercial", "Pesca marítima artesanal y de altura", "Construcción y servicios"],
        "actividades_productivas": "Principal destino de sol y playa del país, centros comerciales libres de gravámenes, hotelería y gastronomía del mar."
    },
    "cultura": {
        "historia_resumen": "Bautizada Nueva Esparta por la bravura espartana de sus patriotas en la Batalla de Matasiete (1817). Cubagua albergó a Nueva Cádiz (1500), primera ciudad de Sudamérica.",
        "gastronomia": ["Pastel de chucho margariteño", "Empanadas de cazón", "Erizos y ostras frescas", "Fosforera margariteña", "Piñonate de Fuentidueño"],
        "festividades": ["Fiesta de la Virgen del Valle (8 de septiembre, Patrona del Oriente y de la Armada)", "Carnavales de Margarita", "Parranda margariteña"],
        "patrimonio": ["Basílica Menor de Nuestra Señora del Valle", "Castillo San Carlos de Borromeo en Pampatar", "Castillo Santa Rosa en La Asunción", "Fortín de La Galera en Juan Griego"]
    },
    "municipios": [
        make_mun("ne-marino", "Mariño", "nueva-esparta", "Porlamar", "1701", 97667, [("Porlamar", "Porlamar", 97667)]),
        make_mun("ne-garcia", "García", "nueva-esparta", "El Valle del Espíritu Santo", "1702", 68364, [("El Valle", "El Valle del Espíritu Santo", 48000), ("Francisco Fajardo", "Villa Rosa", 20364)]),
        make_mun("ne-diaz", "Díaz", "nueva-esparta", "San Juan Bautista", "1703", 71466, [("San Juan Bautista", "San Juan Bautista", 52000), ("Zabala", "El Yaque", 19466)]),
        make_mun("ne-maneiro", "Maneiro", "nueva-esparta", "Pampatar", "1704", 48952, [("Pampatar", "Pampatar", 32000), ("Aguirre", "Los Robles", 16952)]),
        make_mun("ne-gomez", "Gómez", "nueva-esparta", "Santa Ana", "1705", 37272, [("Santa Ana", "Santa Ana", 16000), ("Bolívar", "Playa El Agua", 9500), ("Guevara", "Tacarigua", 5500), ("Matasiete", "Altagracia", 3500), ("Sucre", "Pedro González", 2772)]),
        make_mun("ne-tubores", "Tubores", "nueva-esparta", "Punta de Piedras", "1706", 36924, [("Punta de Piedras", "Punta de Piedras", 26000), ("Los Baleares", "El Guamache", 10924)]),
        make_mun("ne-marcano", "Marcano", "nueva-esparta", "Juan Griego", "1707", 35696, [("Juan Griego", "Juan Griego", 25000), ("Adrián", "Los Millanes", 10696)]),
        make_mun("ne-arismendi", "Arismendi", "nueva-esparta", "La Asunción", "1708", 28309, [("La Asunción", "La Asunción", 28309)]),
        make_mun("ne-antolin-del-campo", "Antolín del Campo", "nueva-esparta", "La Plaza de Paraguachí", "1709", 28294, [("Antolín del Campo", "Paraguachí", 28294)]),
        make_mun("ne-macanao", "Península de Macanao", "nueva-esparta", "Boca de Río", "1710", 26423, [("Boca de Río", "Boca de Río", 18000), ("San Francisco", "San Francisco de Macanao", 8423)]),
        make_mun("ne-villalba", "Villalba", "nueva-esparta", "San Pedro de Coche", "1711", 12243, [("San Pedro de Coche", "San Pedro", 8500), ("Vicente Fuentes", "Güinima", 3743)])
    ]
})

# 19. PORTUGUESA (14 municipios) - 876.496
STATES_16_TO_25.append({
    "id": "portuguesa", "codigo": "PO", "nombre": "Portuguesa", "capital": "Guanare",
    "gentilicio": "Portugueseño/a", "superficie_km2": 15200, "poblacion_censo_2011": 876496,
    "poblacion_tipo": "Censado", "poblacion_fuente": "INE Censo 2011", "poblacion_año": 2011,
    "total_municipios": 14, "total_parroquias": 41, "latitud": 9.0418, "longitud": -69.7421,
    "descripcion": "Capital espiritual de Venezuela y emporio agroindustrial del país, morada de la Virgen de Coromoto (Patrona de Venezuela) y epicentro cerealero y azucarero.",
    "limites": { "norte": "Estado Lara", "sur": "Estado Barinas", "este": "Estado Cojedes", "oeste": "Estados Trujillo y Lara" },
    "geografia": {
        "relieve": "Piedemonte andino en el norte y fértiles llanuras aluviales de sabana regadas por ríos caudalosos.",
        "hidrografia": "Ríos Portuguesa, Guanare, Acarigua, Boconoíto y Morador.",
        "rios_principales": ["Río Portuguesa", "Río Guanare", "Río Acarigua", "Río Boconoíto"],
        "clima": "Tropical cálido con lluvias abundantes en invierno (23°C a 35°C).",
        "parques_nacionales": ["Parque Nacional Dinira", "Parque Nacional Guache"]
    },
    "economia_info": {
        "sectores_principales": ["Agroindustria cerealera (maíz, arroz, sorgo en Acarigua-Araure)", "Cultivo e industrialización de caña de azúcar", "Producción cafetalera de altura (Biscucuy, Chabasquén)", "Oleaginosas (girasol y ajonjolí)"],
        "actividades_productivas": "Mayor productor nacional de maíz blanco y amarillo, centrales azucareros y silos de almacenamiento de granos."
    },
    "cultura": {
        "historia_resumen": "Guanare fundada en 1591 por Juan Fernández de León. En 1652 tuvo lugar la aparición de la Virgen de Coromoto.",
        "gastronomia": ["Cruzado llanero de res y gallina", "Arepas de maíz pilado", "Queso de mano de Guanarito", "Dulce de toronja y lechosa"],
        "festividades": ["Fiesta de la Virgen de Coromoto (8 y 11 de septiembre)", "Mascaradas de Guanare (Carnaval)", "Toros coleados"],
        "patrimonio": ["Basílica Menor Santuario Nacional de Nuestra Señora de Coromoto", "Catedral de Guanare", "Convento San Francisco", "Templo Votivo de Coromoto"]
    },
    "municipios": [
        make_mun("po-guanare", "Guanare", "portuguesa", "Guanare", "1801", 192644, [("Guanare", "Guanare", 145000), ("Córdoba", "Córdoba", 16000), ("San José de la Montaña", "San José", 12000), ("San Juan de Guanaguanare", "Guanaguanare", 11000), ("Virgen de Coromoto", "Quebrada de la Virgen", 8644)]),
        make_mun("po-paez", "Páez", "portuguesa", "Acarigua", "1802", 177175, [("Acarigua", "Acarigua", 135000), ("Payara", "Payara", 22000), ("Pimpinela", "Pimpinela", 12000), ("Ramón Peraza", "San José de las Majaguas", 8175)]),
        make_mun("po-araure", "Araure", "portuguesa", "Araure", "1803", 151337, [("Araure", "Araure", 128000), ("Río Acarigua", "Río Acarigua", 23337)]),
        make_mun("po-turen", "Turén", "portuguesa", "Villa Bruzual", "1804", 62947, [("Villa Bruzual", "Villa Bruzual", 42000), ("Canelones", "La Misión", 11000), ("Santa Cruz", "Santa Cruz", 6500), ("San Isidro Labrador", "Colonia Agrícola de Turén", 3447)]),
        make_mun("po-ospino", "Ospino", "portuguesa", "Ospino", "1805", 49228, [("Ospino", "Ospino", 32000), ("Aparición", "La Aparición", 11000), ("La Estación", "La Estación", 6228)]),
        make_mun("po-esteller", "Esteller", "portuguesa", "Píritu", "1806", 44945, [("Píritu", "Píritu", 34000), ("Uveral", "Uveral", 10945)]),
        make_mun("po-sucre", "Sucre", "portuguesa", "Biscucuy", "1807", 41037, [("Biscucuy", "Biscucuy", 25000), ("Concepción", "La Concepción", 6500), ("San José de Saguaz", "San José", 4500), ("San Rafael de Palo Alzado", "Palo Alzado", 3000), ("Uvencio Antonio Velásquez", "San José de la Montaña", 1500), ("Villa Rosa", "Villa Rosa", 537)]),
        make_mun("po-guanarito", "Guanarito", "portuguesa", "Guanarito", "1808", 37553, [("Guanarito", "Guanarito", 26000), ("Trinidad de la Capilla", "La Capilla", 6500), ("Divina Pastora", "Morrones", 5053)]),
        make_mun("po-san-genaro", "San Genaro de Boconoíto", "portuguesa", "Boconoíto", "1809", 24418, [("Boconoíto", "Boconoíto", 17000), ("Antolín Tovar", "San Nicolás", 7418)]),
        make_mun("po-monseñor-unda", "Monseñor José Vicente de Unda", "portuguesa", "Chabasquén", "1810", 23744, [("Chabasquén", "Chabasquén", 18000), ("Peña Blanca", "Peña Blanca", 5744)]),
        make_mun("po-agua-blanca", "Agua Blanca", "portuguesa", "Agua Blanca", "1811", 20733, [("Agua Blanca", "Agua Blanca", 20733)]),
        make_mun("po-san-rafael-onoto", "San Rafael de Onoto", "portuguesa", "San Rafael de Onoto", "1812", 17623, [("San Rafael de Onoto", "San Rafael de Onoto", 11000), ("Santa Fe", "Santa Fe", 4200), ("Thermo Morles", "Thermo Morles", 2423)]),
        make_mun("po-santa-rosalia", "Santa Rosalía", "portuguesa", "El Playón", "1813", 16878, [("El Playón", "El Playón", 11500), ("Florida", "Florida", 5378)]),
        make_mun("po-papelon", "Papelón", "portuguesa", "Papelón", "1814", 16191, [("Papelón", "Papelón", 11000), ("Caño Delgadito", "Caño Delgadito", 5191)])
    ]
})

# 20. SUCRE (15 municipios) - 896.291
STATES_16_TO_25.append({
    "id": "sucre", "codigo": "SU", "nombre": "Sucre", "capital": "Cumaná",
    "gentilicio": "Sucrense", "superficie_km2": 11800, "poblacion_censo_2011": 896291,
    "poblacion_tipo": "Censado", "poblacion_fuente": "INE Censo 2011", "poblacion_año": 2011,
    "total_municipios": 15, "total_parroquias": 57, "latitud": 10.4539, "longitud": -64.1826,
    "descripcion": "Primogénita del continente americano, cuna del Gran Mariscal de Ayacucho Antonio José de Sucre y del poeta Andrés Eloy Blanco, con las salinas de Araya y las costas de Mochima y Paria.",
    "limites": { "norte": "Mar Caribe", "sur": "Estados Monagas y Anzoátegui", "este": "Golfo de Paria y Océano Atlántico", "oeste": "Golfo de Cariaco y Estado Anzoátegui" },
    "geografia": {
        "relieve": "Serranías de la Cordillera Oriental, penínsulas de Araya y Paria, golfos de Cariaco y Paria.",
        "hidrografia": "Ríos Manzanares, Cariaco, San Juan y fuentes termales.",
        "rios_principales": ["Río Manzanares", "Río Cariaco", "Río San Juan"],
        "clima": "Árido en Araya; tropical de costa en Cumaná y Carúpano; húmedo de selva en Paria (24°C a 34°C).",
        "parques_nacionales": ["Parque Nacional Mochima (sector oriental)", "Parque Nacional Península de Paria", "Parque Nacional Turuépano"]
    },
    "economia_info": {
        "sectores_principales": ["Pesca marina e industrialización atunera y sardinera", "Salinas marinas de Araya", "Producción cacaotera de Paria", "Turismo histórico y de playas vírgenes"],
        "actividades_productivas": "Mayor flota y procesamiento atunero y pesquero del país, salinas de sal marina y cacao trinitario fino de aroma en Carúpano y Paria."
    },
    "cultura": {
        "historia_resumen": "Cumaná fue fundada en 1515, la primera ciudad fundada en tierra firme americana por europeos. Cuna del Gran Mariscal de Ayacucho.",
        "gastronomia": ["Pastel de chucho", "Pepitonas y mariscos en vinagreta", "Chorizos carupaneros", "Gofio cumanés", "Cacao y chocolates de Paria"],
        "festividades": ["Carnavales Internacionales de Carúpano", "Fiesta de Santa Inés de Cumaná (21 de enero)", "Velorios de Cruz de Mayo"],
        "patrimonio": ["Castillo San Antonio de la Eminencia en Cumaná", "Castillo Real de Santiago de Arroyo de Araya", "Centro Histórico de Cumaná", "Península de Paria"]
    },
    "municipios": [
        make_mun("su-sucre", "Sucre", "sucre", "Cumaná", "1901", 358919, [("Altagracia", "Cumaná", 135000), ("Santa Inés", "Cumaná", 95000), ("Valentín Valiente", "Cumaná", 65000), ("Ayacucho", "Cumaná", 32000), ("San Juan", "San Juan", 14000), ("Raúl Leoni", "Puerto de la Madera", 11000), ("Gran Mariscal", "Playa Grande", 6919)]),
        make_mun("su-bermudez", "Bermúdez", "sucre", "Carúpano", "1902", 138798, [("Santa Catalina", "Carúpano", 52000), ("Santa Rosa", "Carúpano", 35000), ("Bolívar", "Playa Grande", 24000), ("Macarapana", "Macarapana", 15000), ("Santa Teresa", "Carúpano", 12798)]),
        make_mun("su-ribero", "Ribero", "sucre", "Cariaco", "1903", 58192, [("Cariaco", "Cariaco", 32000), ("Catuaro", "Catuaro", 11000), ("Rendón", "Campoma", 7500), ("Santa Cruz", "Santa Cruz", 4500), ("Santa María", "Santa María", 3192)]),
        make_mun("su-montes", "Montes", "sucre", "Cumanacoa", "1904", 53889, [("Cumanacoa", "Cumanacoa", 31000), ("Arenas", "Arenas", 8500), ("Aricagua", "Aricagua", 6500), ("Cocollar", "Cocollar", 4500), ("San Fernando", "San Fernando", 2500), ("San Lorenzo", "San Lorenzo", 889)]),
        make_mun("su-arismendi", "Arismendi", "sucre", "Río Caribe", "1905", 47200, [("Río Caribe", "Río Caribe", 28000), ("Antonio José de Sucre", "El Morro de Puerto Santo", 8500), ("El Morro de Puerto Santo", "Puerto Santo", 5500), ("Puerto Santo", "Puerto Santo", 3200), ("San Juan de las Galdonas", "San Juan", 2000)]),
        make_mun("su-cruz-salmeron", "Cruz Salmerón Acosta", "sucre", "Araya", "1906", 34936, [("Araya", "Araya", 18000), ("Chacopata", "Chacopata", 10500), ("Manicuare", "Manicuare", 6436)]),
        make_mun("su-valdez", "Valdez", "sucre", "Güiria", "1907", 32929, [("Güiria", "Güiria", 21000), ("Bideau", "Río Salado", 5500), ("Cristóbal Colón", "Macuro", 3500), ("Punta de Piedras", "Punta de Piedras", 2929)]),
        make_mun("su-benitez", "Benítez", "sucre", "El Pilar", "1908", 31111, [("El Pilar", "El Pilar", 17000), ("El Rincón", "El Rincón", 6500), ("General Francisco Antonio Vásquez", "Los Arroyos", 4000), ("Guaraúnos", "Guaraúnos", 2200), ("Tunapuicito", "Tunapuicito", 1411)]),
        make_mun("su-andres-eloy-blanco", "Andrés Eloy Blanco", "sucre", "Casanay", "1909", 25652, [("Mariño", "Casanay", 18000), ("Rómulo Gallegos", "Rómulo Gallegos", 7652)]),
        make_mun("su-andres-mata", "Andrés Mata", "sucre", "San José de Aerocuar", "1910", 24948, [("San José de Aerocuar", "San José", 17000), ("Tavera Acosta", "Río Casanay", 7948)]),
        make_mun("su-marino", "Mariño", "sucre", "Irapa", "1911", 22338, [("Irapa", "Irapa", 14000), ("Campo Claro", "Campo Claro", 4000), ("Maraval", "Maraval", 2500), ("San Antonio de Irapa", "San Antonio", 1838)]),
        make_mun("su-bolivar", "Bolívar", "sucre", "Marigüitar", "1912", 21871, [("Marigüitar", "Marigüitar", 21871)]),
        make_mun("su-cajigal", "Cajigal", "sucre", "Yaguaraparo", "1913", 21422, [("Yaguaraparo", "Yaguaraparo", 13000), ("El Paujil", "El Paujil", 5000), ("Libertad", "Río Seco", 3422)]),
        make_mun("su-mejia", "Mejía", "sucre", "San Antonio del Golfo", "1914", 14300, [("San Antonio del Golfo", "San Antonio", 14300)]),
        make_mun("su-libertador", "Libertador", "sucre", "Tunapuy", "1915", 9586, [("Tunapuy", "Tunapuy", 6500), ("Campo Elías", "Campo Elías", 3086)])
    ]
})

# 21. TÁCHIRA (29 municipios) - 1.168.908
STATES_16_TO_25.append({
    "id": "tachira", "codigo": "TA", "nombre": "Táchira", "capital": "San Cristóbal",
    "gentilicio": "Tachirense (Gocho/a)", "superficie_km2": 11100, "poblacion_censo_2011": 1168908,
    "poblacion_tipo": "Censado", "poblacion_fuente": "INE Censo 2011", "poblacion_año": 2011,
    "total_municipios": 29, "total_parroquias": 66, "latitud": 7.7669, "longitud": -72.2250,
    "descripcion": "Puerta de los Andes y frontera más activa de Sudamérica, cuna del café venezolano, tierra de devoción al Santo Cristo de La Grita y la Virgen de la Consolación de Táriba.",
    "limites": { "norte": "Estado Zulia", "sur": "Estado Apure y República de Colombia", "este": "Estados Mérida y Barinas", "oeste": "República de Colombia (Norte de Santander)" },
    "geografia": {
        "relieve": "Cordillera de Los Andes (Depresión del Táchira) que conecta la cuenca del Lago de Maracaibo con los llanos.",
        "hidrografia": "Ríos Torbes, Uribante, Táchira, Doradas y Quinimarí.",
        "rios_principales": ["Río Torbes", "Río Uribante", "Río Táchira", "Río Doradas"],
        "clima": "Desde templado de montaña en San Cristóbal y La Grita (17°C a 26°C) hasta cálido en La Fría y Ureña.",
        "parques_nacionales": ["Parque Nacional Chorro El Indio", "Parque Nacional El Tamá", "Parque Nacional Páramos Batallón y La Negra"]
    },
    "economia_info": {
        "sectores_principales": ["Comercio binacional fronterizo (San Antonio/Ureña)", "Agricultura andina intensiva (hortalizas, papa, café)", "Agroindustria láctea, quesera y embutidos", "Industria textil y calzado"],
        "actividades_productivas": "Mayor flujo de intercambio comercial fronterizo colombo-venezolano, producción de café y verduras de los páramos de Jáuregui."
    },
    "cultura": {
        "historia_resumen": "San Cristóbal fundada en 1561 por Juan Maldonado. Tierra de cinco presidentes venezolanos del siglo XX.",
        "gastronomia": ["Pisca andina", "Pastelitos de yuca y arroz con carne", "Pan tachirense / camaleón", "Morteras y masato de arroz"],
        "festividades": ["Feria Internacional de San Sebastián (FISS en enero)", "Peregrinación al Santo Cristo de La Grita (6 de agosto)", "Fiesta de la Consolación de Táriba (15 de agosto)"],
        "patrimonio": ["Basílica del Espíritu Santo en La Grita", "Basílica de Nuestra Señora de la Consolación de Táriba", "Puente Internacional Simón Bolívar", "Ateneo del Táchira"]
    },
    "municipios": [
        make_mun("ta-san-cristobal", "San Cristóbal", "tachira", "San Cristóbal", "2001", 263765, [("La Concordia", "San Cristóbal", 92000), ("San Juan Bautista", "San Cristóbal", 65000), ("Pedro María Morantes", "San Cristóbal", 58000), ("San Sebastián", "San Cristóbal", 32000), ("Francisco Romero Lobo", "Macanillo", 16765)]),
        make_mun("ta-cardenas", "Cárdenas", "tachira", "Táriba", "2002", 122053, [("Táriba", "Táriba", 88000), ("Amenodoro Rangel Lamús", "Palo Gordo", 22000), ("La Florida", "La Florida", 12053)]),
        make_mun("ta-junin", "Junín", "tachira", "Rubio", "2003", 80000, [("Rubio", "Rubio", 58000), ("Bramón", "Bramón", 14000), ("La Petrólea", "Río Chiquito", 5000), ("Quinimarí", "San Vicente", 3000)]),
        make_mun("ta-bolivar", "Bolívar", "tachira", "San Antonio del Táchira", "2004", 61630, [("Bolívar", "San Antonio del Táchira", 48000), ("Palotal", "Palotal", 8500), ("Isaías Medina Angarita", "Las Dantas", 5130)]),
        make_mun("ta-ayacucho", "Ayacucho", "tachira", "Colón", "2005", 59335, [("Ayacucho", "Colón", 42000), ("Rivas Berti", "San Félix del Táchira", 11000), ("San Pedro del Río", "San Pedro del Río", 6335)]),
        make_mun("ta-pedro-maria-urena", "Pedro María Ureña", "tachira", "Ureña", "2006", 51879, [("Ureña", "Ureña", 44000), ("Nueva Arcadia", "Aguas Calientes", 7879)]),
        make_mun("ta-torbes", "Torbes", "tachira", "San Josecito", "2007", 49577, [("San Josecito", "San Josecito", 49577)]),
        make_mun("ta-garcia-de-hevia", "García de Hevia", "tachira", "La Fría", "2008", 48476, [("La Fría", "La Fría", 36000), ("Boca de Grita", "Boca de Grita", 8500), ("José Antonio Páez", "Orope", 3976)]),
        make_mun("ta-fernandez-feo", "Fernández Feo", "tachira", "San Rafael del Piñal", "2009", 45891, [("San Rafael del Piñal", "San Rafael del Piñal", 32000), ("Alberto Adriani", "Puerto Vivas", 8000), ("Santo Domingo", "Santo Domingo", 5891)]),
        make_mun("ta-guasimos", "Guásimos", "tachira", "Palmira", "2010", 43236, [("Palmira", "Palmira", 43236)]),
        make_mun("ta-jauregui", "Jáuregui", "tachira", "La Grita", "2011", 41000, [("La Grita", "La Grita", 31000), ("Emilio Constantino Guerrero", "Pueblo Hondo", 6500), ("Monseñor Miguel Antonio Salas", "Sabana Grande", 3500)]),
        make_mun("ta-independencia", "Independencia", "tachira", "Capacho Nuevo", "2012", 36993, [("Capacho Nuevo", "Capacho Nuevo", 28000), ("Juan Germán Roscio", "El Valle", 5500), ("Román Cárdenas", "Peribeca", 3493)]),
        make_mun("ta-cordoba", "Córdoba", "tachira", "Santa Ana del Táchira", "2013", 33124, [("Santa Ana del Táchira", "Santa Ana", 33124)]),
        make_mun("ta-panamericano", "Panamericano", "tachira", "Coloncito", "2014", 32189, [("Coloncito", "Coloncito", 24000), ("La Palmita", "La Palmita", 8189)]),
        make_mun("ta-libertad", "Libertad", "tachira", "Capacho Viejo", "2015", 27547, [("Capacho Viejo", "Capacho Viejo", 21000), ("Cipriano Castro", "Hato de la Virgen", 4200), ("Manuel Felipe Rugeles", "El Zumbador", 2347)]),
        make_mun("ta-libertador", "Libertador", "tachira", "Abejales", "2016", 22483, [("Abejales", "Abejales", 14000), ("Doradas", "El Milagro", 4500), ("Emeterio Ochoa", "Puerto Nuevo", 2500), ("San Joaquín de Navay", "San Joaquín", 1483)]),
        make_mun("ta-andres-bello", "Andrés Bello", "tachira", "Cordero", "2017", 20358, [("Cordero", "Cordero", 20358)]),
        make_mun("ta-uribante", "Uribante", "tachira", "Pregonero", "2018", 20106, [("Pregonero", "Pregonero", 13000), ("Cárdenas", "La Fundación", 3500), ("Juan Pablo Peñaloza", "Laguna de García", 2200), ("Potosí", "Potosí", 1406)]),
        make_mun("ta-michelena", "Michelena", "tachira", "Michelena", "2019", 19547, [("Michelena", "Michelena", 19547)]),
        make_mun("ta-samuel-dario", "Samuel Darío Maldonado", "tachira", "La Tendida", "2020", 17911, [("La Tendida", "La Tendida", 12000), ("Boconó", "Boconó", 3500), ("Hernández", "Hernández", 2411)]),
        make_mun("ta-lobatera", "Lobatera", "tachira", "Lobatera", "2021", 13558, [("Lobatera", "Lobatera", 9500), ("Constitución", "Borotá", 4058)]),
        make_mun("ta-seboruco", "Seboruco", "tachira", "Seboruco", "2022", 10064, [("Seboruco", "Seboruco", 10064)]),
        make_mun("ta-antonio-romulo-costa", "Antonio Rómulo Costa", "tachira", "Las Mesas", "2023", 10061, [("Las Mesas", "Las Mesas", 10061)]),
        make_mun("ta-jose-maria-vargas", "José María Vargas", "tachira", "El Cobre", "2024", 9879, [("El Cobre", "El Cobre", 9879)]),
        make_mun("ta-san-judas-tadeo", "San Judas Tadeo", "tachira", "Umuquena", "2025", 7649, [("Umuquena", "Umuquena", 7649)]),
        make_mun("ta-sucre", "Sucre", "tachira", "Queniquea", "2026", 7320, [("Queniquea", "Queniquea", 4800), ("Eleazar López Contreras", "Monte Carmelo", 1500), ("San Pablo", "San Pablo", 1020)]),
        make_mun("ta-rafael-urdaneta", "Rafael Urdaneta", "tachira", "Delicias", "2027", 5905, [("Delicias", "Delicias", 5905)]),
        make_mun("ta-francisco-de-miranda", "Francisco de Miranda", "tachira", "San José de Bolívar", "2028", 4127, [("San José de Bolívar", "San José de Bolívar", 4127)]),
        make_mun("ta-simon-rodriguez", "Simón Rodríguez", "tachira", "San Simón", "2029", 2445, [("San Simón", "San Simón", 2445)])
    ]
})

# 22. TRUJILLO (20 municipios) - 686.367
STATES_16_TO_25.append({
    "id": "trujillo", "codigo": "TR", "nombre": "Trujillo", "capital": "Trujillo",
    "gentilicio": "Trujillano/a", "superficie_km2": 7400, "poblacion_censo_2011": 686367,
    "poblacion_tipo": "Censado", "poblacion_fuente": "INE Censo 2011", "poblacion_año": 2011,
    "total_municipios": 20, "total_parroquias": 93, "latitud": 9.3667, "longitud": -70.4333,
    "descripcion": "Tierra de paz y encanto, vigilada por el Monumento a la Virgen de la Paz (el más alto de América), cuna del beato Dr. José Gregorio Hernández en Isnotú y de los Tratados de Armisticio.",
    "limites": { "norte": "Estados Zulia y Lara", "sur": "Estados Mérida y Barinas", "este": "Estados Portuguesa y Lara", "oeste": "Estado Zulia y Lago de Maracaibo" },
    "geografia": {
        "relieve": "Serranía de Trujillo (ramal de la Cordillera de Mérida) que desciende a la planicie del Lago de Maracaibo.",
        "hidrografia": "Ríos Motatán, Boconó, Castán, Carache y desembocaduras en el Lago de Maracaibo.",
        "rios_principales": ["Río Motatán", "Río Boconó", "Río Castán", "Río Carache"],
        "clima": "Pisos térmicos desde templado fresco en Trujillo y Boconó (17°C a 25°C) hasta cálido en Valera y Sabana de Mendoza.",
        "parques_nacionales": ["Parque Nacional Guaramacal (General Cruz Carrillo)", "Parque Nacional Dinira"]
    },
    "economia_info": {
        "sectores_principales": ["Agricultura de café, fresas, hortalizas y plátano", "Comercio andino-occidental en Valera", "Turismo religioso (Santuario de Isnotú y Virgen de la Paz)", "Industria agroalimentaria y panela"],
        "actividades_productivas": "Producción cafetalera de alta calidad en Boconó, hortalizas de piso alto, comercio interregional en Valera."
    },
    "cultura": {
        "historia_resumen": "Fundada en 1557 por Diego García de Paredes. Escenario de la Proclama de Guerra a Muerte (1813) y de los Tratados de Armisticio y Regularización de la Guerra (1820).",
        "gastronomia": ["Mojo trujillano con huevo y queso", "Carabinas trujillanas", "Pastelitos de queso con bocadillo", "Chicha andina y currunchete"],
        "festividades": ["Fiesta del Beato José Gregorio Hernández en Isnotú (26 de octubre)", "Fiesta de Nuestra Señora de la Paz (24 de enero)", "Romería de los Pastores de San Miguel de Boconó"],
        "patrimonio": ["Monumento a la Virgen de la Paz (46,72 metros de altura)", "Santuario del Dr. José Gregorio Hernández en Isnotú", "Ateneo de Boconó", "Catedral de Trujillo"]
    },
    "municipios": [
        make_mun("tr-valera", "Valera", "trujillo", "Valera", "2101", 136129, [("Juan Ignacio Montilla", "Valera", 48000), ("La Beatriz", "Valera", 32000), ("Mercedes Díaz", "Valera", 28000), ("San Luis", "Valera", 18000), ("Mendoza Fría", "Mendoza", 6000), ("La Puerta", "La Puerta", 4129)]),
        make_mun("tr-bocono", "Boconó", "trujillo", "Boconó", "2102", 83377, [("Boconó", "Boconó", 38000), ("El Carmen", "Boconó", 18000), ("Mosquey", "Mosquey", 8500), ("Ayacucho", "Batatal", 6000), ("Burbusay", "Burbusay", 4500), ("General Ribas", "Las Mesitas", 3500), ("Guaramacal", "Guaramacal", 2500), ("Monseñor Jáuregui", "Niquitao", 1500), ("Rafael Rangel", "San Rafael", 877)]),
        make_mun("tr-trujillo", "Trujillo", "trujillo", "Trujillo", "2103", 64018, [("Matriz", "Trujillo", 24000), ("Chiquinquirá", "Trujillo", 18000), ("Cristóbal Mendoza", "Trujillo", 11000), ("Cruz Carrillo", "Trujillo", 6000), ("Monseñor Carrillo", "Trujillo", 3500), ("Andrés Linares", "San Lázaro", 1000), ("Tres Esquinas", "Tres Esquinas", 518)]),
        make_mun("tr-san-rafael-carvajal", "San Rafael de Carvajal", "trujillo", "Carvajal", "2104", 55596, [("Carvajal", "Carvajal", 32000), ("Campo Alegre", "Campo Alegre", 12000), ("Antonio Nicolás Briceño", "El Ceibal", 7500), ("José Leonardo Suárez", "San Genaro", 4096)]),
        make_mun("tr-urdaneta", "Urdaneta", "trujillo", "La Quebrada", "2105", 34200, [("La Quebrada", "La Quebrada", 14000), ("Cabimbú", "Cabimbú", 7500), ("Jajó", "Jajó", 5500), ("La Mesa de Esnujaque", "La Mesa", 4200), ("Santiago", "Santiago", 2000), ("Tuñame", "Tuñame", 1000)]),
        make_mun("tr-pampan", "Pampán", "trujillo", "Pampán", "2106", 34020, [("Pampán", "Pampán", 18000), ("Flor de Patria", "Flor de Patria", 8500), ("La Paz", "Monay", 5000), ("Santa Ana", "Santa Ana", 2520)]),
        make_mun("tr-sucre", "Sucre", "trujillo", "Sabana de Mendoza", "2107", 30638, [("Sabana de Mendoza", "Sabana de Mendoza", 19000), ("El Paraíso", "El Paraíso", 5500), ("Junín", "Junín", 3500), ("Valmore Rodríguez", "Valmore Rodríguez", 2638)]),
        make_mun("tr-carache", "Carache", "trujillo", "Carache", "2108", 27818, [("Carache", "Carache", 14000), ("Cuicas", "Cuicas", 6500), ("La Concepción", "La Concepción", 3500), ("Panamericana", "Zapatero", 2500), ("Santa Cruz", "Santa Cruz", 1318)]),
        make_mun("tr-escuque", "Escuque", "trujillo", "Escuque", "2109", 27040, [("Escuque", "Escuque", 16000), ("La Unión", "El Alto Escuque", 5500), ("Sabana Libre", "Sabana Libre", 3500), ("Santa Rita", "Santa Rita", 2040)]),
        make_mun("tr-miranda", "Miranda", "trujillo", "El Dividive", "2110", 26680, [("El Dividive", "El Dividive", 14000), ("Agua Santa", "Agua Santa", 5500), ("Agua Caliente", "Agua Caliente", 4000), ("El Cenizo", "El Cenizo", 2000), ("Valerita", "Valerita", 1180)]),
        make_mun("tr-candelaria", "Candelaria", "trujillo", "Chejendé", "2111", 26110, [("Chejendé", "Chejendé", 11000), ("Arnoldo Gabaldón", "Las Mesitas", 5000), ("Bolivia", "Bolivia", 4200), ("Carrillo", "Carrillo", 3000), ("Cegarra", "Cegarra", 1800), ("Manuel Salvador Ulloa", "Toro", 1110)]),
        make_mun("tr-rafael-rangel", "Rafael Rangel", "trujillo", "Betijoque", "2112", 22434, [("Betijoque", "Betijoque", 13000), ("José Gregorio Hernández", "Isnotú", 5500), ("La Pueblita", "La Pueblita", 2500), ("Los Cedros", "Los Cedros", 1434)]),
        make_mun("tr-pampanito", "Pampanito", "trujillo", "Pampanito", "2113", 22164, [("Pampanito", "Pampanito", 14000), ("La Concepción", "La Concepción", 5200), ("Pampanito II", "Pampanito II", 2964)]),
        make_mun("tr-motatan", "Motatán", "trujillo", "Motatán", "2114", 19782, [("Motatán", "Motatán", 14000), ("El Baño", "El Baño", 3500), ("Jalisco", "Jalisco", 2282)]),
        make_mun("tr-la-ceiba", "La Ceiba", "trujillo", "Santa Apolonia", "2115", 17277, [("Santa Apolonia", "Santa Apolonia", 9000), ("El Progreso", "El Progreso", 4200), ("La Ceiba", "La Ceiba", 2500), ("Tres de Febrero", "Tres de Febrero", 1577)]),
        make_mun("tr-andres-bello", "Andrés Bello", "trujillo", "Santa Isabel", "2116", 15610, [("Santa Isabel", "Santa Isabel", 9000), ("Araguaney", "Araguaney", 3500), ("El Jagüito", "El Jagüito", 2000), ("La Esperanza", "La Esperanza", 1110)]),
        make_mun("tr-bolivar", "Bolívar", "trujillo", "Sabana Grande", "2117", 14880, [("Sabana Grande", "Sabana Grande", 9500), ("Cheregüé", "Cheregüé", 3500), ("Granados", "Granados", 1880)]),
        make_mun("tr-monte-carmelo", "Monte Carmelo", "trujillo", "Monte Carmelo", "2118", 13351, [("Monte Carmelo", "Monte Carmelo", 8500), ("Buena Vista", "Buena Vista", 3200), ("Santa María del Horcón", "El Horcón", 1651)]),
        make_mun("tr-juan-vicente-campo-elias", "Juan Vicente Campo Elías", "trujillo", "Campo Elías", "2119", 5331, [("Campo Elías", "Campo Elías", 3800), ("Arnoldo Gabaldón", "Batatal", 1531)]),
        make_mun("tr-jose-felipe-marquez", "José Felipe Márquez Cañizalez", "trujillo", "El Paradero", "2120", 4512, [("El Paradero", "El Paradero", 2800), ("Antonio José de Sucre", "El Albarico", 1100), ("El Socorro", "El Socorro", 612)])
    ]
})

# 23. YARACUY (14 municipios) - 600.852
STATES_16_TO_25.append({
    "id": "yaracuy", "codigo": "YA", "nombre": "Yaracuy", "capital": "San Felipe",
    "gentilicio": "Yaracuyano/a", "superficie_km2": 7100, "poblacion_censo_2011": 600852,
    "poblacion_tipo": "Censado", "poblacion_fuente": "INE Censo 2011", "poblacion_año": 2011,
    "total_municipios": 14, "total_parroquias": 21, "latitud": 10.3394, "longitud": -68.7428,
    "descripcion": "Tierra de mitos y leyendas al pie del macizo de María Lionza en Sorte, emporio agroindustrial y verde valle fértil regado por el Río Yaracuy.",
    "limites": { "norte": "Estado Falcón", "sur": "Estado Portuguesa", "este": "Estados Carabobo y Cojedes", "oeste": "Estado Lara" },
    "geografia": {
        "relieve": "Valle fértil de Yaracuy entre la sierra de Aroa y el macizo de Nirgua.",
        "hidrografia": "Ríos Yaracuy, Aroa, Yurubí y Guama.",
        "rios_principales": ["Río Yaracuy", "Río Aroa", "Río Yurubí"],
        "clima": "Tropical húmedo y templado agradable (22°C a 32°C).",
        "parques_nacionales": ["Parque Nacional Yurubí", "Monumento Natural Cerro María Lionza (Montaña de Sorte)"]
    },
    "economia_info": {
        "sectores_principales": ["Cultivo y procesamiento de caña de azúcar (Central Azucarero Santa Clara)", "Producción citrícola (naranja), plátano y aguacate", "Avicultura y porcicultura", "Turismo ecológico y místico"],
        "actividades_productivas": "Mayor productor nacional de naranjas, harinas y azúcar refinada en Chivacoa y Yaritagua."
    },
    "cultura": {
        "historia_resumen": "San Felipe fundada en 1729 tras obtener Cédula Real de Felipe V. Tierra de ricas tradiciones indígenas y afrovenezolanas.",
        "gastronomia": ["Pastel de plátano yaracuyano", "Falda nirgüeña", "Hallacas de quinchoncho", "Dulce de naranja agria con queso"],
        "festividades": ["Fiesta de San Felipe Apóstol", "Romería mística a la Montaña de Sorte (12 de octubre)", "Parranda de San Juan en Farriar y Veroes"],
        "patrimonio": ["Parque de la Exótica Flora Tropical", "Monumento Natural Montaña de Sorte", "Catedral de San Felipe", "Minas de Aroa (propiedad del Libertador Simón Bolívar)"]
    },
    "municipios": [
        make_mun("ya-pena", "Peña", "yaracuy", "Yaritagua", "2201", 101620, [("Yaritagua", "Yaritagua", 88000), ("San Andrés", "San Andrés", 13620)]),
        make_mun("ya-san-felipe", "San Felipe", "yaracuy", "San Felipe", "2202", 100759, [("San Felipe", "San Felipe", 78000), ("Albarico", "Albarico", 14000), ("San Javier", "San Javier", 8759)]),
        make_mun("ya-bruzual", "Bruzual", "yaracuy", "Chivacoa", "2203", 69732, [("Chivacoa", "Chivacoa", 58000), ("Campo Elías", "Campo Elías", 11732)]),
        make_mun("ya-nirgua", "Nirgua", "yaracuy", "Nirgua", "2204", 58932, [("Nirgua", "Nirgua", 45000), ("Salóm", "Salóm", 9000), ("Temerla", "Temerla", 4932)]),
        make_mun("ya-independencia", "Independencia", "yaracuy", "Independencia", "2205", 57811, [("Independencia", "Independencia", 57811)]),
        make_mun("ya-cocorote", "Cocorote", "yaracuy", "Cocorote", "2206", 41481, [("Cocorote", "Cocorote", 41481)]),
        make_mun("ya-bolivar", "Bolívar", "yaracuy", "Aroa", "2207", 31897, [("Aroa", "Aroa", 31897)]),
        make_mun("ya-veroes", "Veroes", "yaracuy", "Farriar", "2208", 28783, [("Farriar", "Farriar", 18000), ("El Guayabo", "El Guayabo", 10783)]),
        make_mun("ya-urachiche", "Urachiche", "yaracuy", "Urachiche", "2209", 21997, [("Urachiche", "Urachiche", 21997)]),
        make_mun("ya-aristides-bastidas", "Arístides Bastidas", "yaracuy", "San Pablo", "2210", 20485, [("San Pablo", "San Pablo", 20485)]),
        make_mun("ya-jose-antonio-paez", "José Antonio Páez", "yaracuy", "Sabaneta", "2211", 19693, [("Sabaneta", "Sabaneta", 19693)]),
        make_mun("ya-sucre", "Sucre", "yaracuy", "Guama", "2212", 18995, [("Guama", "Guama", 18995)]),
        make_mun("ya-la-trinidad", "La Trinidad", "yaracuy", "Boraure", "2213", 15487, [("Boraure", "Boraure", 15487)]),
        make_mun("ya-manuel-monge", "Manuel Monge", "yaracuy", "Yumare", "2214", 13180, [("Yumare", "Yumare", 13180)])
    ]
})

# 24. ZULIA (21 municipios) - 3.704.404
STATES_16_TO_25.append({
    "id": "zulia", "codigo": "ZU", "nombre": "Zulia", "capital": "Maracaibo",
    "gentilicio": "Zuliano/a (Maracucho/a)", "superficie_km2": 63100, "poblacion_censo_2011": 3704404,
    "poblacion_tipo": "Censado", "poblacion_fuente": "INE Censo 2011", "poblacion_año": 2011,
    "total_municipios": 21, "total_parroquias": 110, "latitud": 10.6427, "longitud": -71.6125,
    "descripcion": "El estado más poblado de Venezuela y cuna de la industria petrolera nacional, coronado por el Lago de Maracaibo, el Puente General Rafael Urdaneta, la Virgen de Chiquinquirá (La Chinita) y el fenómeno mundial del Relámpago del Catatumbo.",
    "limites": { "norte": "Golfo de Venezuela y Mar Caribe", "sur": "Estados Mérida y Táchira", "este": "Estados Falcón, Lara y Trujillo", "oeste": "República de Colombia (La Guajira y Cesar)" },
    "geografia": {
        "relieve": "Cuenca del Lago de Maracaibo flanqueada por la Sierra de Perijá en el oeste y serranías de Lara-Falcón al este.",
        "hidrografia": "Lago de Maracaibo (el más extenso de Sudamérica con 13.210 km²) y ríos Catatumbo, Escalante, Chama, Santa Ana y Limón.",
        "rios_principales": ["Río Catatumbo", "Río Escalante", "Río Chama", "Río Santa Ana", "Río Limón"],
        "clima": "Cálido tropical y muy caluroso (26°C a 38°C); fresco en la Sierra de Perijá.",
        "parques_nacionales": ["Parque Nacional Sierra de Perijá", "Parque Nacional Ciénagas del Catatumbo"]
    },
    "economia_info": {
        "sectores_principales": ["Industria petrolera y petroquímica (Costa Oriental del Lago y El Tablazo)", "Ganadería bovina de doble propósito (carne y leche de Machiques y La Villa)", "Comercio internacional e importaciones portuarias", "Producción platanera y agroindustrial del Sur del Lago"],
        "actividades_productivas": "Mayor productor lácteo y de plátanos de Venezuela; campos petroleros históricos de Tía Juana, Lagunillas, Bachaquero y Boscán; Complejo Petroquímico Ana María Campos."
    },
    "cultura": {
        "historia_resumen": "Alonso de Ojeda bautizó a Venezuela en 1499 al divisar los palafitos del Lago. Maracaibo selló la independencia en la Batalla Naval del Lago el 24 de julio de 1823.",
        "gastronomia": ["Patacón maracucho con pernil o carne mechada", "Mandocas con queso blanco y mantequilla", "Chivo en coco", "Yoyo de plátano", "Cepillao maracucho"],
        "festividades": ["Feria Internacional de la Chinita (noviembre)", "Amanecer Gaitero y Día de la Gaita Zuliana", "Relámpago del Catatumbo (Récord Guinness)"],
        "patrimonio": ["Basílica de Nuestra Señora de Chiquinquirá", "Puente General Rafael Urdaneta sobre el Lago", "Teatro Baralt", "Tranvía de Maracaibo", "Calle Carabobo"]
    },
    "municipios": [
        make_mun("zu-maracaibo", "Maracaibo", "zulia", "Maracaibo", "2401", 1459448, [
            ("Chiquinquirá", "Maracaibo", 95000), ("Bolívar", "Maracaibo", 85000), ("Olegario Villalobos", "Maracaibo", 115000),
            ("Santa Lucía", "Maracaibo", 68000), ("Coquivacoa", "Maracaibo", 125000), ("Juana de Ávila", "Maracaibo", 98000),
            ("Idelfonso Vásquez", "Maracaibo", 135000), ("Venancio Pulgar", "Maracaibo", 142000), ("Antonio Borjas Romero", "Maracaibo", 118000),
            ("San Isidro", "Maracaibo", 45000), ("Francisco Eugenio Bustamante", "Maracaibo", 175000), ("Luis Hurtado Higuera", "Maracaibo", 88000),
            ("Manuel Dagnino", "Maracaibo", 75000), ("Cristo de Aranza", "Maracaibo", 92000), ("Cecilio Acosta", "Maracaibo", 82000),
            ("Cacique Mara", "Maracaibo", 98000), ("Raúl Leoni", "Maracaibo", 78000), ("Caracciolo Parra Pérez", "Maracaibo", 44448)
        ]),
        make_mun("zu-san-francisco", "San Francisco", "zulia", "San Francisco", "2402", 446757, [("San Francisco", "San Francisco", 145000), ("Domitila Flores", "San Francisco", 112000), ("El Bajo", "El Bajo", 35000), ("Francisco Ochoa", "Sierra Maestra", 62000), ("Los Cortijos", "Los Cortijos", 42000), ("Marcial Hernández", "Sur América", 38000), ("José Domingo Rus", "El Silencio", 12757)]),
        make_mun("zu-cabimas", "Cabimas", "zulia", "Cabimas", "2403", 263056, [("Ambrosio", "Cabimas", 58000), ("Carmen Herrera", "Cabimas", 42000), ("La Rosa", "Cabimas", 38000), ("Germán Ríos Linares", "Cabimas", 48000), ("San Benito", "Cabimas", 32000), ("Rómulo Betancourt", "Cabimas", 25000), ("Jorge Hernández", "Cabimas", 12000), ("Arístides Calvani", "Palito Blanco", 5000), ("Punta Gorda", "Punta Gorda", 3056)]),
        make_mun("zu-lagunillas", "Lagunillas", "zulia", "Ciudad Ojeda", "2404", 203342, [("Alonso de Ojeda", "Ciudad Ojeda", 125000), ("Libertad", "Ciudad Ojeda", 38000), ("Eleazar López Contreras", "El Danto", 22000), ("Campo Lara", "Campo Lara", 12000), ("Venezuela", "Lagunillas", 6342)]),
        make_mun("zu-mara", "Mara", "zulia", "San Rafael de El Moján", "2405", 202663, [("San Rafael", "El Moján", 72000), ("La Sierrita", "La Sierrita", 45000), ("Las Parcelas", "Las Parcelas", 32000), ("Luis de Vicente", "Carrasquero", 28000), ("Monseñor Marcos Sergio Godoy", "Cachirí", 12000), ("Ricaurte", "Santa Cruz de Mara", 10000), ("Tamare", "Tamare", 3663)]),
        make_mun("zu-colon", "Colón", "zulia", "San Carlos del Zulia", "2406", 128729, [("San Carlos del Zulia", "San Carlos", 65000), ("Santa Bárbara", "Santa Bárbara", 38000), ("Moralito", "El Moralito", 14000), ("Santa Cruz del Zulia", "Santa Cruz", 7000), ("Urribarrí", "Concha", 4729)]),
        make_mun("zu-machiques", "Machiques de Perijá", "zulia", "Machiques", "2407", 122734, [("Machiques", "Machiques", 82000), ("Bartolomé de las Casas", "Las Piedras", 22000), ("Libertad", "San José", 12000), ("Río Negro", "Río Negro", 6734)]),
        make_mun("zu-jesus-enrique-lossada", "Jesús Enrique Lossada", "zulia", "La Concepción", "2408", 118756, [("La Concepción", "La Concepción", 75000), ("San José", "San José", 24000), ("Mariano Parra León", "Jobo Alto", 12000), ("José Ramón Yépez", "La Paz", 7756)]),
        make_mun("zu-baralt", "Baralt", "zulia", "San Timoteo", "2409", 89847, [("San Timoteo", "San Timoteo", 32000), ("General Urdaneta", "Mene Grande", 28000), ("Libertador", "Pueblo Nuevo", 14000), ("Manuel Guanipa Matos", "El Venado", 11000), ("Marcelino Sanabria", "El Tigre", 4847)]),
        make_mun("zu-miranda", "Miranda", "zulia", "Los Puertos de Altagracia", "2410", 88835, [("Altagracia", "Los Puertos", 48000), ("Faría", "Quisiro", 16000), ("Ana María Campos", "El Mecocal", 12000), ("San Antonio", "El Consejo", 8000), ("San José", "Sabaneta de Palma", 4835)]),
        make_mun("zu-rosario-de-perija", "Rosario de Perijá", "zulia", "La Villa del Rosario", "2411", 85479, [("El Rosario", "La Villa del Rosario", 62000), ("Donaldo García", "Barranquitas", 14000), ("Sixto Zambrano", "San Ignacio", 9479)]),
        make_mun("zu-la-canada", "La Cañada de Urdaneta", "zulia", "Concepción", "2412", 82210, [("Concepción", "Concepción", 38000), ("Andrés Bello", "Potreritos", 16000), ("Chiquinquirá", "La Ensenada", 14000), ("El Carmelo", "El Carmelo", 9000), ("Potreritos", "Potreritos", 5210)]),
        make_mun("zu-guajira", "Guajira", "zulia", "Sinamaica", "2413", 65545, [("Sinamaica", "Sinamaica", 28000), ("Alta Guajira", "Cojoro", 16000), ("Elías Sánchez Rubio", "El Molinete", 12000), ("Guajira", "Paraguaipoa", 9545)]),
        make_mun("zu-sucre", "Sucre", "zulia", "Bobures", "2414", 60667, [("Bobures", "Bobures", 22000), ("Gibraltar", "Gibraltar", 14000), ("Heras", "San José de Heras", 11000), ("Monseñor Arturo Álvarez", "Santa María", 8000), ("Rómulo Gallegos", "Caja Seca", 5667)]),
        make_mun("zu-santa-rita", "Santa Rita", "zulia", "Santa Rita", "2415", 52677, [("Santa Rita", "Santa Rita", 31000), ("El Mene", "El Mene", 12000), ("Pedro Lucas Urribarrí", "Puerto Escondido", 6000), ("José Cenobio Urribarrí", "Palmarejo", 3677)]),
        make_mun("zu-valmore-rodriguez", "Valmore Rodríguez", "zulia", "Bachaquero", "2416", 52624, [("Rafael Urdaneta", "Bachaquero", 35000), ("La Victoria", "Bachaquero", 12000), ("Raúl Cuenca", "El Corozo", 5624)]),
        make_mun("zu-simon-bolivar", "Simón Bolívar", "zulia", "Tía Juana", "2417", 43831, [("Manuel Manrique", "Tía Juana", 28000), ("Rafael María Baralt", "San Isidro", 9500), ("Rafael Urdaneta", "Tía Juana", 6331)]),
        make_mun("zu-catatumbo", "Catatumbo", "zulia", "Encontrados", "2418", 40702, [("Encontrados", "Encontrados", 31000), ("Udón Pérez", "El Guayabo", 9702)]),
        make_mun("zu-francisco-javier-pulgar", "Francisco Javier Pulgar", "zulia", "Pueblo Nuevo El Chivo", "2419", 33942, [("Carlos Quevedo", "Cuatro Esquinas", 14000), ("Francisco Javier Pulgar", "El Chivo", 12000), ("Simón Rodríguez", "Pueblo Nuevo", 5000), ("Agustín Codazzi", "La Ceibita", 2942)]),
        make_mun("zu-jesus-maria-semprun", "Jesús María Semprún", "zulia", "Casigua El Cubo", "2420", 30484, [("Jesús María Semprún", "Casigua El Cubo", 22000), ("Barí", "El Cruce", 8484)]),
        make_mun("zu-almirante-padilla", "Almirante Padilla", "zulia", "El Toro", "2421", 11603, [("Isla de Toas", "El Toro", 8200), ("Monagas", "Isla de San Carlos", 3403)])
    ]
})

# 25. DEPENDENCIAS FEDERALES (Régimen Insular Federal Especial) - 2.177
STATES_16_TO_25.append({
    "id": "dependencias-federales", "codigo": "DF", "nombre": "Dependencias Federales", "capital": "Gran Roque (Archipiélago Los Roques)",
    "gentilicio": "Insular", "superficie_km2": 342, "poblacion_censo_2011": 2177,
    "poblacion_tipo": "Censado", "poblacion_fuente": "INE Censo 2011", "poblacion_año": 2011,
    "total_municipios": 0, "total_parroquias": 0, "latitud": 11.9500, "longitud": -66.6833,
    "descripcion": "Conjunto de 311 islas, islotes y cayos en el Mar Caribe bajo soberanía directa de la República, destacando el Parque Nacional Archipiélago Los Roques, La Tortuga, La Orchila, Isla de Aves y Los Testigos.",
    "limites": { "norte": "Mar Caribe (Límites con Antillas Neerlandesas, República Dominicana y EE.UU./Puerto Rico)", "sur": "Costas continentales de Venezuela", "este": "Océano Atlántico y Mar Caribe", "oeste": "Golfo de Venezuela y Mar Caribe" },
    "geografia": {
        "relieve": "Atolones coralinos, islas rocosas, cayos arenosos y barreras de arrecifes en aguas turquesas del Caribe.",
        "hidrografia": "Albuferas salinas, lagunas arrecifales protegidas y Mar Caribe abierto.",
        "rios_principales": ["Sin cursos fluviales continentales permanentes; lagunas salinas y marinas"],
        "clima": "Cálido tropical seco marino con brisa constante de los vientos alisios (25°C a 31°C).",
        "parques_nacionales": ["Parque Nacional Archipiélago Los Roques"]
    },
    "economia_info": {
        "sectores_principales": ["Turismo internacional y náutico exclusivo (Los Roques)", "Pesca artesanal de langosta espinosa y botuto", "Investigación científica y oceanográfica", "Resguardo de la soberanía marítima"],
        "actividades_productivas": "Ecoturismo de buceo y kitesurf de clase mundial, pesca regulada de langosta y presencia de la Armada Bolivariana."
    },
    "cultura": {
        "historia_resumen": "Islas descubiertas por los navegantes españoles en el siglo XVI. Organizadas bajo régimen especial de Dependencias Federales en 1938.",
        "gastronomia": ["Langosta espinosa a la plancha", "Pescado frito del día", "Ceviche caribeño", "Empanadas de mariscos"],
        "festividades": ["Fiesta de la Virgen del Valle (Gran Roque)", "Apertura de la temporada de langosta (noviembre)", "Día de la Soberanía Marítima"],
        "patrimonio": ["Faro Holandés del Gran Roque (1870)", "Arrecifes coralinos de Los Roques", "Base Científica Isla de Aves", "Isla La Tortuga"]
    },
    "municipios": [
        make_mun("df-los-roques", "Territorio Insular Miranda (Los Roques)", "dependencias-federales", "Gran Roque", "2501", 2177, [
            ("Gran Roque", "Gran Roque", 2177)
        ])
    ]
})

print("States 16 to 25 defined successfully")
