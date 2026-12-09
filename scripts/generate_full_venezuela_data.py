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

# Load complete data structure
from data_definitions import ENTIDADES

total_pob = sum(e["poblacion_censo_2011"] for e in ENTIDADES)
total_mun = sum(len(e["municipios"]) for e in ENTIDADES if e["id"] != "dependencias-federales")
print(f"Total entidades: {len(ENTIDADES)}")
print(f"Total municipios: {total_mun}")
print(f"Total poblacion: {total_pob}")
print(f"Diferencia con 27.227.930: {27227930 - total_pob}")

# Write to src/data/venezuelaData.ts
out_path = os.path.join(os.getcwd(), "src", "data", "venezuelaData.ts")

# Generate TypeScript code
ts_lines = [
    "import { Estado, TotalNacional } from '../types';",
    "",
    "export const TOTAL_NACIONAL_CENSO_2011: TotalNacional = " + json.dumps(TOTAL_NACIONAL, ensure_ascii=False, indent=2) + ";",
    "",
    "export const GUAYANA_ESEQUIBA = " + json.dumps(GUAYANA_ESEQUIBA, ensure_ascii=False, indent=2) + ";",
    "",
    "export const ESTADOS_VENEZUELA: Estado[] = " + json.dumps(ENTIDADES, ensure_ascii=False, indent=2) + ";",
    "",
    "export function getCensusSumCheck() {",
    "  const sum = ESTADOS_VENEZUELA.reduce((acc, est) => acc + est.poblacion_censo_2011, 0);",
    "  const isValid = sum === TOTAL_NACIONAL_CENSO_2011.poblacion_censo_2011;",
    "  return {",
    "    sumaCalculada: sum,",
    "    totalOficial: TOTAL_NACIONAL_CENSO_2011.poblacion_censo_2011,",
    "    coincide: isValid,",
    "    diferencia: TOTAL_NACIONAL_CENSO_2011.poblacion_censo_2011 - sum,",
    "    totalEntidades: ESTADOS_VENEZUELA.length,",
    "    totalMunicipios: ESTADOS_VENEZUELA.reduce((acc, est) => acc + est.municipios.length, 0)",
    "  };",
    "}"
]

with open(out_path, "w", encoding="utf-8") as f:
    f.write("\n".join(ts_lines) + "\n")

print(f"Successfully generated {out_path}")
