import type { Game } from '../types'

// ── MATEMÁTICAS ──────────────────────────────────────────────────────────────

export const primeNumbersGame: Game = {
  id: 'local-prime-numbers-jungle',
  title: 'Matemáticas divertidas',
  slug: 'matematicas-divertidas',
  description: 'Explora la selva, resuelve desafíos y aprende sobre los números primos.',
  category: 'Matemáticas',
  level: 'primaria',
  coverUrl: '',
  embedUrlDemo: '/games/numeros-primos/index.html',
  isActive: true,
  isPremium: false,
  createdAt: '',
}

export const divisionsGame: Game = {
  id: 'local-basic-divisions-jungle',
  title: 'Aventura de divisiones',
  slug: 'divisiones',
  description: 'Recorre la selva, supera obstáculos y resuelve divisiones en cinco tableros progresivos.',
  category: 'Matemáticas',
  level: 'primaria',
  coverUrl: '',
  embedUrlDemo: '/games/Divisiones/index.html',
  isActive: true,
  isPremium: false,
  createdAt: '',
}

export const jungleMultiplicationGame: Game = {
  id: 'local-jungle-multiplications',
  title: 'Aventura de multiplicaciones',
  slug: 'multiplicaciones-en-la-selva',
  description: 'Explora la selva, supera obstáculos y practica las tablas de multiplicar en cinco tableros.',
  category: 'Matemáticas',
  level: 'primaria',
  coverUrl: '',
  embedUrlDemo: '/games/multiplicaciones-selva/index.html',
  isActive: true,
  isPremium: false,
  createdAt: '',
}

// ── ESPAÑOL ──────────────────────────────────────────────────────────────────

export const readingAdventureGame: Game = {
  id: 'local-reading-adventure',
  title: 'Lectura Aventurera',
  slug: 'lectura-aventurera',
  description: 'Recorre mundos mágicos mientras mejoras tu comprensión lectora con historias interactivas.',
  category: 'Español',
  level: 'primaria',
  coverUrl: '',
  embedUrlDemo: '', // en desarrollo
  isActive: false,
  isPremium: false,
  createdAt: '',
}

export const syllableHunterGame: Game = {
  id: 'local-syllable-hunter',
  title: 'Cazador de Sílabas',
  slug: 'cazador-de-silabas',
  description: 'Atrapa sílabas para formar palabras y mejorar tu ortografía en esta aventura de selva.',
  category: 'Español',
  level: 'primaria',
  coverUrl: '',
  embedUrlDemo: '', // en desarrollo
  isActive: false,
  isPremium: false,
  createdAt: '',
}

export const magicSpellingGame: Game = {
  id: 'local-magic-spelling',
  title: 'Ortografía Mágica',
  slug: 'ortografia-magica',
  description: 'Domina las reglas de ortografía con hechizos y pociones en este juego de magia.',
  category: 'Español',
  level: 'primaria',
  coverUrl: '',
  embedUrlDemo: '', // en desarrollo
  isActive: false,
  isPremium: false,
  createdAt: '',
}

// ── INGLÉS ───────────────────────────────────────────────────────────────────

export const safariVocabularyGame: Game = {
  id: 'local-safari-vocabulary',
  title: 'Safari Vocabulary Quest',
  slug: 'safari-vocabulary',
  description: 'Aprende vocabulario en inglés explorando la sabana y encontrando animales exóticos.',
  category: 'Inglés',
  level: 'primaria',
  coverUrl: '',
  embedUrlDemo: '', // en desarrollo
  isActive: false,
  isPremium: false,
  createdAt: '',
}

export const wordMatchGame: Game = {
  id: 'local-word-match',
  title: 'Word Match',
  slug: 'word-match',
  description: 'Empareja palabras en inglés con sus imágenes para ampliar tu vocabulario.',
  category: 'Inglés',
  level: 'primaria',
  coverUrl: '',
  embedUrlDemo: '', // en desarrollo
  isActive: false,
  isPremium: false,
  createdAt: '',
}

export const actionVerbsGame: Game = {
  id: 'local-action-verbs',
  title: 'Action Verbs Adventure',
  slug: 'action-verbs',
  description: 'Aprende verbos de acción en inglés mientras ayudas a tu personaje a superar obstáculos.',
  category: 'Inglés',
  level: 'primaria',
  coverUrl: '',
  embedUrlDemo: '', // en desarrollo
  isActive: false,
  isPremium: false,
  createdAt: '',
}

// ── APRENDIZAJE INICIAL ───────────────────────────────────────────────────────

export const shapesTrainGame: Game = {
  id: 'local-shapes-train',
  title: 'Tren de Formas',
  slug: 'tren-de-formas',
  description: 'Aprende las formas geométricas básicas viajando en un tren colorido por mundos fantásticos.',
  category: 'Aprendizaje Inicial',
  level: 'preescolar',
  coverUrl: '',
  embedUrlDemo: '', // en desarrollo
  isActive: false,
  isPremium: false,
  createdAt: '',
}

export const magicCountingGame: Game = {
  id: 'local-magic-counting',
  title: 'Conteo Mágico',
  slug: 'conteo-magico',
  description: 'Cuenta objetos mágicos y aprende los números del 1 al 20 con animaciones encantadoras.',
  category: 'Aprendizaje Inicial',
  level: 'preescolar',
  coverUrl: '',
  embedUrlDemo: '', // en desarrollo
  isActive: false,
  isPremium: false,
  createdAt: '',
}

export const tracesAndLettersGame: Game = {
  id: 'local-traces-letters',
  title: 'Trazos y Letras',
  slug: 'trazos-y-letras',
  description: 'Practica el trazo de letras y números con guías animadas en un cuaderno interactivo.',
  category: 'Aprendizaje Inicial',
  level: 'preescolar',
  coverUrl: '',
  embedUrlDemo: '', // en desarrollo
  isActive: false,
  isPremium: false,
  createdAt: '',
}

// ── EXPORTS ───────────────────────────────────────────────────────────────────

/** Juegos con archivo real (activos) — aparecen en la página principal */
export const localGames = [primeNumbersGame, divisionsGame, jungleMultiplicationGame]

/** Todos los juegos locales por categoría para el portal de juegos */
export const allLocalGames = [
  // Matemáticas
  primeNumbersGame,
  divisionsGame,
  jungleMultiplicationGame,
  // Español
  readingAdventureGame,
  syllableHunterGame,
  magicSpellingGame,
  // Inglés
  safariVocabularyGame,
  wordMatchGame,
  actionVerbsGame,
  // Aprendizaje Inicial
  shapesTrainGame,
  magicCountingGame,
  tracesAndLettersGame,
]

export const LOCAL_CATEGORIES = ['Todos', 'Matemáticas', 'Español', 'Inglés', 'Aprendizaje Inicial'] as const
export type LocalCategory = typeof LOCAL_CATEGORIES[number]
