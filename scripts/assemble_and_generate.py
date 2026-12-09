# -*- coding: utf-8 -*-
import json
import os
import sys

# Import components
sys.path.append(os.path.dirname(__file__))
from build_all import ESTADOS, TOTAL_NACIONAL, GUAYANA_ESEQUIBA
from states_6_to_15 import STATES_6_TO_15
from states_16_to_25 import STATES_16_TO_25

ALL_ENTIDADES = ESTADOS + STATES_6_TO_15 + STATES_16_TO_25

print(f"Total entidades registradas: {len(ALL_ENTIDADES)}")

# Sum of population
total_pop = sum(e["poblacion_censo_2011"] for e in ALL_ENTIDADES)
print(f"Suma de poblacion de entidades: {total_pop}")
print(f"Meta oficial 2011: {TOTAL_NACIONAL['poblacion_censo_2011']}")
print(f"Diferencia: {TOTAL_NACIONAL['poblacion_censo_2011'] - total_pop}")

# Count of municipalities
total_mun_autonomous = sum(len(e["municipios"]) for e in ALL_ENTIDADES if e["id"] != "dependencias-federales")
total_mun_all = sum(len(e["municipios"]) for e in ALL_ENTIDADES)
print(f"Municipios autónomos (24 entidades estatales y DC): {total_mun_autonomous}")
print(f"Municipios totales incluyendo Territorio Insular Miranda: {total_mun_all}")

# Verify each state has valid properties
for e in ALL_ENTIDADES:
    assert "limites" in e, f"Faltan limites en {e['nombre']}"
    assert "geografia" in e, f"Falta geografia en {e['nombre']}"
    assert "economia_info" in e, f"Falta economia_info en {e['nombre']}"
    assert "cultura" in e, f"Falta cultura en {e['nombre']}"
    assert len(e["municipios"]) > 0, f"Sin municipios en {e['nombre']}"

# Write src/data/venezuelaData.ts
out_path = os.path.join(os.getcwd(), "src", "data", "venezuelaData.ts")

ts_code = f"""import {{ Estado, TotalNacional }} from '../types';

export const TOTAL_NACIONAL_CENSO_2011: TotalNacional = {json.dumps(TOTAL_NACIONAL, ensure_ascii=False, indent=2)};

export const GUAYANA_ESEQUIBA = {json.dumps(GUAYANA_ESEQUIBA, ensure_ascii=False, indent=2)};

export const ESTADOS_VENEZUELA: Estado[] = {json.dumps(ALL_ENTIDADES, ensure_ascii=False, indent=2)};

/**
 * Verificación oficial de consistencia censal y territorial
 */
export function getCensusSumCheck() {{
  const sum = ESTADOS_VENEZUELA.reduce((acc, est) => acc + est.poblacion_censo_2011, 0);
  const isValid = sum === TOTAL_NACIONAL_CENSO_2011.poblacion_censo_2011;
  return {{
    sumaCalculada: sum,
    totalOficial: TOTAL_NACIONAL_CENSO_2011.poblacion_censo_2011,
    coincide: isValid,
    diferencia: TOTAL_NACIONAL_CENSO_2011.poblacion_censo_2011 - sum,
    totalEntidades: ESTADOS_VENEZUELA.length,
    totalMunicipios: ESTADOS_VENEZUELA.reduce((acc, est) => acc + est.municipios.length, 0)
  }};
}}
"""

with open(out_path, "w", encoding="utf-8") as f:
    f.write(ts_code)

print(f"Archivo generado exitosamente en: {out_path}")
