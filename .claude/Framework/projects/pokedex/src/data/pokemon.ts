import { PokemonType } from './types';

export interface PokemonStats {
  hp: number;
  attack: number;
  defense: number;
  spAttack: number;
  spDefense: number;
  speed: number;
}

export interface Evolution {
  to: string;
  level?: number;
  item?: string;
  method?: string;
}

export interface Pokemon {
  id: number;
  name: string;
  nameEs: string;
  nameJp: string;
  types: PokemonType[];
  height: number; // in meters
  weight: number; // in kg
  description: string;
  descriptionEs: string;
  stats: PokemonStats;
  abilities: string[];
  hiddenAbility?: string;
  category: string;
  generation: number;
  evolutionChain?: Evolution[];
  isStarter?: boolean;
  isLegendary?: boolean;
  isParadox?: boolean;
}

// Generation 9 Pokemon Data - Scarlet/Violet
export const GEN9_POKEMON: Pokemon[] = [
  // STARTERS - Stage 1
  {
    id: 906,
    name: 'Sprigatito',
    nameEs: 'Sprigatito',
    nameJp: 'ニャオハ',
    types: ['grass'],
    height: 0.4,
    weight: 4.1,
    description: 'A capricious, attention-seeking Pokemon. It dislikes being ignored and will sulk if it doesn\'t get enough attention.',
    descriptionEs: 'Un Pokemon caprichoso que busca atencion. No le gusta que lo ignoren y se enfadara si no recibe suficiente atencion.',
    stats: { hp: 40, attack: 61, defense: 54, spAttack: 45, spDefense: 45, speed: 65 },
    abilities: ['Overgrow'],
    hiddenAbility: 'Protean',
    category: 'Grass Cat Pokemon',
    generation: 9,
    evolutionChain: [{ to: 'Floragato', level: 16 }],
    isStarter: true
  },
  {
    id: 909,
    name: 'Fuecoco',
    nameEs: 'Fuecoco',
    nameJp: 'ホゲータ',
    types: ['fire'],
    height: 0.4,
    weight: 9.8,
    description: 'It lies on warm rocks and uses the heat absorbed by its square-shaped scales to create fire energy.',
    descriptionEs: 'Descansa sobre rocas calientes y usa el calor absorbido por sus escamas cuadradas para crear energia de fuego.',
    stats: { hp: 67, attack: 45, defense: 59, spAttack: 63, spDefense: 40, speed: 36 },
    abilities: ['Blaze'],
    hiddenAbility: 'Unaware',
    category: 'Fire Croc Pokemon',
    generation: 9,
    evolutionChain: [{ to: 'Crocalor', level: 16 }],
    isStarter: true
  },
  {
    id: 912,
    name: 'Quaxly',
    nameEs: 'Quaxly',
    nameJp: 'クワッス',
    types: ['water'],
    height: 0.5,
    weight: 6.1,
    description: 'This Pokemon migrated to Paldea from distant lands long ago. It keeps itself well-groomed at all times.',
    descriptionEs: 'Este Pokemon migro a Paldea desde tierras lejanas hace mucho tiempo. Siempre se mantiene bien arreglado.',
    stats: { hp: 55, attack: 65, defense: 45, spAttack: 50, spDefense: 45, speed: 50 },
    abilities: ['Torrent'],
    hiddenAbility: 'Moxie',
    category: 'Duckling Pokemon',
    generation: 9,
    evolutionChain: [{ to: 'Quaxwell', level: 16 }],
    isStarter: true
  },
  // COMMON GEN 9
  {
    id: 915,
    name: 'Lechonk',
    nameEs: 'Lechonk',
    nameJp: 'グルトン',
    types: ['normal'],
    height: 0.5,
    weight: 10.2,
    description: 'It searches for food all day long. It eats things that look tasty, and its sense of smell is excellent.',
    descriptionEs: 'Busca comida todo el dia. Come cosas que parecen sabrosas, y su olfato es excelente.',
    stats: { hp: 54, attack: 45, defense: 40, spAttack: 35, spDefense: 45, speed: 35 },
    abilities: ['Aroma Veil', 'Gluttony'],
    hiddenAbility: 'Thick Fat',
    category: 'Hog Pokemon',
    generation: 9,
    evolutionChain: [{ to: 'Oinkologne', level: 18 }]
  },
  {
    id: 921,
    name: 'Pawmi',
    nameEs: 'Pawmi',
    nameJp: 'パモ',
    types: ['electric'],
    height: 0.3,
    weight: 2.5,
    description: 'It has underdeveloped electric sacs on its cheeks. It rubs its cheeks to generate electricity.',
    descriptionEs: 'Tiene saquillos electricos poco desarrollados en sus mejillas. Se frota las mejillas para generar electricidad.',
    stats: { hp: 45, attack: 50, defense: 20, spAttack: 40, spDefense: 25, speed: 60 },
    abilities: ['Static', 'Natural Cure'],
    hiddenAbility: 'Iron Fist',
    category: 'Mouse Pokemon',
    generation: 9,
    evolutionChain: [{ to: 'Pawmo', level: 18 }]
  },
  {
    id: 924,
    name: 'Tadbulb',
    nameEs: 'Tadbulb',
    nameJp: 'ビーブバルブ',
    types: ['electric'],
    height: 0.4,
    weight: 0.7,
    description: 'It generates electricity by shaking its tail. When it senses danger, it can blink its tail lights to alert others.',
    descriptionEs: 'Genera electricidad moviendo su cola. Cuando detecta peligro, puede parpadear las luces de su cola para alertar a otros.',
    stats: { hp: 40, attack: 31, defense: 31, spAttack: 53, spDefense: 41, speed: 39 },
    abilities: ['Static', 'Damp'],
    hiddenAbility: 'Hydration',
    category: 'EleTadpole Pokemon',
    generation: 9,
    evolutionChain: [{ to: 'Bellibolt', level: 25 }]
  },
  {
    id: 926,
    name: 'Wiglett',
    nameEs: 'Wiglett',
    nameJp: 'ウミディグダ',
    types: ['water'],
    height: 1.2,
    weight: 1.8,
    description: 'It lives in the sand at the beach. It pops its head out to feed on small Pokemon when the tide comes in.',
    descriptionEs: 'Vive en la arena de la playa. Saca la cabeza para alimentarse de pequenos Pokemon cuando sube la marea.',
    stats: { hp: 35, attack: 50, defense: 30, spAttack: 55, spDefense: 30, speed: 95 },
    abilities: ['Gooey', 'Rattled'],
    hiddenAbility: 'Sand Veil',
    category: 'Garden Eel Pokemon',
    generation: 9,
    evolutionChain: [{ to: 'Wugtrio', level: 26 }]
  },
  {
    id: 930,
    name: 'Armarouge',
    nameEs: 'Armarouge',
    nameJp: 'グレンアルマ',
    types: ['fire', 'psychic'],
    height: 1.5,
    weight: 85.0,
    description: 'It dwells in ancient ruins. It can generate psychic power from the amber orb on its head.',
    descriptionEs: 'Habita en ruinas antiguas. Puede generar poder psiquico desde el orbe ambar en su cabeza.',
    stats: { hp: 75, attack: 60, defense: 100, spAttack: 125, spDefense: 80, speed: 75 },
    abilities: ['Flash Fire'],
    hiddenAbility: 'Weak Armor',
    category: 'Fire Warrior Pokemon',
    generation: 9
  },
  {
    id: 931,
    name: 'Ceruledge',
    nameEs: 'Ceruledge',
    nameJp: 'ソウブレイズ',
    types: ['fire', 'ghost'],
    height: 1.6,
    weight: 62.0,
    description: 'Its body is clad in armor made of ghostly flames. The blades on its arms can cut through anything.',
    descriptionEs: 'Su cuerpo esta cubierto con armadura hecha de llamas fantasmales. Las hojas en sus brazos pueden cortar cualquier cosa.',
    stats: { hp: 75, attack: 125, defense: 80, spAttack: 60, spDefense: 100, speed: 85 },
    abilities: ['Flash Fire'],
    hiddenAbility: 'Weak Armor',
    category: 'Fire Blades Pokemon',
    generation: 9
  },
  {
    id: 934,
    name: 'Flamigo',
    nameEs: 'Flamigo',
    nameJp: 'カイデン',
    types: ['flying', 'fighting'],
    height: 1.4,
    weight: 35.0,
    description: 'This Pokemon bonds with others of its kind. The more of them gather together, the stronger their kicks become.',
    descriptionEs: 'Este Pokemon se une con otros de su especie. Cuantos mas se reunan, mas fuertes seran sus patadas.',
    stats: { hp: 70, attack: 115, defense: 65, spAttack: 75, spDefense: 65, speed: 100 },
    abilities: ['Tangled Feet', 'Scrappy'],
    hiddenAbility: 'Costar',
    category: 'Synchronize Pokemon',
    generation: 9
  },
  {
    id: 937,
    name: 'Cetitan',
    nameEs: 'Cetitan',
    nameJp: 'ハルクジラ',
    types: ['ice'],
    height: 4.5,
    weight: 700.0,
    description: 'It can live in cold regions with temperatures as low as -150 degrees Fahrenheit. It stores fat in its body.',
    descriptionEs: 'Puede vivir en regiones frias con temperaturas tan bajas como -100 grados Celsius. Almacena grasa en su cuerpo.',
    stats: { hp: 170, attack: 113, defense: 65, spAttack: 45, spDefense: 55, speed: 73 },
    abilities: ['Thick Fat', 'Snow Cloak'],
    hiddenAbility: 'Slush Rush',
    category: 'Terra Whale Pokemon',
    generation: 9,
    evolutionChain: [{ to: 'Cetoddle', method: 'Ancient Serum' }]
  },
  {
    id: 939,
    name: 'Greavard',
    nameEs: 'Greavard',
    nameJp: 'ボチ',
    types: ['ghost'],
    height: 0.6,
    weight: 35.0,
    description: 'It wanders around ancient burial grounds at night. It likes to play with people and Pokemon it meets.',
    descriptionEs: 'Vaga por cementerios antiguos de noche. Le gusta jugar con personas y Pokemon que conoce.',
    stats: { hp: 50, attack: 61, defense: 60, spAttack: 30, spDefense: 55, speed: 28 },
    abilities: ['Pickup'],
    hiddenAbility: 'Fluffy',
    category: 'Ghost Dog Pokemon',
    generation: 9,
    evolutionChain: [{ to: 'Houndstone', level: 30 }]
  },
  {
    id: 944,
    name: 'Fidough',
    nameEs: 'Fidough',
    nameJp: 'パピモッチ',
    types: ['fairy'],
    height: 0.3,
    weight: 4.5,
    description: 'It has a soft, springy texture. People in olden times used its yeast to make bread.',
    descriptionEs: 'Tiene una textura suave y elastica. La gente en tiempos antiguos usaba su levadura para hacer pan.',
    stats: { hp: 37, attack: 55, defense: 70, spAttack: 30, spDefense: 55, speed: 65 },
    abilities: ['Own Tempo', 'Klutz'],
    hiddenAbility: 'Pastel Veil',
    category: 'Puppy Pokemon',
    generation: 9,
    evolutionChain: [{ to: 'Dachsbun', level: 26 }]
  },
  {
    id: 948,
    name: 'Veluza',
    nameEs: 'Veluza',
    nameJp: 'ミガルーザ',
    types: ['water', 'psychic'],
    height: 2.2,
    weight: 120.0,
    description: 'When it discards unnecessary flesh, it becomes more agile and powerful. It can regenerate lost body parts.',
    descriptionEs: 'Cuando descarta carne innecesaria, se vuelve mas agil y poderoso. Puede regenerar partes del cuerpo perdidas.',
    stats: { hp: 90, attack: 102, defense: 72, spAttack: 62, spDefense: 82, speed: 85 },
    abilities: ['Water Veil', 'Mold Breaker'],
    hiddenAbility: 'Sharpness',
    category: 'Jettison Pokemon',
    generation: 9
  },
  {
    id: 950,
    name: 'Klawf',
    nameEs: 'Klawf',
    nameJp: 'シザリガー',
    types: ['rock'],
    height: 1.3,
    weight: 79.0,
    description: 'It hangs upside down from cliffs to ambush prey. It can extend its claws to 10 times their normal length.',
    descriptionEs: 'Cuelga boca abajo de acantilados para emboscar presas. Puede extender sus garras hasta 10 veces su longitud normal.',
    stats: { hp: 70, attack: 100, defense: 115, spAttack: 35, spDefense: 55, speed: 75 },
    abilities: ['Anger Shell', 'Shell Armor'],
    hiddenAbility: 'Regenerator',
    category: 'Ambush Pokemon',
    generation: 9
  },
  {
    id: 955,
    name: 'Flittle',
    nameEs: 'Flittle',
    nameJp: 'ヒラヒナ',
    types: ['psychic'],
    height: 0.3,
    weight: 1.5,
    description: 'It moves by hopping around on its three legs. It can sense the emotions of living beings.',
    descriptionEs: 'Se mueve saltando en sus tres patas. Puede sentir las emociones de los seres vivos.',
    stats: { hp: 30, attack: 35, defense: 30, spAttack: 55, spDefense: 30, speed: 75 },
    abilities: ['Anticipation', 'Frisk'],
    hiddenAbility: 'Speed Boost',
    category: 'Frill Pokemon',
    generation: 9,
    evolutionChain: [{ to: 'Espathra', level: 35 }]
  },
  {
    id: 960,
    name: 'Wugtrio',
    nameEs: 'Wugtrio',
    nameJp: 'ウミトリオ',
    types: ['water'],
    height: 1.1,
    weight: 5.4,
    description: 'Three Wiglett have combined to become one. They work together to hunt prey.',
    descriptionEs: 'Tres Wiglett se han combinado para convertirse en uno. Trabajan juntos para cazar presas.',
    stats: { hp: 60, attack: 70, defense: 55, spAttack: 70, spDefense: 55, speed: 120 },
    abilities: ['Gooey', 'Rattled'],
    hiddenAbility: 'Sand Veil',
    category: 'Garden Eel Pokemon',
    generation: 9
  },
  {
    id: 966,
    name: 'Revavroom',
    nameEs: 'Revavroom',
    nameJp: 'ブロロローム',
    types: ['steel', 'poison'],
    height: 1.6,
    weight: 120.0,
    description: 'It looks like a car engine. The poison gas it creates can be used to power its own movement.',
    descriptionEs: 'Parece un motor de coche. El gas venenoso que crea puede usarse para impulsar su propio movimiento.',
    stats: { hp: 80, attack: 119, defense: 90, spAttack: 54, spDefense: 67, speed: 90 },
    abilities: ['Overcoat'],
    hiddenAbility: 'Filter',
    category: 'Revving Pokemon',
    generation: 9
  },
  // PARADOX FORMS
  {
    id: 986,
    name: 'Brute Bonnet',
    nameEs: 'Brute Bonnet',
    nameJp: 'アラブルタケ',
    types: ['grass', 'dark'],
    height: 1.2,
    weight: 21.0,
    description: 'A terrifying Pokemon from the ancient past. It has a voracious appetite and savage nature.',
    descriptionEs: 'Un Pokemon aterrador del pasado antiguo. Tiene un apetito voraz y naturaleza salvaje.',
    stats: { hp: 111, attack: 127, defense: 99, spAttack: 79, spDefense: 99, speed: 55 },
    abilities: ['Photosynthesis'],
    category: 'Paradox Pokemon',
    generation: 9,
    isParadox: true
  },
  {
    id: 994,
    name: 'Iron Moth',
    nameEs: 'Iron Moth',
    nameJp: '鉄蛾',
    types: ['fire', 'poison'],
    height: 1.2,
    weight: 36.0,
    description: 'A futuristic Pokemon with a body like polished metal. It resembles a Volcarona from the future.',
    descriptionEs: 'Un Pokemon futurista con cuerpo como metal pulido. Se asemeja a un Volcarona del futuro.',
    stats: { hp: 80, attack: 70, defense: 60, spAttack: 140, spDefense: 110, speed: 110 },
    abilities: ['Quark Drive'],
    category: 'Paradox Pokemon',
    generation: 9,
    isParadox: true
  },
  {
    id: 1000,
    name: 'Gholdengo',
    nameEs: 'Gholdengo',
    nameJp: 'サーフゴー',
    types: ['steel', 'ghost'],
    height: 1.2,
    weight: 30.0,
    description: 'A Pokemon that has gathered so many coins that it has evolved. It throws coins at enemies.',
    descriptionEs: 'Un Pokemon que ha reunido tantas monedas que ha evolucionado. Lanza monedas a los enemigos.',
    stats: { hp: 87, attack: 60, defense: 95, spAttack: 133, spDefense: 91, speed: 84 },
    abilities: ['Good as Gold'],
    category: 'Coin Pokemon',
    generation: 9
  },
  // LEGENDARY
  {
    id: 1002,
    name: 'Chien-Pao',
    nameEs: 'Chien-Pao',
    nameJp: 'パオジアン',
    types: ['dark', 'ice'],
    height: 1.9,
    weight: 155.0,
    description: 'A legendary Pokemon that controls snow. It was sealed away due to its dangerous power.',
    descriptionEs: 'Un Pokemon legendario que controla la nieve. Fue sellado debido a su peligroso poder.',
    stats: { hp: 80, attack: 120, defense: 80, spAttack: 90, spDefense: 65, speed: 135 },
    abilities: ['Sword of Ruin'],
    category: 'Ruinous Pokemon',
    generation: 9,
    isLegendary: true
  },
  {
    id: 1007,
    name: 'Koraidon',
    nameEs: 'Koraidon',
    nameJp: 'コライドン',
    types: ['fighting', 'dragon'],
    height: 2.5,
    weight: 303.0,
    description: 'A legendary Pokemon that resembles an ancient Winged King. It can change forms for different terrain.',
    descriptionEs: 'Un Pokemon legendario que se asemeja a un antiguo Rey Alado. Puede cambiar de forma para diferentes terrenos.',
    stats: { hp: 100, attack: 135, defense: 115, spAttack: 85, spDefense: 100, speed: 135 },
    abilities: ['Orichalcum Pulse'],
    category: 'Paradox Pokemon',
    generation: 9,
    isLegendary: true
  },
  {
    id: 1008,
    name: 'Miraidon',
    nameEs: 'Miraidon',
    nameJp: 'ミライドン',
    types: ['electric', 'dragon'],
    height: 3.5,
    weight: 240.0,
    description: 'A legendary Pokemon from the future. It can generate electricity to power itself and change forms.',
    descriptionEs: 'Un Pokemon legendario del futuro. Puede generar electricidad para alimentarse y cambiar de forma.',
    stats: { hp: 100, attack: 85, defense: 100, spAttack: 135, spDefense: 115, speed: 135 },
    abilities: ['Hadron Engine'],
    category: 'Paradox Pokemon',
    generation: 9,
    isLegendary: true
  }
];

// Helper functions
export const getPokemonById = (id: number): Pokemon | undefined =>
  GEN9_POKEMON.find(p => p.id === id);

export const getPokemonByName = (name: string): Pokemon | undefined =>
  GEN9_POKEMON.find(p => p.name.toLowerCase() === name.toLowerCase());

export const filterByType = (type: PokemonType): Pokemon[] =>
  GEN9_POKEMON.filter(p => p.types.includes(type));

export const filterByGeneration = (gen: number): Pokemon[] =>
  GEN9_POKEMON.filter(p => p.generation === gen);

export const searchPokemon = (query: string): Pokemon[] =>
  GEN9_POKEMON.filter(p =>
    p.name.toLowerCase().includes(query.toLowerCase()) ||
    p.nameEs.toLowerCase().includes(query.toLowerCase()) ||
    p.id.toString().includes(query)
  );

export const getTotalBaseStats = (stats: PokemonStats): number =>
  Object.values(stats).reduce((sum, val) => sum + val, 0);

export const getStatPercentage = (value: number): number =>
  Math.min((value / 255) * 100, 100);
