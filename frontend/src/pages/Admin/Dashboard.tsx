import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Users,
  Gamepad2,
  Star,
  TrendingUp,
  PlusCircle,
  BarChart3,
  PieChart,
  LayoutGrid,
  DollarSign,
  GraduationCap,
  Clock,
  Award,
  Sparkles,
  Printer,
  Trash2,
  CheckCircle,
  FileText,
  Layers,
  ChevronRight,
  BookOpen,
} from 'lucide-react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import api from '../../services/api'
import LoadingSpinner from '../../components/common/LoadingSpinner'
import Modal from '../../components/common/Modal'
import type { CustomDashboard, DashboardWidget, BusinessMetrics } from '../../types'

export default function AdminDashboard() {
  const queryClient = useQueryClient()
  const [selectedDashboardId, setSelectedDashboardId] = useState<string | null>(null)
  const [isBuilderOpen, setIsBuilderOpen] = useState(false)
  const [activePeriod, setActivePeriod] = useState<'7d' | '30d' | '90d' | 'all'>('30d')

  // Estado del formulario generador de dashboard
  const [newDashboard, setNewDashboard] = useState<{
    title: string
    description: string
    category: string
    selectedTemplate: string
    widgets: DashboardWidget[]
  }>({
    title: '',
    description: '',
    category: 'general',
    selectedTemplate: 'custom',
    widgets: [],
  })

  // Consulta de dashboards disponibles
  const { data: dashboards, isLoading: loadingDashboards } = useQuery<CustomDashboard[]>({
    queryKey: ['admin-dashboards'],
    queryFn: async () => {
      const { data } = await api.get<CustomDashboard[]>('/admin/dashboards')
      return data
    },
  })

  // Consulta de métricas de negocio en tiempo real
  const { data: metrics, isLoading: loadingMetrics } = useQuery<BusinessMetrics>({
    queryKey: ['admin-business-metrics'],
    queryFn: async () => {
      const { data } = await api.get<BusinessMetrics>('/admin/analytics/business-metrics')
      return data
    },
  })

  // Dashboard actual seleccionado
  const currentDashboard = dashboards?.find((d) =>
    selectedDashboardId ? d.id === selectedDashboardId : d.isDefault
  ) || dashboards?.[0]

  // Mutación para crear nuevo dashboard
  const createDashboardMutation = useMutation({
    mutationFn: (payload: any) => api.post('/admin/dashboards', payload),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['admin-dashboards'] })
      setIsBuilderOpen(false)
      if (res?.data?.data?.id) {
        setSelectedDashboardId(res.data.data.id)
      }
      setNewDashboard({
        title: '',
        description: '',
        category: 'general',
        selectedTemplate: 'custom',
        widgets: [],
      })
    },
  })

  // Mutación para eliminar dashboard
  const deleteDashboardMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/admin/dashboards/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-dashboards'] })
      setSelectedDashboardId(null)
    },
  })

  // Catálogo de widgets disponibles para armar dashboards
  const availableWidgets: Array<{
    id: string
    title: string
    type: 'stat' | 'bar' | 'pie' | 'table'
    width: '1/4' | '1/3' | '1/2' | 'full'
    metricKey: string
    description: string
    category: string
  }> = [
    { id: 'w_total_users', title: 'Usuarios Registrados', type: 'stat', width: '1/4', metricKey: 'users.total', description: 'Total de cuentas registradas', category: 'usuarios' },
    { id: 'w_premium_users', title: 'Suscripciones Premium', type: 'stat', width: '1/4', metricKey: 'users.premium', description: 'Usuarios con membresía de pago activa', category: 'ventas' },
    { id: 'w_conversion', title: 'Tasa de Conversión (%)', type: 'stat', width: '1/4', metricKey: 'users.conversionRate', description: 'Porcentaje de conversión free a premium', category: 'ventas' },
    { id: 'w_mrr', title: 'MRR Estimado (COP)', type: 'stat', width: '1/4', metricKey: 'finance.estimatedMRR', description: 'Ingresos recurrentes mensuales estimados', category: 'ventas' },
    { id: 'w_active_games', title: 'Juegos Activos', type: 'stat', width: '1/4', metricKey: 'games.active', description: 'Catálogo de juegos interactivos publicados', category: 'producto' },
    { id: 'w_play_hours', title: 'Horas Totales de Práctica', type: 'stat', width: '1/4', metricKey: 'games.totalPlayHours', description: 'Tiempo acumulado de uso de estudiantes', category: 'producto' },
    { id: 'w_avg_score', title: 'Puntaje Promedio', type: 'stat', width: '1/4', metricKey: 'games.averageScore', description: 'Rendimiento general en partidas', category: 'pedagogico' },
    { id: 'w_students_count', title: 'Total Estudiantes', type: 'stat', width: '1/4', metricKey: 'users.students', description: 'Cuentas con perfil estudiante', category: 'pedagogico' },
    { id: 'w_teachers_count', title: 'Docentes Activos', type: 'stat', width: '1/4', metricKey: 'users.teachers', description: 'Cuentas de educadores', category: 'pedagogico' },
    { id: 'w_parents_count', title: 'Padres de Familia', type: 'stat', width: '1/4', metricKey: 'users.parents', description: 'Cuentas de acompañamiento familiar', category: 'pedagogico' },
    { id: 'w_roles_pie', title: 'Distribución por Rol (Free / Premium / Admin)', type: 'pie', width: '1/2', metricKey: 'users.rolesDistribution', description: 'Gráfico circular de roles', category: 'usuarios' },
    { id: 'w_profiles_pie', title: 'Composición de la Comunidad Escolar', type: 'pie', width: '1/2', metricKey: 'users.profilesDistribution', description: 'Estudiantes vs Docentes vs Padres', category: 'pedagogico' },
    { id: 'w_categories_bar', title: 'Horas y Partidas por Asignatura', type: 'bar', width: '1/2', metricKey: 'games.categories', description: 'Matemáticas, Lenguaje, Ciencias, etc.', category: 'producto' },
    { id: 'w_plans_bar', title: 'Desglose de Planes (Mensual vs Anual)', type: 'bar', width: '1/2', metricKey: 'finance.plansBreakdown', description: 'Distribución de suscripciones de pago', category: 'ventas' },
    { id: 'w_top_games', title: 'Top 5 Juegos Más Populares', type: 'table', width: '1/2', metricKey: 'games.topGames', description: 'Tabla con partidas y tiempo jugado', category: 'producto' },
  ]

  // Plantillas de negocio predefinidas
  const handleApplyTemplate = (templateKey: string) => {
    if (templateKey === 'ventas') {
      setNewDashboard({
        title: 'Métricas de Ingresos y Suscripciones',
        description: 'Enfocado en la conversión premium, planes de pago y retorno financiero',
        category: 'ventas',
        selectedTemplate: 'ventas',
        widgets: [
          availableWidgets.find((w) => w.id === 'w_total_users')!,
          availableWidgets.find((w) => w.id === 'w_premium_users')!,
          availableWidgets.find((w) => w.id === 'w_conversion')!,
          availableWidgets.find((w) => w.id === 'w_mrr')!,
          availableWidgets.find((w) => w.id === 'w_roles_pie')!,
          availableWidgets.find((w) => w.id === 'w_plans_bar')!,
        ],
      })
    } else if (templateKey === 'pedagogico') {
      setNewDashboard({
        title: 'Monitoreo Pedagógico y Escolar',
        description: 'Seguimiento de alumnos, docentes y asignaturas con mayor rendimiento',
        category: 'pedagogico',
        selectedTemplate: 'pedagogico',
        widgets: [
          availableWidgets.find((w) => w.id === 'w_students_count')!,
          availableWidgets.find((w) => w.id === 'w_teachers_count')!,
          availableWidgets.find((w) => w.id === 'w_play_hours')!,
          availableWidgets.find((w) => w.id === 'w_avg_score')!,
          availableWidgets.find((w) => w.id === 'w_profiles_pie')!,
          availableWidgets.find((w) => w.id === 'w_categories_bar')!,
        ],
      })
    } else if (templateKey === 'producto') {
      setNewDashboard({
        title: 'Engagement de Juegos y Jugabilidad',
        description: 'Uso de juegos interactivos, retención y títulos más atractivos',
        category: 'producto',
        selectedTemplate: 'producto',
        widgets: [
          availableWidgets.find((w) => w.id === 'w_active_games')!,
          availableWidgets.find((w) => w.id === 'w_play_hours')!,
          availableWidgets.find((w) => w.id === 'w_avg_score')!,
          availableWidgets.find((w) => w.id === 'w_total_users')!,
          availableWidgets.find((w) => w.id === 'w_top_games')!,
          availableWidgets.find((w) => w.id === 'w_categories_bar')!,
        ],
      })
    } else {
      setNewDashboard((prev) => ({
        ...prev,
        selectedTemplate: 'custom',
        widgets: [
          availableWidgets[0],
          availableWidgets[1],
          availableWidgets[4],
          availableWidgets[5],
        ],
      }))
    }
  }

  const toggleWidget = (widget: typeof availableWidgets[0]) => {
    const exists = newDashboard.widgets.some((w) => w.id === widget.id)
    if (exists) {
      setNewDashboard((prev) => ({
        ...prev,
        widgets: prev.widgets.filter((w) => w.id !== widget.id),
      }))
    } else {
      setNewDashboard((prev) => ({
        ...prev,
        widgets: [...prev.widgets, widget],
      }))
    }
  }

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!newDashboard.title.trim()) return
    if (newDashboard.widgets.length === 0) {
      alert('Debes seleccionar al menos un widget para tu dashboard.')
      return
    }

    createDashboardMutation.mutate({
      title: newDashboard.title.trim(),
      description: newDashboard.description.trim(),
      category: newDashboard.category,
      widgets: newDashboard.widgets,
      filters: { period: activePeriod },
    })
  }

  // Helper para resolver el valor de métrica
  const getMetricValue = (key: string): any => {
    if (!metrics) return '—'
    const parts = key.split('.')
    let current: any = metrics
    for (const part of parts) {
      if (current === undefined || current === null) return '—'
      current = current[part]
    }
    return current ?? '—'
  }

  const formatCOP = (val: number) => {
    return new Intl.NumberFormat('es-CO', {
      style: 'currency',
      currency: 'COP',
      maximumFractionDigits: 0,
    }).format(val)
  }

  return (
    <div className="p-6 md:p-8 space-y-8">
      {/* Barra superior de título y selector dinámico de dashboards */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-primary font-display font-bold text-xs uppercase tracking-wider mb-1">
            <LayoutGrid className="w-4 h-4" />
            <span>Centro de Inteligencia de Negocio</span>
          </div>
          <h1 className="text-3xl md:text-4xl font-display font-black text-dark">
            {currentDashboard?.title || 'Dashboard del Negocio'}
          </h1>
          <p className="text-gray-500 text-sm mt-1">
            {currentDashboard?.description || 'Monitoreo de métricas clave de la plataforma educativa'}
          </p>
        </div>

        {/* Acciones principales: Generar nuevo dashboard + Imprimir */}
        <div className="flex items-center gap-3 flex-wrap">
          <button
            onClick={() => window.print()}
            className="btn-outline text-xs py-2 px-3.5 flex items-center gap-1.5"
            title="Imprimir o exportar a PDF"
          >
            <Printer className="w-4 h-4" />
            <span className="hidden sm:inline">Exportar / Imprimir</span>
          </button>

          <button
            onClick={() => {
              handleApplyTemplate('ventas')
              setIsBuilderOpen(true)
            }}
            className="btn-primary text-xs py-2 px-4 flex items-center gap-2 shadow-md hover:shadow-lg transition-all"
          >
            <Sparkles className="w-4 h-4" />
            <span>+ Generar Nuevo Dashboard</span>
          </button>
        </div>
      </div>

      {/* Selector de Dashboards de Negocio (Pestañas interactivas) */}
      <div className="bg-white rounded-2xl shadow-card p-3 flex flex-col md:flex-row items-center justify-between gap-3">
        <div className="flex items-center gap-2 overflow-x-auto w-full md:w-auto pb-2 md:pb-0">
          <span className="text-xs font-display font-bold text-gray-400 uppercase tracking-wider px-2 flex-shrink-0">
            Dashboards:
          </span>
          {(dashboards || []).map((dash) => {
            const isSelected = currentDashboard?.id === dash.id
            return (
              <button
                key={dash.id}
                onClick={() => setSelectedDashboardId(dash.id)}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-display font-bold whitespace-nowrap transition-all ${
                  isSelected
                    ? 'bg-primary text-white shadow-sm'
                    : 'bg-gray-50 text-gray-600 hover:bg-gray-100 hover:text-dark'
                }`}
              >
                <span>
                  {dash.category === 'ventas' ? '💼' :
                   dash.category === 'pedagogico' ? '📚' :
                   dash.category === 'producto' ? '🎮' : '📊'}
                </span>
                <span>{dash.title}</span>
                {dash.isDefault && (
                  <span className={`text-[10px] px-1.5 py-0.5 rounded ${
                    isSelected ? 'bg-white/20 text-white' : 'bg-gray-200 text-gray-600'
                  }`}>
                    Principal
                  </span>
                )}
              </button>
            )
          })}
        </div>

        {/* Filtro de Período y Borrar Dashboard personalizado */}
        <div className="flex items-center gap-2 self-end md:self-auto flex-shrink-0">
          <div className="flex items-center bg-gray-100 p-1 rounded-xl text-xs font-semibold">
            {(['7d', '30d', '90d', 'all'] as const).map((p) => (
              <button
                key={p}
                onClick={() => setActivePeriod(p)}
                className={`px-2.5 py-1 rounded-lg transition-colors ${
                  activePeriod === p ? 'bg-white text-primary shadow-xs' : 'text-gray-500 hover:text-dark'
                }`}
              >
                {p === '7d' ? '7 Días' : p === '30d' ? '30 Días' : p === '90d' ? '3 Meses' : 'Histórico'}
              </button>
            ))}
          </div>

          {currentDashboard && !currentDashboard.isDefault && (
            <button
              onClick={() => {
                if (confirm(`¿Eliminar el dashboard "${currentDashboard.title}"?`)) {
                  deleteDashboardMutation.mutate(currentDashboard.id)
                }
              }}
              className="p-2 text-red-400 hover:text-red-600 hover:bg-red-50 rounded-xl transition-colors"
              title="Eliminar este dashboard"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Carga de datos */}
      {loadingMetrics || loadingDashboards ? (
        <div className="flex justify-center py-24">
          <LoadingSpinner size="lg" />
        </div>
      ) : (
        <div className="space-y-8">
          {/* RENDERIZADO DINÁMICO DE WIDGETS SEGÚN EL DASHBOARD SELECCIONADO */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {(currentDashboard?.widgets || [])
              .filter((w) => w.type === 'stat')
              .map((w, idx) => {
                const val = getMetricValue(w.metricKey)
                const isCurrency = w.metricKey.includes('MRR')
                const displayVal = isCurrency && typeof val === 'number' ? formatCOP(val) : val

                // Iconos representativos
                let icon = <TrendingUp className="w-6 h-6" />
                let color = 'bg-primary-50 text-primary'
                if (w.metricKey.includes('users.premium') || w.metricKey.includes('conversion')) {
                  icon = <Star className="w-6 h-6" />
                  color = 'bg-accent/10 text-accent'
                } else if (w.metricKey.includes('estimatedMRR')) {
                  icon = <DollarSign className="w-6 h-6" />
                  color = 'bg-green-50 text-green-600'
                } else if (w.metricKey.includes('games')) {
                  icon = <Gamepad2 className="w-6 h-6" />
                  color = 'bg-secondary/10 text-secondary'
                } else if (w.metricKey.includes('students')) {
                  icon = <GraduationCap className="w-6 h-6" />
                  color = 'bg-blue-50 text-blue-600'
                } else if (w.metricKey.includes('PlayHours')) {
                  icon = <Clock className="w-6 h-6" />
                  color = 'bg-amber-50 text-amber-600'
                } else if (w.metricKey.includes('Score')) {
                  icon = <Award className="w-6 h-6" />
                  color = 'bg-purple-50 text-purple-600'
                }

                return (
                  <motion.div
                    key={w.id || idx}
                    initial={{ opacity: 0, y: 15 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.05 }}
                    className="bg-white rounded-3xl shadow-card p-6 border border-gray-50 flex flex-col justify-between"
                  >
                    <div className="flex items-center justify-between mb-4">
                      <div className={`w-12 h-12 rounded-2xl ${color} flex items-center justify-center`}>
                        {icon}
                      </div>
                      <span className="text-[11px] font-bold text-gray-400 bg-gray-50 px-2 py-0.5 rounded-full">
                        KPI
                      </span>
                    </div>
                    <div>
                      <p className="text-3xl font-display font-black text-dark tracking-tight">
                        {displayVal}
                      </p>
                      <p className="text-gray-500 text-sm font-medium mt-1">{w.title}</p>
                    </div>
                  </motion.div>
                )
              })}
          </div>

          {/* Widgets Complejos (Gráficos, Distribuciones, Tablas) */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {(currentDashboard?.widgets || [])
              .filter((w) => w.type !== 'stat')
              .map((w, idx) => {
                // 1. Gráfico Circular de Distribución de Roles
                if (w.metricKey === 'users.rolesDistribution') {
                  const free = metrics?.users.free || 0
                  const premium = metrics?.users.premium || 0
                  const admin = metrics?.users.admin || 0
                  const total = (free + premium + admin) || 1

                  const freePct = Math.round((free / total) * 100)
                  const premPct = Math.round((premium / total) * 100)
                  const admPct = Math.round((admin / total) * 100)

                  return (
                    <div key={w.id || idx} className="bg-white rounded-3xl shadow-card p-6 border border-gray-50">
                      <div className="flex items-center justify-between mb-6">
                        <div className="flex items-center gap-2">
                          <PieChart className="w-5 h-5 text-primary" />
                          <h2 className="font-display font-black text-dark text-lg">{w.title}</h2>
                        </div>
                        <span className="text-xs text-gray-400 font-semibold">{total} Cuentas</span>
                      </div>

                      {/* Barra de distribución visual interactiva */}
                      <div className="h-6 w-full rounded-full bg-gray-100 flex overflow-hidden p-1 gap-1 mb-6 shadow-inner">
                        <div style={{ width: `${Math.max(freePct, 5)}%` }} className="bg-gray-400 rounded-l-full transition-all" title={`Free: ${free}`} />
                        <div style={{ width: `${Math.max(premPct, 5)}%` }} className="bg-accent transition-all" title={`Premium: ${premium}`} />
                        <div style={{ width: `${Math.max(admPct, 5)}%` }} className="bg-primary rounded-r-full transition-all" title={`Admin: ${admin}`} />
                      </div>

                      <div className="grid grid-cols-3 gap-4">
                        <div className="p-3 rounded-2xl bg-gray-50 border border-gray-100">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="w-3 h-3 rounded-full bg-gray-400" />
                            <span className="text-xs font-semibold text-gray-600">Free</span>
                          </div>
                          <p className="text-xl font-display font-black text-dark">{free}</p>
                          <p className="text-xs text-gray-400">{freePct}% del total</p>
                        </div>
                        <div className="p-3 rounded-2xl bg-amber-50/50 border border-amber-100">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="w-3 h-3 rounded-full bg-accent" />
                            <span className="text-xs font-semibold text-accent">Premium</span>
                          </div>
                          <p className="text-xl font-display font-black text-dark">{premium}</p>
                          <p className="text-xs text-accent font-semibold">{premPct}% de conversión</p>
                        </div>
                        <div className="p-3 rounded-2xl bg-primary-50/40 border border-primary-100">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="w-3 h-3 rounded-full bg-primary" />
                            <span className="text-xs font-semibold text-primary">Admin</span>
                          </div>
                          <p className="text-xl font-display font-black text-dark">{admin}</p>
                          <p className="text-xs text-primary font-semibold">{admPct}% administradores</p>
                        </div>
                      </div>
                    </div>
                  )
                }

                // 2. Gráfico de Composición Escolar (Estudiantes / Docentes / Padres)
                if (w.metricKey === 'users.profilesDistribution') {
                  const students = metrics?.users.students || 0
                  const teachers = metrics?.users.teachers || 0
                  const parents = metrics?.users.parents || 0
                  const total = (students + teachers + parents) || 1

                  return (
                    <div key={w.id || idx} className="bg-white rounded-3xl shadow-card p-6 border border-gray-50">
                      <div className="flex items-center justify-between mb-6">
                        <div className="flex items-center gap-2">
                          <GraduationCap className="w-5 h-5 text-secondary" />
                          <h2 className="font-display font-black text-dark text-lg">{w.title}</h2>
                        </div>
                        <span className="text-xs text-gray-400 font-semibold">{total} Comunidad</span>
                      </div>

                      <div className="space-y-4">
                        {[
                          { label: '🎒 Estudiantes', count: students, color: 'bg-blue-500', bg: 'bg-blue-50', text: 'text-blue-700' },
                          { label: '👩‍🏫 Docentes', count: teachers, color: 'bg-purple-500', bg: 'bg-purple-50', text: 'text-purple-700' },
                          { label: '👨‍👩‍👧 Padres de Familia', count: parents, color: 'bg-amber-500', bg: 'bg-amber-50', text: 'text-amber-700' },
                        ].map((item) => {
                          const pct = Math.round((item.count / total) * 100)
                          return (
                            <div key={item.label} className="space-y-1.5">
                              <div className="flex justify-between text-xs font-semibold">
                                <span className={item.text}>{item.label}</span>
                                <span className="text-gray-500">{item.count} ({pct}%)</span>
                              </div>
                              <div className="h-3 w-full bg-gray-100 rounded-full overflow-hidden">
                                <motion.div
                                  initial={{ width: 0 }}
                                  animate={{ width: `${pct}%` }}
                                  transition={{ duration: 0.8 }}
                                  className={`h-full ${item.color} rounded-full`}
                                />
                              </div>
                            </div>
                          )
                        })}
                      </div>
                    </div>
                  )
                }

                // 3. Gráfico de Barras: Horas / Partidas por Asignatura
                if (w.metricKey === 'games.categories' || w.metricKey === 'games.categoriesHours') {
                  const categories = metrics?.games.categories || []
                  const maxHours = Math.max(...categories.map((c) => c.hours), 1)

                  return (
                    <div key={w.id || idx} className="bg-white rounded-3xl shadow-card p-6 border border-gray-50">
                      <div className="flex items-center justify-between mb-6">
                        <div className="flex items-center gap-2">
                          <BarChart3 className="w-5 h-5 text-accent" />
                          <h2 className="font-display font-black text-dark text-lg">{w.title}</h2>
                        </div>
                        <span className="text-xs text-gray-400 font-semibold">Horas acumuladas</span>
                      </div>

                      <div className="space-y-4">
                        {categories.length === 0 ? (
                          <p className="text-sm text-gray-400 text-center py-6">Aún no hay partidas registradas.</p>
                        ) : (
                          categories.map((c) => {
                            const barPct = Math.round((c.hours / maxHours) * 100)
                            return (
                              <div key={c.category} className="space-y-1">
                                <div className="flex justify-between text-xs font-semibold">
                                  <span className="text-dark">{c.category} ({c.gamesCount} juegos)</span>
                                  <span className="text-primary font-bold">{c.hours} hrs ({c.plays} partidas)</span>
                                </div>
                                <div className="h-3 w-full bg-gray-100 rounded-full overflow-hidden">
                                  <motion.div
                                    initial={{ width: 0 }}
                                    animate={{ width: `${barPct}%` }}
                                    transition={{ duration: 0.6 }}
                                    className="h-full bg-gradient-to-r from-primary to-accent rounded-full"
                                  />
                                </div>
                              </div>
                            )
                          })
                        )}
                      </div>
                    </div>
                  )
                }

                // 4. Tabla de Top 5 Juegos
                if (w.metricKey === 'games.topGames') {
                  const top = metrics?.games.topGames || []
                  return (
                    <div key={w.id || idx} className="bg-white rounded-3xl shadow-card p-6 border border-gray-50">
                      <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center gap-2">
                          <Award className="w-5 h-5 text-warning" />
                          <h2 className="font-display font-black text-dark text-lg">{w.title}</h2>
                        </div>
                        <span className="text-xs text-gray-400 font-semibold">Mayor engagement</span>
                      </div>

                      <div className="overflow-x-auto">
                        <table className="w-full text-xs">
                          <thead className="bg-gray-50 border-b border-gray-100">
                            <tr>
                              <th className="text-left p-2.5 font-bold text-gray-600">Título</th>
                              <th className="text-left p-2.5 font-bold text-gray-600">Materia</th>
                              <th className="text-center p-2.5 font-bold text-gray-600">Partidas</th>
                              <th className="text-right p-2.5 font-bold text-gray-600">Minutos</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-gray-50">
                            {top.length === 0 ? (
                              <tr>
                                <td colSpan={4} className="text-center py-6 text-gray-400">
                                  Sin partidas registradas aún.
                                </td>
                              </tr>
                            ) : (
                              top.map((g, i) => (
                                <tr key={g.title} className="hover:bg-gray-50">
                                  <td className="p-2.5 font-semibold text-dark flex items-center gap-2">
                                    <span className="w-5 h-5 rounded-full bg-primary-50 text-primary flex items-center justify-center font-bold text-[10px]">
                                      {i + 1}
                                    </span>
                                    <span>{g.title}</span>
                                  </td>
                                  <td className="p-2.5 text-gray-500">{g.category}</td>
                                  <td className="p-2.5 text-center font-bold text-primary">{g.plays}</td>
                                  <td className="p-2.5 text-right font-medium text-gray-700">
                                    {Math.round(g.playTime / 60)} min
                                  </td>
                                </tr>
                              ))
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )
                }

                // 5. Desglose de Planes (Mensual vs Anual)
                if (w.metricKey === 'finance.plansBreakdown') {
                  const m = metrics?.finance.activeMonthly || 0
                  const a = metrics?.finance.activeAnnual || 0
                  const total = m + a || 1
                  const mPct = Math.round((m / total) * 100)
                  const aPct = Math.round((a / total) * 100)

                  return (
                    <div key={w.id || idx} className="bg-white rounded-3xl shadow-card p-6 border border-gray-50">
                      <div className="flex items-center justify-between mb-6">
                        <div className="flex items-center gap-2">
                          <DollarSign className="w-5 h-5 text-green-600" />
                          <h2 className="font-display font-black text-dark text-lg">{w.title}</h2>
                        </div>
                        <span className="text-xs text-gray-400 font-semibold">{total} Suscripciones</span>
                      </div>

                      <div className="grid grid-cols-2 gap-4 mb-6">
                        <div className="p-4 rounded-2xl bg-blue-50/60 border border-blue-100">
                          <p className="text-xs font-semibold text-blue-700 mb-1">Plan Mensual ($15.000)</p>
                          <p className="text-2xl font-display font-black text-dark">{m}</p>
                          <p className="text-xs text-gray-500 mt-1">{mPct}% de suscriptores</p>
                        </div>
                        <div className="p-4 rounded-2xl bg-green-50/60 border border-green-100">
                          <p className="text-xs font-semibold text-green-700 mb-1">Plan Anual ($120.000)</p>
                          <p className="text-2xl font-display font-black text-dark">{a}</p>
                          <p className="text-xs text-gray-500 mt-1">{aPct}% de suscriptores</p>
                        </div>
                      </div>

                      <div className="p-3 rounded-xl bg-gray-50 text-xs text-gray-600 flex items-center justify-between">
                        <span>Solicitudes pendientes por activar:</span>
                        <span className="font-bold text-accent px-2 py-0.5 bg-accent/10 rounded-full">
                          {metrics?.finance.pendingSubscriptions || 0} pendientes
                        </span>
                      </div>
                    </div>
                  )
                }

                return null
              })}
          </div>

          {/* Acciones rápidas de Administración */}
          <div className="bg-white rounded-3xl shadow-card p-6 border border-gray-50">
            <h2 className="font-display font-black text-dark text-lg mb-4 flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-primary" />
              <span>Acciones Rápidas del Sistema</span>
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[
                { href: '/admin/usuarios', label: '+ Agregar / Ver Usuarios', color: 'btn-primary' },
                { href: '/admin/juegos', label: '+ Publicar Nuevo Juego', color: 'btn-secondary' },
                { href: '/admin/videos', label: '+ Subir Video Educativo', color: 'btn-outline' },
                { href: '/admin/articulos', label: '+ Redactar Artículo', color: 'btn-ghost' },
              ].map((action) => (
                <a key={action.label} href={action.href} className={`${action.color} text-xs py-3 text-center rounded-xl font-bold`}>
                  {action.label}
                </a>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* MODAL GENERADOR DE DASHBOARDS DE NEGOCIO */}
      <Modal
        isOpen={isBuilderOpen}
        onClose={() => setIsBuilderOpen(false)}
        title="Generador de Dashboards de Negocio"
        size="xl"
      >
        <form onSubmit={handleCreateSubmit} className="space-y-6">
          <p className="text-xs text-gray-500">
            Crea un nuevo panel analítico a la medida seleccionando una plantilla rápida o escogiendo los widgets y métricas que respondan a la necesidad actual de tu negocio.
          </p>

          {/* Paso 1: Información General */}
          <div className="space-y-3">
            <h3 className="text-xs font-display font-bold text-dark uppercase tracking-wider flex items-center gap-1.5">
              <FileText className="w-4 h-4 text-primary" />
              <span>1. Definición del Dashboard</span>
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-dark mb-1">Título del Dashboard *</label>
                <input
                  type="text"
                  required
                  value={newDashboard.title}
                  onChange={(e) => setNewDashboard({ ...newDashboard, title: e.target.value })}
                  placeholder="Ej: Análisis de Campaña Regreso a Clases"
                  className="input-field text-sm w-full py-2"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-dark mb-1">Categoría de Negocio</label>
                <select
                  value={newDashboard.category}
                  onChange={(e) => setNewDashboard({ ...newDashboard, category: e.target.value })}
                  className="input-field text-sm w-full py-2"
                >
                  <option value="general">📊 General</option>
                  <option value="ventas">💼 Ventas & Finanzas</option>
                  <option value="pedagogico">📚 Pedagógico & Escuelas</option>
                  <option value="producto">🎮 Producto & Juegos</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold text-dark mb-1">Objetivo / Justificación de Negocio</label>
              <input
                type="text"
                value={newDashboard.description}
                onChange={(e) => setNewDashboard({ ...newDashboard, description: e.target.value })}
                placeholder="Ej: Medir la adopción en colegios y conversión a membresía premium"
                className="input-field text-sm w-full py-2"
              />
            </div>
          </div>

          {/* Paso 2: Plantillas de Negocio Rápidas */}
          <div className="space-y-2">
            <h3 className="text-xs font-display font-bold text-dark uppercase tracking-wider flex items-center gap-1.5">
              <Layers className="w-4 h-4 text-secondary" />
              <span>2. Seleccionar Plantilla o Personalizado</span>
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {[
                { id: 'ventas', label: 'Finanzas & Ventas', icon: '💼' },
                { id: 'pedagogico', label: 'Pedagógico & Alumnos', icon: '📚' },
                { id: 'producto', label: 'Juegos & Retención', icon: '🎮' },
                { id: 'custom', label: 'Personalizado', icon: '🛠️' },
              ].map((tpl) => (
                <button
                  type="button"
                  key={tpl.id}
                  onClick={() => handleApplyTemplate(tpl.id)}
                  className={`p-3 rounded-2xl border text-left transition-all ${
                    newDashboard.selectedTemplate === tpl.id
                      ? 'border-primary bg-primary-50/50 shadow-xs'
                      : 'border-gray-200 hover:border-gray-300 bg-white'
                  }`}
                >
                  <span className="text-2xl mb-1 block">{tpl.icon}</span>
                  <p className="text-xs font-display font-bold text-dark">{tpl.label}</p>
                </button>
              ))}
            </div>
          </div>

          {/* Paso 3: Selector de Widgets */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-display font-bold text-dark uppercase tracking-wider flex items-center gap-1.5">
                <BarChart3 className="w-4 h-4 text-accent" />
                <span>3. Widgets y Métricas a Incluir ({newDashboard.widgets.length} seleccionados)</span>
              </h3>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-56 overflow-y-auto p-1 border border-gray-100 rounded-2xl bg-gray-50/50">
              {availableWidgets.map((w) => {
                const isSelected = newDashboard.widgets.some((x) => x.id === w.id)
                return (
                  <div
                    key={w.id}
                    onClick={() => toggleWidget(w)}
                    className={`p-3 rounded-xl border cursor-pointer transition-all flex items-center justify-between ${
                      isSelected
                        ? 'border-primary bg-primary-50 text-dark font-medium shadow-xs'
                        : 'border-gray-200 bg-white text-gray-600 hover:bg-gray-50'
                    }`}
                  >
                    <div>
                      <p className="text-xs font-display font-bold">{w.title}</p>
                      <p className="text-[11px] text-gray-400">{w.description}</p>
                    </div>
                    <div className={`w-5 h-5 rounded-full flex items-center justify-center text-xs flex-shrink-0 ${
                      isSelected ? 'bg-primary text-white font-bold' : 'border border-gray-300'
                    }`}>
                      {isSelected ? '✓' : ''}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          {/* Botones de acción */}
          <div className="flex items-center justify-end gap-3 pt-3 border-t border-gray-100">
            <button
              type="button"
              onClick={() => setIsBuilderOpen(false)}
              className="btn-ghost text-sm py-2 px-4"
              disabled={createDashboardMutation.isPending}
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={createDashboardMutation.isPending}
              className="btn-primary text-sm py-2 px-6 flex items-center gap-2"
            >
              {createDashboardMutation.isPending ? (
                <>
                  <LoadingSpinner size="sm" />
                  <span>Generando Dashboard...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>Generar y Guardar Dashboard</span>
                </>
              )}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
