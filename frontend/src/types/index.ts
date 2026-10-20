// ── Usuarios ──────────────────────────────────────────────────────────────────

export type UserRole = 'free' | 'premium' | 'admin'
export type ProfileType = 'parent' | 'student' | 'teacher'

export interface User {
  id: string
  fullName: string
  email: string
  role: UserRole
  profileType: ProfileType
  avatarUrl?: string
  createdAt: string
}

export interface AuthState {
  user: User | null
  isLoading: boolean
  isAuthenticated: boolean
}

// ── Suscripciones ─────────────────────────────────────────────────────────────

export type SubscriptionPlan = 'monthly' | 'annual'
export type SubscriptionStatus = 'active' | 'cancelled' | 'expired' | 'pending'

export interface Subscription {
  id: string
  userId: string
  plan: SubscriptionPlan
  status: SubscriptionStatus
  startedAt: string
  expiresAt: string
  paymentRef?: string
}

// ── Juegos ────────────────────────────────────────────────────────────────────

export interface Game {
  id: string
  title: string
  slug: string
  description: string
  category: string
  level: 'preescolar' | 'primaria' | 'secundaria'
  coverUrl: string
  embedUrlDemo: string
  embedUrlFull?: string // solo para usuarios premium
  isActive: boolean
  isPremium: boolean
  createdAt: string
}

export interface GameProgress {
  gameId: string
  score: number
  levelReached: number
  playTimeSeconds: number
  updatedAt: string
}

// ── Videos ────────────────────────────────────────────────────────────────────

export interface Video {
  id: string
  title: string
  slug: string
  description: string
  embedUrl: string
  isPremium: boolean
  category: string
  thumbnailUrl: string
  createdAt: string
}

// ── Artículos ─────────────────────────────────────────────────────────────────

export interface Article {
  id: string
  title: string
  slug: string
  content: string    // HTML sanitizado
  excerpt: string
  coverUrl: string
  category: string
  author: Pick<User, 'id' | 'fullName' | 'avatarUrl'>
  isPublished: boolean
  publishedAt: string
  createdAt: string
}

// ── Formularios ───────────────────────────────────────────────────────────────

export interface ContactFormData {
  name: string
  email: string
  subject: string
  message: string
}

export interface PremiumRequestData {
  plan: SubscriptionPlan
  paymentMethod: 'cash' | 'nequi' | 'transfer'
  notes?: string
}

// ── API genérico ──────────────────────────────────────────────────────────────

export interface ApiResponse<T> {
  data: T
  message?: string
}

export interface PaginatedResponse<T> {
  data: T[]
  total: number
  page: number
  limit: number
  totalPages: number
}

export interface ApiError {
  message: string
  statusCode: number
  errors?: Record<string, string[]>
}

// ── Creación Manual de Usuarios (Admin) ───────────────────────

export interface CreateUserData {
  fullName: string
  email: string
  password: string
  role: UserRole
  profileType?: ProfileType
  teacherId?: string
  groupName?: string
}

// ── Dashboards Personalizados de Negocio ───────────────────────

export interface DashboardWidget {
  id: string
  title: string
  type: 'stat' | 'bar' | 'pie' | 'line' | 'table' | 'kpi_group'
  width: '1/4' | '1/3' | '1/2' | '2/3' | 'full'
  metricKey: string
  chartType?: 'bar' | 'line' | 'doughnut' | 'progress'
  description?: string
}

export interface DashboardFilters {
  period?: '7d' | '30d' | '90d' | 'year' | 'all'
  role?: string
  category?: string
}

export interface CustomDashboard {
  id: string
  title: string
  description?: string
  category: string
  widgets: DashboardWidget[]
  filters: DashboardFilters
  isDefault: boolean
  createdAt: string
  updatedAt: string
}

export interface BusinessMetrics {
  users: {
    total: number
    free: number
    premium: number
    admin: number
    students: number
    teachers: number
    parents: number
    conversionRate: number
  }
  finance: {
    activeSubscriptions: number
    activeMonthly: number
    activeAnnual: number
    pendingSubscriptions: number
    estimatedMRR: number
  }
  games: {
    total: number
    active: number
    totalPlays: number
    totalPlayHours: number
    averageScore: number
    topGames: Array<{
      title: string
      category: string
      plays: number
      totalScore: number
      playTime: number
    }>
    categories: Array<{
      category: string
      plays: number
      hours: number
      gamesCount: number
    }>
  }
}

// ── Reportes para Perfil Docente ──────────────────────────────

export interface StudentGameDetail {
  gameId: string
  gameTitle: string
  category: string
  score: number
  levelReached: number
  playTimeMinutes: number
  lastPlayedAt: string
}

export interface StudentUsageReport {
  studentId: string
  fullName: string
  email: string
  avatarUrl?: string
  groupName: string
  totalGamesPlayed: number
  totalPlayTimeMinutes: number
  totalPlayTimeHours: number
  averageScore: number
  highestScore: number
  highestLevel: number
  lastActive: string | null
  status: 'Excelente' | 'Buen Ritmo' | 'Requiere Refuerzo' | 'Sin Actividad'
  games: StudentGameDetail[]
}

export interface CategorySummary {
  category: string
  totalPlayMinutes: number
  averageScore: number
  gamesCount: number
}

export interface TeacherUsageResponse {
  summary: {
    totalStudents: number
    totalHours: number
    averageScore: number
    activeGamesCount: number
    statusCounts: {
      excelente: number
      buenRitmo: number
      requiereRefuerzo: number
      sinActividad: number
    }
  }
  categoryBreakdown: CategorySummary[]
  students: StudentUsageReport[]
}

