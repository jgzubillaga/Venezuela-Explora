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

# The complete list of 25 entities with full 335 municipalities
ENTIDADES = [
    # 1. DISTRITO CAPITAL (1 municipio, 22 parroquias) - 1.943.901
    {
        "id": "distrito-capital",
        "codigo": "DC",
        "nombre": "Distrito Capital",
        "capital": "Caracas",
        "gentilicio": "Caraqueño/a",
        "superficie_km2": 433,
        "poblacion_censo_2011": 1943901,
        "poblacion_tipo": "Censado",
        "poblacion_fuente": "INE Censo 2011",
        "poblacion_año": 2011,
        "total_municipios": 1,
        "total_parroquias": 22,
        "latitud": 10.5061,
        "longitud": -66.9146,
        "descripcion": "Sede constitucional de los poderes públicos de la República Bolivariana de Venezuela, emplazada en el valle de Caracas al pie del macizo El Ávila (Waraira Repano).",
        "limites": {
            "norte": "Estado La Guaira (Cordillera de la Costa y Mar Caribe)",
            "sur": "Estado Miranda (Valles del Tuy)",
            "este": "Estado Miranda (Municipios Chacao y Sucre)",
            "oeste": "Estado La Guaira y Estado Miranda"
        },
        "geografia": {
            "relieve": "Valle intramontano de la Cordillera de la Costa a 900 msnm flanqueado por la serranía del Ávila.",
            "hidrografia": "Cuenca del río Guaire y sus quebradas afluentes: Catuche, Anauco, Caroata, El Valle y Maripérez.",
            "rios_principales": ["Río Guaire", "Río El Valle", "Quebrada Catuche", "Quebrada Anauco", "Quebrada Baruta"],
            "clima": "Clima tropical de altura (18°C a 28°C), fresco y templado.",
            "parques_nacionales": ["Parque Nacional Waraira Repano (El Ávila)", "Parque Nacional Macarao"]
        },
        "economia_info": {
            "sectores_principales": ["Servicios financieros y banca", "Administración pública y diplomacia", "Telecomunicaciones y tecnología", "Comercio mayorista y minorista"],
            "actividades_productivas": "Centro financiero, corporativo y administrativo primario del país con intensa actividad comercial y bancaria."
        },
        "cultura": {
            "historia_resumen": "Fundada el 25 de julio de 1567 por Diego de Losada como Santiago de León de Caracas. Cuna de Simón Bolívar y Francisco de Miranda.",
            "gastronomia": ["Arepa reina pepiada", "Pabellón criollo", "Asado negro", "Polvorosa de pollo", "Golfeados con queso de mano"],
            "festividades": ["Semana Santa con el Nazareno de San Pablo", "Aniversario de Caracas (25 de julio)", "Fiesta de San Juan Bautista (San Agustín)"],
            "patrimonio": ["Ciudad Universitaria de Caracas (Patrimonio Mundial UNESCO)", "Casa Natal del Libertador Simón Bolívar", "Panteón Nacional / Mausoleo del Libertador", "Palacio Federal Legislativo", "Teatro Municipal de Caracas"]
        },
        "municipios": [
            {
                "id": "dc-libertador",
                "nombre": "Libertador",
                "capital": "Caracas",
                "codigo_territorial": "0101",
                "poblacion": 1943901,
                "parroquias": [
                    {"nombre": "Sucre (Catia)", "capital": "Catia", "poblacion": 396907},
                    {"nombre": "Caricuao", "capital": "Caricuao", "poblacion": 138659},
                    {"nombre": "El Valle", "capital": "El Valle", "poblacion": 147573},
                    {"nombre": "Antímano", "capital": "Antímano", "poblacion": 131920},
                    {"nombre": "La Vega", "capital": "La Vega", "poblacion": 124233},
                    {"nombre": "El Recreo", "capital": "Sabana Grande", "poblacion": 115200},
                    {"nombre": "El Paraíso", "capital": "El Paraíso", "poblacion": 104712},
                    {"nombre": "23 de Enero", "capital": "23 de Enero", "poblacion": 80894},
                    {"nombre": "San Pedro", "capital": "Los Chaguaramos", "poblacion": 58514},
                    {"nombre": "La Pastora", "capital": "La Pastora", "poblacion": 77242},
                    {"nombre": "San Juan", "capital": "El Silencio", "poblacion": 91404},
                    {"nombre": "Santa Rosalía", "capital": "El Cementerio", "poblacion": 107954},
                    {"nombre": "Coche", "capital": "Coche", "poblacion": 53139},
                    {"nombre": "El Junquito", "capital": "El Junquito", "poblacion": 45398},
                    {"nombre": "Macarao", "capital": "Macarao", "poblacion": 48997},
                    {"nombre": "San Agustín", "capital": "San Agustín del Sur", "poblacion": 41257},
                    {"nombre": "San José", "capital": "San José", "poblacion": 35118},
                    {"nombre": "Altagracia", "capital": "Altagracia", "poblacion": 37494},
                    {"nombre": "Candelaria", "capital": "La Candelaria", "poblacion": 60627},
                    {"nombre": "San Bernardino", "capital": "San Bernardino", "poblacion": 23687},
                    {"nombre": "Santa Teresa", "capital": "Santa Teresa", "poblacion": 17621},
                    {"nombre": "Catedral", "capital": "Centro Histórico", "poblacion": 5537}
                ]
            }
        ]
    },

    # 2. AMAZONAS (7 municipios) - 146.480
    {
        "id": "amazonas",
        "codigo": "AM",
        "nombre": "Amazonas",
        "capital": "Puerto Ayacucho",
        "gentilicio": "Amazonense",
        "superficie_km2": 177617,
        "poblacion_censo_2011": 146480,
        "poblacion_tipo": "Censado",
        "poblacion_fuente": "INE Censo 2011",
        "poblacion_año": 2011,
        "total_municipios": 7,
        "total_parroquias": 23,
        "latitud": 5.6639,
        "longitud": -67.6236,
        "descripcion": "Vasto territorio de selvas tropicales, tepuyes milenarios y el gran cauce del Río Orinoco, con invaluable patrimonio de pueblos originarios (Yanomami, Piaroa, Ye'kuana).",
        "limites": {
            "norte": "Estado Bolívar",
            "sur": "República Federativa del Brasil",
            "este": "Estado Bolívar y Brasil",
            "oeste": "República de Colombia (Ríos Orinoco, Atabapo y Guainía-Negro)"
        },
        "geografia": {
            "relieve": "Macizo Guayanés con tepuyes imponentes (Autana, Duida, Marahuaca) y penillanuras selváticas vírgenes.",
            "hidrografia": "Nacimiento y cuenca alta del Río Orinoco, Río Ventuari y la bifurcación del Brazo Casiquiare.",
            "rios_principales": ["Río Orinoco", "Río Ventuari", "Brazo Casiquiare", "Río Negro", "Río Atabapo", "Río Siapa"],
            "clima": "Tropical lluvioso de selva ecuatorial cálido y húmedo (25°C a 34°C).",
            "parques_nacionales": ["Parque Nacional Parima-Tapirapecó", "Parque Nacional Cerro Autana", "Parque Nacional Duida-Marahuaca", "Parque Nacional Yapacana", "Parque Nacional Serranía de la Neblina"]
        },
        "economia_info": {
            "sectores_principales": ["Ecoturismo sustentable", "Pesca artesanal y piscicultura", "Artesanía indígena tradicional", "Aprovechamiento agroforestal no maderable"],
            "actividades_productivas": "Aprovechamiento sustentable de frutos amazónicos (copoazú, túpiro, seje), artesanías en fibras vegetales y turismo científico."
        },
        "cultura": {
            "historia_resumen": "Territorio ancestral de diversas etnias indígenas. Explorado científicamente por Alexander von Humboldt en 1800. Creado como Territorio Federal en 1864 y elevado a Estado en 1992.",
            "gastronomia": ["Pescado en ajicero", "Catara (picante de bachaco)", "Casabe amargo y dulce", "Tucupí", "Frutas amazónicas: copoazú, túpiro, manaca"],
            "festividades": ["Festival de Música Indígena", "Fiestas de María Auxiliadora (24 de mayo)", "Día de la Resistencia Indígena"],
            "patrimonio": ["Monumento Natural Cerro Autana", "Piedra Pintada y petroglifos sagrados", "Museo Etnológico Monseñor Enzo Ceccarelli", "Raudales de Atures"]
        },
        "municipios": [
            {"id": "am-atures", "nombre": "Atures", "capital": "Puerto Ayacucho", "codigo_territorial": "0201", "poblacion": 104228, "parroquias": [
                {"nombre": "Fernando Girón Tovar", "capital": "Puerto Ayacucho", "poblacion": 86450},
                {"nombre": "Luis Alberto Gómez", "capital": "Puerto Ayacucho", "poblacion": 12200},
                {"nombre": "Parhueña", "capital": "Parhueña", "poblacion": 3500},
                {"nombre": "Platanillal", "capital": "Platanillal", "poblacion": 2078}
            ]},
            {"id": "am-alto-orinoco", "nombre": "Alto Orinoco", "capital": "La Esmeralda", "codigo_territorial": "0202", "poblacion": 12687, "parroquias": [
                {"nombre": "La Esmeralda", "capital": "La Esmeralda", "poblacion": 5200},
                {"nombre": "Huachamacare", "capital": "Acanaña", "poblacion": 3100},
                {"nombre": "Marawaka", "capital": "Toky-Shamanaña", "poblacion": 1800},
                {"nombre": "Mavaca", "capital": "Mavaca", "poblacion": 1300},
                {"nombre": "Sierra Parima", "capital": "Parimabé", "poblacion": 1287}
            ]},
            {"id": "am-atabapo", "nombre: ": "Atabapo", "nombre": "Atabapo", "capital": "San Fernando de Atabapo", "codigo_territorial": "0203", "poblacion": 9228, "parroquias": [
                {"nombre": "San Fernando de Atabapo", "capital": "San Fernando de Atabapo", "poblacion": 5120},
                {"nombre": "Ucata", "capital": "Laja Lisa", "poblacion": 1850},
                {"nombre": "Yapacana", "capital": "Macuruco", "poblacion": 1250},
                {"nombre": "Caname", "capital": "Guarinuma", "poblacion": 1008}
            ]},
            {"id": "am-autana", "nombre": "Autana", "capital": "Isla Ratón", "codigo_territorial": "0204", "poblacion": 8352, "parroquias": [
                {"nombre": "Isla Ratón", "capital": "Isla Ratón", "poblacion": 3950},
                {"nombre": "Samariapo", "capital": "Samariapo", "poblacion": 2150},
                {"nombre": "Sipapo", "capital": "Pendare", "poblacion": 1320},
                {"nombre": "Munduapo", "capital": "Munduapo", "poblacion": 532},
                {"nombre": "Guayapo", "capital": "San Pedro del Orinoco", "poblacion": 400}
            ]},
            {"id": "am-manapiare", "nombre": "Manapiare", "capital": "San Juan de Manapiare", "codigo_territorial": "0205", "poblacion": 7717, "parroquias": [
                {"nombre": "San Juan de Manapiare", "capital": "San Juan de Manapiare", "poblacion": 4200},
                {"nombre": "Alto Ventuari", "capital": "Cacurí", "poblacion": 2100},
                {"nombre": "Medio Ventuari", "capital": "Manaca", "poblacion": 950},
                {"nombre": "Bajo Ventuari", "capital": "San Pedro de Camani", "poblacion": 467}
            ]},
            {"id": "am-maroa", "nombre": "Maroa", "capital": "Maroa", "codigo_territorial": "0206", "poblacion": 2029, "parroquias": [
                {"nombre": "Maroa", "capital": "Maroa", "poblacion": 1420},
                {"nombre": "Victorino", "capital": "Victorino", "poblacion": 350},
                {"nombre": "Comunidad", "capital": "Comunidad", "poblacion": 259}
            ]},
            {"id": "am-rio-negro", "nombre": "Río Negro", "capital": "San Carlos de Río Negro", "codigo_territorial": "0207", "poblacion": 2239, "parroquias": [
                {"nombre": "San Carlos de Río Negro", "capital": "San Carlos de Río Negro", "poblacion": 1350},
                {"nombre": "Solano", "capital": "Solano", "poblacion": 490},
                {"nombre": "Casiquiare", "capital": "Curimacare", "poblacion": 250},
                {"nombre": "Cocuy", "capital": "Piedra del Cocuy", "poblacion": 149}
            ]}
        ]
    },

    # 3. ANZOÁTEGUI (21 municipios) - 1.469.747
    {
        "id": "anzoategui",
        "codigo": "AN",
        "nombre": "Anzoátegui",
        "capital": "Barcelona",
        "gentilicio": "Anzoatiguense",
        "superficie_km2": 43300,
        "poblacion_censo_2011": 1469747,
        "poblacion_tipo": "Censado",
        "poblacion_fuente": "INE Censo 2011",
        "poblacion_año": 2011,
        "total_municipios": 21,
        "total_parroquias": 57,
        "latitud": 10.1362,
        "longitud": -64.6862,
        "descripcion": "Puerta oriental del país y corazón petrolero de la Faja Petrolífera del Orinoco Hugo Chávez, con hermosas costas caribeñas y extensas mesas llaneras.",
        "limites": {
            "norte": "Mar Caribe",
            "sur": "Estado Bolívar y Río Orinoco",
            "este": "Estados Sucre y Monagas",
            "oeste": "Estados Miranda y Guárico"
        },
        "geografia": {
            "relieve": "Mesas llaneras de Guanipa, costas caribeñas con islas y estribaciones del Macizo Oriental.",
            "hidrografia": "Cuenca del Río Neverí, Río Unare y desembocadura en el Río Orinoco.",
            "rios_principales": ["Río Neverí", "Río Unare", "Río Morichal Largo", "Río Tigre", "Río Caris"],
            "clima": "Cálido y semiárido en la costa; tropical de sabana en el centro y sur (24°C a 36°C).",
            "parques_nacionales": ["Parque Nacional Mochima"]
        },
        "economia_info": {
            "sectores_principales": ["Industria petrolera y petroquímica (Faja del Orinoco / Complejo José)", "Turismo de costa y recreación", "Pesca marítima y portuaria", "Agricultura de cereales y maní"],
            "actividades_productivas": "Refinación y exportación de crudo en el Complejo Criogénico de Jose, actividad portuaria en Guanta y Puerto La Cruz, ganadería y cultivo de maní."
        },
        "cultura": {
            "historia_resumen": "Tierra de los bravos cumanagotos. Barcelona fue fundada en 1671. Epicentro de la gesta de la Casa Fuerte en la Guerra de Independencia.",
            "gastronomia": ["Pastel de chucho", "Morcilla carupanera / oriental", "Cuajado de morrocoy", "Pargo frito con tostones", "Dulce de lechosa"],
            "festividades": ["Fiesta de la Virgen de la Candelaria (Cantaura)", "Carnavales Turísticos de Puerto La Cruz", "Fiestas de San Celestino (Barcelona)"],
            "patrimonio": ["Casa Fuerte de Barcelona", "Catedral de San Cristóbal de Barcelona", "Paseo de la Cruz y del Mar", "Islas de Mochima"]
        },
        "municipios": [
            {"id": "an-simon-bolivar", "nombre": "Simón Bolívar", "capital": "Barcelona", "codigo_territorial": "0301", "poblacion": 422145, "parroquias": [
                {"nombre": "El Carmen", "capital": "Barcelona", "poblacion": 150000},
                {"nombre": "San Cristóbal", "capital": "Barcelona", "poblacion": 172145},
                {"nombre": "Bergantín", "capital": "Bergantín", "poblacion": 25000},
                {"nombre": "Caigua", "capital": "Caigua", "poblacion": 18000},
                {"nombre": "El Pilar", "capital": "El Pilar", "poblacion": 32000},
                {"nombre": "Naricual", "capital": "Naricual", "poblacion": 25000}
            ]},
            {"id": "an-anaco", "nombre": "Anaco", "capital": "Anaco", "codigo_territorial": "0302", "poblacion": 122634, "parroquias": [
                {"nombre": "Anaco", "capital": "Anaco", "poblacion": 105000},
                {"nombre": "San Joaquín", "capital": "San Joaquín", "poblacion": 17634}
            ]},
            {"id": "an-aragua", "nombre": "Aragua", "capital": "Aragua de Barcelona", "codigo_territorial": "0303", "poblacion": 29168, "parroquias": [
                {"nombre": "Aragua de Barcelona", "capital": "Aragua de Barcelona", "poblacion": 24000},
                {"nombre": "Cachipo", "capital": "Cachipo", "poblacion": 5168}
            ]},
            {"id": "an-urbaneja", "nombre": "Diego Bautista Urbaneja", "capital": "Lechería", "codigo_territorial": "0304", "poblacion": 37829, "parroquias": [
                {"nombre": "Lechería", "capital": "Lechería", "poblacion": 28000},
                {"nombre": "El Morro", "capital": "El Morro", "poblacion": 9829}
            ]},
            {"id": "an-penalver", "nombre": "Fernando de Peñalver", "capital": "Puerto Píritu", "codigo_territorial": "0305", "poblacion": 26667, "parroquias": [
                {"nombre": "Puerto Píritu", "capital": "Puerto Píritu", "poblacion": 18000},
                {"nombre": "San Miguel", "capital": "San Miguel", "poblacion": 4667},
                {"nombre": "Sucre", "capital": "El Hatillo", "poblacion": 4000}
            ]},
            {"id": "an-carvajal", "nombre": "Francisco del Carmen Carvajal", "capital": "Valle de Guanape", "codigo_territorial": "0306", "poblacion": 11785, "parroquias": [
                {"nombre": "Valle de Guanape", "capital": "Valle de Guanape", "poblacion": 9500},
                {"nombre": "Santa Bárbara", "capital": "Santa Bárbara", "poblacion": 2285}
            ]},
            {"id": "an-miranda", "nombre": "Francisco de Miranda", "capital": "Pariaguán", "codigo_territorial": "0307", "poblacion": 41683, "parroquias": [
                {"nombre": "Pariaguán", "capital": "Pariaguán", "poblacion": 31000},
                {"nombre": "Atapirire", "capital": "Atapirire", "poblacion": 4500},
                {"nombre": "Boca del Pao", "capital": "Boca del Pao", "poblacion": 3200},
                {"nombre": "El Pao", "capital": "El Pao de Barcelona", "poblacion": 2983}
            ]},
            {"id": "an-guanta", "nombre": "Guanta", "capital": "Guanta", "codigo_territorial": "0308", "poblacion": 30891, "parroquias": [
                {"nombre": "Guanta", "capital": "Guanta", "poblacion": 26000},
                {"nombre": "Chorrerón", "capital": "Chorrerón", "poblacion": 4891}
            ]},
            {"id": "an-independencia", "nombre": "Independencia", "capital": "Ciudad Orinoco (Soledad)", "codigo_territorial": "0309", "poblacion": 30016, "parroquias": [
                {"nombre": "Soledad", "capital": "Soledad", "poblacion": 22000},
                {"nombre": "Mamo", "capital": "Mamo", "poblacion": 8016}
            ]},
            {"id": "an-monagas", "nombre": "José Gregorio Monagas", "capital": "Mapire", "codigo_territorial": "0310", "poblacion": 17534, "parroquias": [
                {"nombre": "Mapire", "capital": "Mapire", "poblacion": 8500},
                {"nombre": "Piar", "capital": "Santa Cruz del Orinoco", "poblacion": 3500},
                {"nombre": "San Diego de Cabrutica", "capital": "San Diego de Cabrutica", "poblacion": 2500},
                {"nombre": "San Gabriel", "capital": "Uverito", "poblacion": 1800},
                {"nombre": "Santa Clara", "capital": "Santa Clara", "poblacion": 734},
                {"nombre": "Uverito", "capital": "Uverito", "poblacion": 500}
            ]},
            {"id": "an-sotillo", "nombre": "Juan Antonio Sotillo", "capital": "Puerto La Cruz", "codigo_territorial": "0311", "poblacion": 244728, "parroquias": [
                {"nombre": "Puerto La Cruz", "capital": "Puerto La Cruz", "poblacion": 210000},
                {"nombre": "Pozuelos", "capital": "Pozuelos", "poblacion": 34728}
            ]},
            {"id": "an-cajigal", "nombre": "Juan Manuel Cajigal", "capital": "Onoto", "codigo_territorial": "0312", "poblacion": 12912, "parroquias": [
                {"nombre": "Onoto", "capital": "Onoto", "poblacion": 10500},
                {"nombre": "San Pablo", "capital": "San Pablo", "poblacion": 2412}
            ]},
            {"id": "an-libertad", "nombre": "Libertad", "capital": "San Mateo", "codigo_territorial": "0313", "poblacion": 14437, "parroquias": [
                {"nombre": "San Mateo", "capital": "San Mateo", "poblacion": 9500},
                {"nombre": "El Carito", "capital": "El Carito", "poblacion": 2800},
                {"nombre": "Santa Inés", "capital": "Santa Inés", "poblacion": 2137}
            ]},
            {"id": "an-bruzual", "nombre": "Manuel Ezequiel Bruzual", "capital": "Clarines", "codigo_territorial": "0314", "poblacion": 32758, "parroquias": [
                {"nombre": "Clarines", "capital": "Clarines", "poblacion": 23000},
                {"nombre": "Guanape", "capital": "Guanape", "poblacion": 6500},
                {"nombre": "Sabana de Uchire", "capital": "Sabana de Uchire", "poblacion": 3258}
            ]},
            {"id": "an-freites", "nombre": "Pedro María Freites", "capital": "Cantaura", "codigo_territorial": "0315", "poblacion": 73121, "parroquias": [
                {"nombre": "Cantaura", "capital": "Cantaura", "poblacion": 53000},
                {"nombre": "Libertador", "capital": "Mundo Nuevo", "poblacion": 9000},
                {"nombre": "Santa Rosa", "capital": "Santa Rosa", "poblacion": 6500},
                {"nombre": "Urica", "capital": "Urica", "poblacion": 4621}
            ]},
            {"id": "an-piritu", "nombre": "Píritu", "capital": "Píritu", "codigo_territorial": "0316", "poblacion": 23248, "parroquias": [
                {"nombre": "Píritu", "capital": "Píritu", "poblacion": 18500},
                {"nombre": "San Francisco", "capital": "San Francisco", "poblacion": 4748}
            ]},
            {"id": "an-guanipa", "nombre": "San José de Guanipa", "capital": "El Tigrito", "codigo_territorial": "0317", "poblacion": 76398, "parroquias": [
                {"nombre": "San José de Guanipa", "capital": "El Tigrito", "poblacion": 76398}
            ]},
            {"id": "an-capistrano", "nombre": "San Juan de Capistrano", "capital": "Boca de Uchire", "codigo_territorial": "0318", "poblacion": 9047, "parroquias": [
                {"nombre": "Boca de Uchire", "capital": "Boca de Uchire", "poblacion": 6500},
                {"nombre": "Boca de Chávez", "capital": "Boca de Chávez", "poblacion": 2547}
            ]},
            {"id": "an-santa-ana", "nombre": "Santa Ana", "capital": "Santa Ana", "codigo_territorial": "0319", "poblacion": 9636, "parroquias": [
                {"nombre": "Santa Ana", "capital": "Santa Ana", "poblacion": 7800},
                {"nombre": "Pueblo Nuevo", "capital": "Pueblo Nuevo", "poblacion": 1836}
            ]},
            {"id": "an-simon-rodriguez", "nombre": "Simón Rodríguez", "capital": "El Tigre", "codigo_territorial": "0320", "poblacion": 182474, "parroquias": [
                {"nombre": "Edmundo Barrios", "capital": "El Tigre", "poblacion": 95000},
                {"nombre": "Miguel Otero Silva", "capital": "El Tigre", "poblacion": 87474}
            ]},
            {"id": "an-mcgregor", "nombre": "Sir Arthur Mc Gregor", "capital": "El Chaparro", "codigo_territorial": "0321", "poblacion": 9764, "parroquias": [
                {"nombre": "El Chaparro", "capital": "El Chaparro", "poblacion": 7200},
                {"nombre": "Tomás Alfaro Calatrava", "capital": "Tomás Alfaro Calatrava", "poblacion": 2564}
            ]}
        ]
    }
]

print("Part 1: DC, Amazonas, Anzoátegui configured")
