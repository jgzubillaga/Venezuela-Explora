/**
 * Catálogo curado de recetas en español (100% funcional offline) y equivalencias de cocina
 * para el módulo Comida A MANO.
 */

export interface IngredienteReceta {
  nombre: string;
  cantidad: number;
  unidad: string;
  clave: string;
  categoriaLista: 'Verduras y Frutas' | 'Proteínas' | 'Despensa' | 'Lácteos' | 'Otros';
}

export interface RecetaAMano {
  id: string;
  nombre: string;
  categoria: 'Desayuno' | 'Almuerzo' | 'Cena' | 'Rápido';
  tiempoMin: number;
  dificultad: 'Fácil' | 'Media';
  porcionesBase: number;
  caloriasPorcion: number;
  resumen: string;
  ingredientes: IngredienteReceta[];
  pasos: string[];
}

export const INGREDIENTES_FILTRO: Array<{ clave: string; etiqueta: string }> = [
  { clave: 'harina_maiz', etiqueta: 'Harina de maíz' },
  { clave: 'pollo', etiqueta: 'Pollo' },
  { clave: 'huevo', etiqueta: 'Huevo' },
  { clave: 'queso', etiqueta: 'Queso' },
  { clave: 'arroz', etiqueta: 'Arroz' },
  { clave: 'pasta', etiqueta: 'Pasta' },
  { clave: 'aguacate', etiqueta: 'Aguacate' },
  { clave: 'tomate', etiqueta: 'Tomate' },
  { clave: 'cebolla', etiqueta: 'Cebolla' },
  { clave: 'carne', etiqueta: 'Carne' },
  { clave: 'avena', etiqueta: 'Avena' },
  { clave: 'cambur', etiqueta: 'Cambur' },
  { clave: 'atun', etiqueta: 'Atún' },
  { clave: 'granos', etiqueta: 'Granos / Lentejas' },
];

export const RECETAS_AMANO: RecetaAMano[] = [
  {
    id: 'arepa-reina-pepiada',
    nombre: 'Arepas Reina Pepiada',
    categoria: 'Desayuno',
    tiempoMin: 25,
    dificultad: 'Fácil',
    porcionesBase: 2,
    caloriasPorcion: 460,
    resumen: 'Clásico venezolano crujiente por fuera, relleno de pollo desmechado con aguacate cremoso.',
    ingredientes: [
      { nombre: 'Harina de maíz precocida', cantidad: 150, unidad: 'g', clave: 'harina_maiz', categoriaLista: 'Despensa' },
      { nombre: 'Pechuga de pollo cocida y desmechada', cantidad: 180, unidad: 'g', clave: 'pollo', categoriaLista: 'Proteínas' },
      { nombre: 'Aguacate maduro', cantidad: 1, unidad: 'unidad', clave: 'aguacate', categoriaLista: 'Verduras y Frutas' },
      { nombre: 'Cebolla pequeña picada fina', cantidad: 0.5, unidad: 'unidad', clave: 'cebolla', categoriaLista: 'Verduras y Frutas' },
      { nombre: 'Mayonesa o yogurt natural', cantidad: 2, unidad: 'cdas', clave: 'mayonesa', categoriaLista: 'Despensa' },
      { nombre: 'Cilantro fresco y limón', cantidad: 1, unidad: 'al gusto', clave: 'limon', categoriaLista: 'Verduras y Frutas' },
    ],
    pasos: [
      'Mezcla la harina de maíz con 220 ml de agua tibia y una pizca de sal. Deja reposar 3 minutos y forma 2 arepas.',
      'Asa las arepas en budare o sartén caliente 6 minutos por cada lado hasta que estén doradas y suenen huecas.',
      'Tritura el aguacate con un tenedor, añade el pollo desmechado, la cebolla, la mayonesa, gotas de limón, sal y cilantro.',
      'Abre las arepas calientes por el borde y rellena generosamente.',
    ],
  },
  {
    id: 'huevos-pericos',
    nombre: 'Huevos Pericos con Arepa',
    categoria: 'Desayuno',
    tiempoMin: 15,
    dificultad: 'Fácil',
    porcionesBase: 2,
    caloriasPorcion: 350,
    resumen: 'Revuelto jugoso de tomate, cebolla y cebollín listo en 15 minutos.',
    ingredientes: [
      { nombre: 'Huevos frescos', cantidad: 4, unidad: 'unidades', clave: 'huevo', categoriaLista: 'Proteínas' },
      { nombre: 'Tomates maduros picados', cantidad: 2, unidad: 'unidades', clave: 'tomate', categoriaLista: 'Verduras y Frutas' },
      { nombre: 'Cebolla blanca picada', cantidad: 0.5, unidad: 'unidad', clave: 'cebolla', categoriaLista: 'Verduras y Frutas' },
      { nombre: 'Queso blanco rallado', cantidad: 50, unidad: 'g', clave: 'queso', categoriaLista: 'Lácteos' },
      { nombre: 'Harina de maíz (opcional arepas)', cantidad: 120, unidad: 'g', clave: 'harina_maiz', categoriaLista: 'Despensa' },
    ],
    pasos: [
      'Sofríe la cebolla con un chorrito de aceite 2 minutos hasta transparentar.',
      'Agrega el tomate picado con una pizca de sal y cocina 3 minutos hasta soltar jugo.',
      'Bate ligeramente los huevos, incorpóralos al sofrito y remueve suave a fuego medio-bajo hasta cuajar sin resecar.',
      'Sirve caliente con queso blanco rallado y arepas recién hechas.',
    ],
  },
  {
    id: 'panquecas-avena-cambur',
    nombre: 'Panquecas de Avena y Cambur',
    categoria: 'Desayuno',
    tiempoMin: 15,
    dificultad: 'Fácil',
    porcionesBase: 2,
    caloriasPorcion: 310,
    resumen: 'Sin harina refinada ni azúcar añadida, esponjosas y saciantes.',
    ingredientes: [
      { nombre: 'Cambures (bananas) maduros', cantidad: 2, unidad: 'unidades', clave: 'cambur', categoriaLista: 'Verduras y Frutas' },
      { nombre: 'Avena en hojuelas', cantidad: 80, unidad: 'g', clave: 'avena', categoriaLista: 'Despensa' },
      { nombre: 'Huevos', cantidad: 2, unidad: 'unidades', clave: 'huevo', categoriaLista: 'Proteínas' },
      { nombre: 'Leche o bebida vegetal', cantidad: 60, unidad: 'ml', clave: 'leche', categoriaLista: 'Lácteos' },
      { nombre: 'Canela y polvo de hornear', cantidad: 1, unidad: 'cdta', clave: 'canela', categoriaLista: 'Despensa' },
    ],
    pasos: [
      'Licúa el cambur, la avena, los huevos, la leche, la canela y el polvo de hornear por 45 segundos.',
      'Deja reposar la mezcla 3 minutos para que la avena espese ligeramente.',
      'Cocina porciones en sartén antiadherente engrasada a fuego medio 2 minutos por cada lado.',
    ],
  },
  {
    id: 'pasta-ajo-pollo',
    nombre: 'Pasta al Ajo, Pollo y Queso',
    categoria: 'Almuerzo',
    tiempoMin: 25,
    dificultad: 'Fácil',
    porcionesBase: 2,
    caloriasPorcion: 540,
    resumen: 'Pasta al dente salteada con pechuga dorada, ajo aromático y queso.',
    ingredientes: [
      { nombre: 'Pasta larga o corta', cantidad: 200, unidad: 'g', clave: 'pasta', categoriaLista: 'Despensa' },
      { nombre: 'Pechuga de pollo en tiras', cantidad: 220, unidad: 'g', clave: 'pollo', categoriaLista: 'Proteínas' },
      { nombre: 'Dientes de ajo laminados', cantidad: 3, unidad: 'unidades', clave: 'ajo', categoriaLista: 'Verduras y Frutas' },
      { nombre: 'Queso parmesano o pecorino', cantidad: 45, unidad: 'g', clave: 'queso', categoriaLista: 'Lácteos' },
      { nombre: 'Aceite de oliva y perejil', cantidad: 2, unidad: 'cdas', clave: 'aceite', categoriaLista: 'Despensa' },
    ],
    pasos: [
      'Hierve la pasta en abundante agua con sal hasta quedar al dente. Reserva media taza del agua de cocción.',
      'Sazona y dora las tiras de pollo en una sartén amplia; retira un momento.',
      'En la misma sartén dora suavemente el ajo en aceite de oliva sin quemarlo, devuelve el pollo y agrega la pasta.',
      'Añade un chorro del agua de cocción y el queso rallado; mezcla enérgicamente hasta emulsionar.',
    ],
  },
  {
    id: 'arroz-frito-casero',
    nombre: 'Arroz Salteado Casero con Pollo',
    categoria: 'Almuerzo',
    tiempoMin: 20,
    dificultad: 'Fácil',
    porcionesBase: 2,
    caloriasPorcion: 490,
    resumen: 'Aprovecha arroz cocido del día anterior con huevo, pollo y vegetales.',
    ingredientes: [
      { nombre: 'Arroz blanco cocido frío', cantidad: 300, unidad: 'g', clave: 'arroz', categoriaLista: 'Despensa' },
      { nombre: 'Pechuga de pollo en cubos', cantidad: 180, unidad: 'g', clave: 'pollo', categoriaLista: 'Proteínas' },
      { nombre: 'Huevos', cantidad: 2, unidad: 'unidades', clave: 'huevo', categoriaLista: 'Proteínas' },
      { nombre: 'Cebolla y zanahoria picada', cantidad: 1, unidad: 'taza', clave: 'cebolla', categoriaLista: 'Verduras y Frutas' },
      { nombre: 'Salsa de soya', cantidad: 2, unidad: 'cdas', clave: 'soya', categoriaLista: 'Despensa' },
    ],
    pasos: [
      'Saltea el pollo a fuego alto en wok o sartén grande hasta dorar; aparta a un lado.',
      'Cocina los vegetales 3 minutos, haz un espacio y revuelve rápidamente los huevos.',
      'Incorpora el arroz frío desgranado y la salsa de soya; saltea 4 minutos a fuego vivo.',
    ],
  },
  {
    id: 'ensalada-atun-aguacate',
    nombre: 'Ensalada Fresca de Atún y Aguacate',
    categoria: 'Rápido',
    tiempoMin: 10,
    dificultad: 'Fácil',
    porcionesBase: 2,
    caloriasPorcion: 360,
    resumen: 'Sin cocción, alta en proteínas y lista en 10 minutos para cena o vianda.',
    ingredientes: [
      { nombre: 'Atún en lata escurrido', cantidad: 2, unidad: 'latas', clave: 'atun', categoriaLista: 'Proteínas' },
      { nombre: 'Aguacate en cubos', cantidad: 1, unidad: 'unidad', clave: 'aguacate', categoriaLista: 'Verduras y Frutas' },
      { nombre: 'Tomate picado sin semillas', cantidad: 1, unidad: 'unidad', clave: 'tomate', categoriaLista: 'Verduras y Frutas' },
      { nombre: 'Cebolla morada en plumas finas', cantidad: 0.5, unidad: 'unidad', clave: 'cebolla', categoriaLista: 'Verduras y Frutas' },
      { nombre: 'Jugo de limón y aceite de oliva', cantidad: 2, unidad: 'cdas', clave: 'limon', categoriaLista: 'Despensa' },
    ],
    pasos: [
      'Escurre bien el atún y colócalo en un bol amplio.',
      'Añade el tomate, la cebolla morada y por último los cubos de aguacate para no deshacerlos.',
      'Aliña con jugo de limón, aceite de oliva, sal y pimienta negra recién molida.',
    ],
  },
  {
    id: 'carne-molida-criolla',
    nombre: 'Carne Molida Guisada con Arroz',
    categoria: 'Almuerzo',
    tiempoMin: 30,
    dificultad: 'Fácil',
    porcionesBase: 3,
    caloriasPorcion: 520,
    resumen: 'Guiso criollo sabroso ideal para acompañar arroz blanco, pasta o arepas.',
    ingredientes: [
      { nombre: 'Carne molida de res', cantidad: 350, unidad: 'g', clave: 'carne', categoriaLista: 'Proteínas' },
      { nombre: 'Tomates maduros rallados o picados', cantidad: 2, unidad: 'unidades', clave: 'tomate', categoriaLista: 'Verduras y Frutas' },
      { nombre: 'Cebolla picada', cantidad: 1, unidad: 'unidad', clave: 'cebolla', categoriaLista: 'Verduras y Frutas' },
      { nombre: 'Arroz blanco crudo', cantidad: 200, unidad: 'g', clave: 'arroz', categoriaLista: 'Despensa' },
      { nombre: 'Comino, ajo y salsa inglesa', cantidad: 1, unidad: 'cda', clave: 'especias', categoriaLista: 'Despensa' },
    ],
    pasos: [
      'Prepara el arroz blanco en proporción 1 taza de arroz por 2 de agua con sal (18 minutos a fuego bajo).',
      'Sofríe la cebolla con ajo y pimentón; agrega la carne molida y sepárala bien con cuchara de madera.',
      'Cuando cambie de color, añade el tomate, comino, salsa inglesa y media taza de agua. Tapa y guisa 15 minutos.',
    ],
  },
  {
    id: 'sopa-lentejas-casera',
    nombre: 'Lentejas Guisadas Nutritivas',
    categoria: 'Almuerzo',
    tiempoMin: 35,
    dificultad: 'Fácil',
    porcionesBase: 4,
    caloriasPorcion: 380,
    resumen: 'Reconfortante, económica y rica en hierro y fibra vegetal.',
    ingredientes: [
      { nombre: 'Lentejas lavadas', cantidad: 250, unidad: 'g', clave: 'granos', categoriaLista: 'Despensa' },
      { nombre: 'Cebolla picada', cantidad: 1, unidad: 'unidad', clave: 'cebolla', categoriaLista: 'Verduras y Frutas' },
      { nombre: 'Tomate maduro picado', cantidad: 2, unidad: 'unidades', clave: 'tomate', categoriaLista: 'Verduras y Frutas' },
      { nombre: 'Zanahoria y papa en cubos', cantidad: 200, unidad: 'g', clave: 'papa', categoriaLista: 'Verduras y Frutas' },
      { nombre: 'Arroz cocido para acompañar', cantidad: 150, unidad: 'g', clave: 'arroz', categoriaLista: 'Despensa' },
    ],
    pasos: [
      'Sofríe cebolla, ajo y tomate en una olla por 4 minutos con una pizca de comino.',
      'Agrega las lentejas, la zanahoria, la papa y 1 litro de agua o caldo.',
      'Cocina a fuego medio 25–30 minutos hasta que las lentejas estén tiernas y el caldo espese.',
    ],
  },
  {
    id: 'tortilla-queso-tomate',
    nombre: 'Tortilla Española Rápida con Queso',
    categoria: 'Cena',
    tiempoMin: 12,
    dificultad: 'Fácil',
    porcionesBase: 1,
    caloriasPorcion: 330,
    resumen: 'Cena ligera alta en proteína lista en 12 minutos en una sola sartén.',
    ingredientes: [
      { nombre: 'Huevos', cantidad: 3, unidad: 'unidades', clave: 'huevo', categoriaLista: 'Proteínas' },
      { nombre: 'Queso rallado o en lonjas', cantidad: 45, unidad: 'g', clave: 'queso', categoriaLista: 'Lácteos' },
      { nombre: 'Tomate en cubos pequeños', cantidad: 0.5, unidad: 'unidad', clave: 'tomate', categoriaLista: 'Verduras y Frutas' },
      { nombre: 'Cebolla o cebollín picado', cantidad: 2, unidad: 'cdas', clave: 'cebolla', categoriaLista: 'Verduras y Frutas' },
    ],
    pasos: [
      'Bate los huevos con sal, pimienta y una pizca de orégano.',
      'Saltea el tomate y la cebolla 2 minutos en sartén antiadherente.',
      'Vierte los huevos, coloca el queso al centro cuando comience a cuajar y dobla a la mitad.',
    ],
  },
  {
    id: 'pasta-atun-tomate',
    nombre: 'Pasta Mediterránea con Atún y Tomate',
    categoria: 'Cena',
    tiempoMin: 18,
    dificultad: 'Fácil',
    porcionesBase: 2,
    caloriasPorcion: 480,
    resumen: 'Resuelve la cena con ingredientes básicos de despensa en menos de 20 minutos.',
    ingredientes: [
      { nombre: 'Pasta corta o espagueti', cantidad: 200, unidad: 'g', clave: 'pasta', categoriaLista: 'Despensa' },
      { nombre: 'Atún en lata', cantidad: 2, unidad: 'latas', clave: 'atun', categoriaLista: 'Proteínas' },
      { nombre: 'Tomates triturados o pasta de tomate', cantidad: 250, unidad: 'g', clave: 'tomate', categoriaLista: 'Despensa' },
      { nombre: 'Cebolla y ajo picado', cantidad: 0.5, unidad: 'unidad', clave: 'cebolla', categoriaLista: 'Verduras y Frutas' },
      { nombre: 'Queso rallado (opcional)', cantidad: 30, unidad: 'g', clave: 'queso', categoriaLista: 'Lácteos' },
    ],
    pasos: [
      'Cocina la pasta según el paquete en agua con sal.',
      'Sofríe cebolla y ajo 3 minutos, añade el tomate y cocina 6 minutos con orégano y sal.',
      'Agrega el atún escurrido y la pasta escurrida; mezcla 1 minuto y sirve caliente.',
    ],
  },
  {
    id: 'batido-avena-cambur',
    nombre: 'Batido Energético de Avena y Cambur',
    categoria: 'Rápido',
    tiempoMin: 5,
    dificultad: 'Fácil',
    porcionesBase: 1,
    caloriasPorcion: 290,
    resumen: 'Ideal antes o después de entrenar, cremoso y natural.',
    ingredientes: [
      { nombre: 'Cambur congelado o fresco', cantidad: 1, unidad: 'unidad', clave: 'cambur', categoriaLista: 'Verduras y Frutas' },
      { nombre: 'Avena en hojuelas', cantidad: 40, unidad: 'g', clave: 'avena', categoriaLista: 'Despensa' },
      { nombre: 'Leche fría o yogurt líquido', cantidad: 250, unidad: 'ml', clave: 'leche', categoriaLista: 'Lácteos' },
      { nombre: 'Canela o cacao en polvo', cantidad: 1, unidad: 'cdta', clave: 'canela', categoriaLista: 'Despensa' },
    ],
    pasos: [
      'Coloca todos los ingredientes en la licuadora con 3 cubos de hielo.',
      'Licúa 45 segundos hasta lograr textura homogénea y sirve al instante.',
    ],
  },
  {
    id: 'tacos-carne-aguacate',
    nombre: 'Tacos Rápidos de Carne y Aguacate',
    categoria: 'Cena',
    tiempoMin: 20,
    dificultad: 'Fácil',
    porcionesBase: 2,
    caloriasPorcion: 470,
    resumen: 'Sabrosos, frescos y listos para compartir en minutos.',
    ingredientes: [
      { nombre: 'Carne molida o en tiras', cantidad: 250, unidad: 'g', clave: 'carne', categoriaLista: 'Proteínas' },
      { nombre: 'Aguacate en cubos', cantidad: 1, unidad: 'unidad', clave: 'aguacate', categoriaLista: 'Verduras y Frutas' },
      { nombre: 'Tomate picado', cantidad: 1, unidad: 'unidad', clave: 'tomate', categoriaLista: 'Verduras y Frutas' },
      { nombre: 'Cebolla picada', cantidad: 0.5, unidad: 'unidad', clave: 'cebolla', categoriaLista: 'Verduras y Frutas' },
      { nombre: 'Tortillas de maíz o trigo', cantidad: 6, unidad: 'unidades', clave: 'harina_maiz', categoriaLista: 'Despensa' },
      { nombre: 'Queso rallado', cantidad: 40, unidad: 'g', clave: 'queso', categoriaLista: 'Lácteos' },
    ],
    pasos: [
      'Dora la carne con ajo, comino, sal y pimienta a fuego medio-alto.',
      'Calienta las tortillas 30 segundos por lado en sartén seca.',
      'Arma los tacos con carne, pico de gallo de tomate y cebolla, aguacate y queso rallado.',
    ],
  },
];
