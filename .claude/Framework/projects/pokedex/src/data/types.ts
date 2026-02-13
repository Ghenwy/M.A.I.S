// Pokemon Types - Generation 9 Compatible
export type PokemonType =
  | 'normal' | 'fire' | 'water' | 'electric' | 'grass' | 'ice'
  | 'fighting' | 'poison' | 'ground' | 'flying' | 'psychic' | 'bug'
  | 'rock' | 'ghost' | 'dragon' | 'dark' | 'steel' | 'fairy';

export interface TypeInfo {
  name: PokemonType;
  color: string;
  bgColor: string;
  icon: string;
}

export const POKEMON_TYPES: Record<PokemonType, TypeInfo> = {
  normal: {
    name: 'normal',
    color: '#A8A878',
    bgColor: 'rgba(168, 168, 120, 0.2)',
    icon: '⭐'
  },
  fire: {
    name: 'fire',
    color: '#F08030',
    bgColor: 'rgba(240, 128, 48, 0.2)',
    icon: '🔥'
  },
  water: {
    name: 'water',
    color: '#6890F0',
    bgColor: 'rgba(104, 144, 240, 0.2)',
    icon: '💧'
  },
  electric: {
    name: 'electric',
    color: '#F8D030',
    bgColor: 'rgba(248, 208, 48, 0.2)',
    icon: '⚡'
  },
  grass: {
    name: 'grass',
    color: '#78C850',
    bgColor: 'rgba(120, 200, 80, 0.2)',
    icon: '🌿'
  },
  ice: {
    name: 'ice',
    color: '#98D8D8',
    bgColor: 'rgba(152, 216, 216, 0.2)',
    icon: '❄️'
  },
  fighting: {
    name: 'fighting',
    color: '#C03028',
    bgColor: 'rgba(192, 48, 40, 0.2)',
    icon: '👊'
  },
  poison: {
    name: 'poison',
    color: '#A040A0',
    bgColor: 'rgba(160, 64, 160, 0.2)',
    icon: '☠️'
  },
  ground: {
    name: 'ground',
    color: '#E0C068',
    bgColor: 'rgba(224, 192, 104, 0.2)',
    icon: '🌍'
  },
  flying: {
    name: 'flying',
    color: '#A890F0',
    bgColor: 'rgba(168, 144, 240, 0.2)',
    icon: '🦅'
  },
  psychic: {
    name: 'psychic',
    color: '#F85888',
    bgColor: 'rgba(248, 88, 136, 0.2)',
    icon: '🔮'
  },
  bug: {
    name: 'bug',
    color: '#A8B820',
    bgColor: 'rgba(168, 184, 32, 0.2)',
    icon: '🐛'
  },
  rock: {
    name: 'rock',
    color: '#B8A038',
    bgColor: 'rgba(184, 160, 56, 0.2)',
    icon: '🪨'
  },
  ghost: {
    name: 'ghost',
    color: '#705898',
    bgColor: 'rgba(112, 88, 152, 0.2)',
    icon: '👻'
  },
  dragon: {
    name: 'dragon',
    color: '#7038F8',
    bgColor: 'rgba(112, 56, 248, 0.2)',
    icon: '🐉'
  },
  dark: {
    name: 'dark',
    color: '#705848',
    bgColor: 'rgba(112, 88, 72, 0.2)',
    icon: '🌑'
  },
  steel: {
    name: 'steel',
    color: '#B8B8D0',
    bgColor: 'rgba(184, 184, 208, 0.2)',
    icon: '⚙️'
  },
  fairy: {
    name: 'fairy',
    color: '#EE99AC',
    bgColor: 'rgba(238, 153, 172, 0.2)',
    icon: '✨'
  }
};

export const getTypeInfo = (type: PokemonType): TypeInfo => POKEMON_TYPES[type];
