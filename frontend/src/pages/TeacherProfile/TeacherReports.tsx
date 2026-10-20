import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Users,
  Clock,
  Award,
  Gamepad2,
  Search,
  UserPlus,
  Printer,
  ChevronRight,
  Sparkles,
  BookOpen,
  Calendar,
  AlertTriangle,
  CheckCircle2,
  TrendingUp,
  BarChart2,
  Filter,
  X,
} from 'lucide-react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import api from '../../services/api'
import LoadingSpinner from '../../components/common/LoadingSpinner'
import Modal from '../../components/common/Modal'
import { useAuth } from '../../hooks/useAuth'
import type { TeacherUsageResponse, StudentUsageReport } from '../../types'

interface AvailableStudent {
  id: string
  fullName: string
  email: string
  isAssigned: boolean
  groupName: string | null
}

export default function TeacherReports() {
  const queryClient = useQueryClient()
  const { user } = useAuth()

  const [searchTerm, setSearchTerm] = useState('')
  const [selectedGroup, setSelectedGroup] = useState<string>('all')
  const [selectedStatus, setSelectedStatus] = useState<string>('all')

  // Modales
  const [selectedStudent, setSelectedStudent] = useState<StudentUsageReport | null>(null)
  const [isAssignModalOpen, setIsAssignModalOpen] = useState(false)
  const [assignForm, setAssignForm] = useState({ studentId: '', groupName: 'Grado 1A' })
  const [assignSuccess, setAssignSuccess] = useState<string | null>(null)
  const [assignError, setAssignError] = useState<string | null>(null)

  // Consulta de reportes de utilización de alumnos
  const { data: reportData, isLoading } = useQuery<TeacherUsageResponse>({
    queryKey: ['teacher-usage-reports'],
    queryFn: async () => {
      const { data } = await api.get<TeacherUsageResponse>('/teacher/reports/usage')
      return data
    },
  })

  // Consulta de alumnos disponibles para vincular
  const { data: availableStudents } = useQuery<AvailableStudent[]>({
    queryKey: ['teacher-available-students'],
    queryFn: async () => {
      const { data } = await api.get<AvailableStudent[]>('/teacher/available-students')
      return data
    },
    enabled: isAssignModalOpen,
  })

  // Mutación para vincular alumno
  const assignMutation = useMutation({
    mutationFn: (payload: { studentId: string; groupName: string }) =>
      api.post('/teacher/students/assign', payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['teacher-usage-reports'] })
      queryClient.invalidateQueries({ queryKey: ['teacher-available-students'] })
      setAssignSuccess('¡Alumno vinculado exitosamente a tu clase!')
      setTimeout(() => {
        setIsAssignModalOpen(false)
        setAssignSuccess(null)
        setAssignForm({ studentId: '', groupName: 'Grado 1A' })
      }, 1200)
    },
    onError: (err: any) => {
      setAssignError(err.response?.data?.message || 'Error al vincular el alumno')
    },
  })

  // Mutación para desvincular alumno
  const unassignMutation = useMutation({
    mutationFn: (studentId: string) => api.delete(`/teacher/students/${studentId}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['teacher-usage-reports'] })
      queryClient.invalidateQueries({ queryKey: ['teacher-available-students'] })
    },
  })

  // Grupos únicos disponibles
  const groups = Array.from(
    new Set((reportData?.students || []).map((s) => s.groupName).filter(Boolean))
  )

  // Filtrado de alumnos
  const filteredStudents = (reportData?.students || []).filter((s) => {
    const matchesSearch =
      s.fullName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      s.email.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesGroup = selectedGroup === 'all' || s.groupName === selectedGroup
    const matchesStatus = selectedStatus === 'all' || s.status === selectedStatus
    return matchesSearch && matchesGroup && matchesStatus
  })

  const handleAssignSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setAssignError(null)
    if (!assignForm.studentId) {
      setAssignError('Debes seleccionar un alumno')
      return
    }
    assignMutation.mutate(assignForm)
  }

  const getStatusBadge = (status: StudentUsageReport['status']) => {
    switch (status) {
      case 'Excelente':
        return 'bg-green-100 text-green-700 border-green-200'
      case 'Buen Ritmo':
        return 'bg-blue-100 text-blue-700 border-blue-200'
      case 'Requiere Refuerzo':
        return 'bg-amber-100 text-amber-700 border-amber-200'
      default:
        return 'bg-gray-100 text-gray-500 border-gray-200'
    }
  }

  return (
    <div className="py-8 md:py-12 bg-gray-50/50 min-h-screen">
      <div className="container-main space-y-8">
        {/* Encabezado Pedagógico */}
        <div className="bg-gradient-to-br from-primary to-secondary rounded-4xl p-6 md:p-10 text-white relative overflow-hidden shadow-lg">
          <div className="absolute right-0 top-0 bottom-0 opacity-10 flex items-center pr-10 pointer-events-none text-9xl">
            📊
          </div>
          <div className="relative z-10 flex flex-col md:flex-row md:items-center md:justify-between gap-6">
            <div>
              <div className="inline-flex items-center gap-2 bg-white/20 px-3 py-1 rounded-full text-xs font-bold mb-3 backdrop-blur-xs">
                <BookOpen className="w-3.5 h-3.5" />
                <span>Panel del Docente — Monitoreo de Aprendizaje</span>
              </div>
              <h1 className="text-3xl md:text-4xl font-display font-black tracking-tight">
                Reportes de Utilización de Alumnos
              </h1>
              <p className="text-white/80 text-sm mt-1 max-w-2xl">
                Visualiza el progreso individual y grupal, el tiempo de dedicación en juegos educativos y el nivel pedagógico alcanzado por cada estudiante.
              </p>
            </div>

            <div className="flex items-center gap-3 flex-wrap">
              <button
                onClick={() => window.print()}
                className="bg-white/10 hover:bg-white/20 text-white border border-white/20 px-4 py-2.5 rounded-2xl text-xs font-display font-bold flex items-center gap-2 transition-all"
              >
                <Printer className="w-4 h-4" />
                <span>Imprimir Informe</span>
              </button>
              <button
                onClick={() => {
                  setAssignError(null)
                  setAssignSuccess(null)
                  setIsAssignModalOpen(true)
                }}
                className="bg-white text-primary hover:bg-white/95 px-5 py-2.5 rounded-2xl text-xs font-display font-black flex items-center gap-2 shadow-md hover:scale-105 transition-all"
              >
                <UserPlus className="w-4 h-4" />
                <span>+ Vincular Alumno a Clase</span>
              </button>
            </div>
          </div>
        </div>

        {/* Métricas Resumen de la Clase (KPIs) */}
        {isLoading ? (
          <div className="flex justify-center py-20">
            <LoadingSpinner size="lg" />
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {[
                {
                  title: 'Alumnos en Seguimiento',
                  value: reportData?.summary.totalStudents ?? 0,
                  icon: <Users className="w-6 h-6" />,
                  color: 'bg-blue-50 text-blue-600',
                  subtitle: 'Estudiantes asignados',
                },
                {
                  title: 'Horas Totales de Práctica',
                  value: `${reportData?.summary.totalHours ?? 0} hrs`,
                  icon: <Clock className="w-6 h-6" />,
                  color: 'bg-amber-50 text-amber-600',
                  subtitle: 'Tiempo de juego educativo',
                },
                {
                  title: 'Promedio General',
                  value: `${reportData?.summary.averageScore ?? 0} pts`,
                  icon: <Award className="w-6 h-6" />,
                  color: 'bg-green-50 text-green-600',
                  subtitle: 'Calificación promedio en juegos',
                },
                {
                  title: 'Juegos Pedagógicos',
                  value: reportData?.summary.activeGamesCount ?? 0,
                  icon: <Gamepad2 className="w-6 h-6" />,
                  color: 'bg-purple-50 text-purple-600',
                  subtitle: 'Títulos disponibles',
                },
              ].map((card, i) => (
                <motion.div
                  key={card.title}
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.05 }}
                  className="bg-white rounded-3xl shadow-card p-6 border border-gray-50 flex items-center gap-4"
                >
                  <div className={`w-14 h-14 rounded-2xl ${card.color} flex items-center justify-center flex-shrink-0`}>
                    {card.icon}
                  </div>
                  <div>
                    <p className="text-3xl font-display font-black text-dark">{card.value}</p>
                    <p className="text-xs font-bold text-gray-700 mt-0.5">{card.title}</p>
                    <p className="text-[11px] text-gray-400">{card.subtitle}</p>
                  </div>
                </motion.div>
              ))}
            </div>

            {/* Desglose por Asignatura / Categoría */}
            <div className="bg-white rounded-3xl shadow-card p-6 md:p-8 border border-gray-50">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-6">
                <div>
                  <h2 className="text-xl font-display font-black text-dark flex items-center gap-2">
                    <BarChart2 className="w-5 h-5 text-primary" />
                    <span>Rendimiento y Práctica por Asignatura</span>
                  </h2>
                  <p className="text-xs text-gray-500">Distribución del tiempo de tus alumnos por área del conocimiento</p>
                </div>
                {/* Resumen de estados pedagógicos */}
                <div className="flex items-center gap-2 flex-wrap text-xs">
                  <span className="px-2.5 py-1 rounded-lg bg-green-50 text-green-700 font-bold">
                    🌟 {reportData?.summary.statusCounts.excelente || 0} Excelente
                  </span>
                  <span className="px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 font-bold">
                    🟢 {reportData?.summary.statusCounts.buenRitmo || 0} Buen Ritmo
                  </span>
                  <span className="px-2.5 py-1 rounded-lg bg-amber-50 text-amber-700 font-bold">
                    🟡 {reportData?.summary.statusCounts.requiereRefuerzo || 0} Requiere Refuerzo
                  </span>
                </div>
              </div>

              {(!reportData?.categoryBreakdown || reportData.categoryBreakdown.length === 0) ? (
                <p className="text-sm text-gray-400 text-center py-6">
                  Aún no hay actividad registrada por los alumnos en las diferentes asignaturas.
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {reportData.categoryBreakdown.map((cat) => (
                    <div
                      key={cat.category}
                      className="p-4 rounded-2xl bg-gray-50/70 border border-gray-100 flex flex-col justify-between"
                    >
                      <div className="flex justify-between items-start mb-2">
                        <span className="font-display font-bold text-dark text-sm">{cat.category}</span>
                        <span className="text-xs font-black text-primary bg-primary-50 px-2 py-0.5 rounded-full">
                          {cat.averageScore} pts prom.
                        </span>
                      </div>
                      <div className="space-y-1.5 mt-2">
                        <div className="flex justify-between text-[11px] text-gray-500">
                          <span>Tiempo invertido:</span>
                          <span className="font-bold text-dark">{cat.totalPlayMinutes} minutos</span>
                        </div>
                        <div className="h-2 w-full bg-gray-200 rounded-full overflow-hidden">
                          <div
                            style={{ width: `${Math.min(cat.averageScore, 100)}%` }}
                            className="h-full bg-gradient-to-r from-primary to-accent rounded-full"
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Tabla Detallada de Alumnos */}
            <div className="bg-white rounded-3xl shadow-card p-6 md:p-8 border border-gray-50 space-y-6">
              {/* Barra de Búsqueda y Filtros */}
              <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
                <div className="relative w-full md:w-80">
                  <Search className="w-4 h-4 absolute left-3.5 top-3.5 text-gray-400" />
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Buscar alumno por nombre o correo..."
                    className="input-field pl-10 py-2 text-sm w-full"
                  />
                </div>

                <div className="flex items-center gap-3 w-full md:w-auto flex-wrap">
                  {/* Filtro de Grupo */}
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs text-gray-500 font-semibold">Grupo:</span>
                    <select
                      value={selectedGroup}
                      onChange={(e) => setSelectedGroup(e.target.value)}
                      className="input-field py-1.5 px-3 text-xs rounded-xl"
                    >
                      <option value="all">Todos los grupos</option>
                      {groups.map((g) => (
                        <option key={g} value={g}>{g}</option>
                      ))}
                    </select>
                  </div>

                  {/* Filtro de Estado Pedagógico */}
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs text-gray-500 font-semibold">Estado:</span>
                    <select
                      value={selectedStatus}
                      onChange={(e) => setSelectedStatus(e.target.value)}
                      className="input-field py-1.5 px-3 text-xs rounded-xl"
                    >
                      <option value="all">Todos los estados</option>
                      <option value="Excelente">🌟 Excelente</option>
                      <option value="Buen Ritmo">🟢 Buen Ritmo</option>
                      <option value="Requiere Refuerzo">🟡 Requiere Refuerzo</option>
                      <option value="Sin Actividad">⚪ Sin Actividad</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Listado / Tabla */}
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50 border-b border-gray-100">
                    <tr>
                      <th className="text-left p-3.5 font-display font-bold text-dark">Alumno</th>
                      <th className="text-left p-3.5 font-display font-bold text-dark">Grupo / Salón</th>
                      <th className="text-center p-3.5 font-display font-bold text-dark">Juegos Jugados</th>
                      <th className="text-center p-3.5 font-display font-bold text-dark">Tiempo de Práctica</th>
                      <th className="text-center p-3.5 font-display font-bold text-dark">Puntaje Promedio</th>
                      <th className="text-left p-3.5 font-display font-bold text-dark">Última Actividad</th>
                      <th className="text-center p-3.5 font-display font-bold text-dark">Estado Pedagógico</th>
                      <th className="text-right p-3.5 font-display font-bold text-dark">Acciones</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {filteredStudents.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="text-center py-12 text-gray-400">
                          No se encontraron alumnos con los criterios seleccionados.
                        </td>
                      </tr>
                    ) : (
                      filteredStudents.map((student) => (
                        <tr key={student.studentId} className="hover:bg-gray-50 transition-colors">
                          <td className="p-3.5">
                            <div className="flex items-center gap-3">
                              <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-primary to-accent text-white flex items-center justify-center font-bold text-xs flex-shrink-0">
                                {student.fullName.charAt(0).toUpperCase()}
                              </div>
                              <div>
                                <p className="font-display font-bold text-dark text-sm">{student.fullName}</p>
                                <p className="text-gray-400 text-xs">{student.email}</p>
                              </div>
                            </div>
                          </td>
                          <td className="p-3.5 text-gray-600 font-medium text-xs">
                            <span className="px-2.5 py-1 bg-gray-100 rounded-lg text-gray-700">
                              {student.groupName || 'General'}
                            </span>
                          </td>
                          <td className="p-3.5 text-center font-bold text-dark">
                            {student.totalGamesPlayed} juegos
                          </td>
                          <td className="p-3.5 text-center text-xs">
                            <span className="font-bold text-primary">{student.totalPlayTimeMinutes} min</span>
                            {student.totalPlayTimeHours > 0 && (
                              <span className="text-gray-400 text-[10px] block">({student.totalPlayTimeHours} hrs)</span>
                            )}
                          </td>
                          <td className="p-3.5 text-center">
                            <span className="text-sm font-display font-black text-dark">
                              {student.averageScore}
                            </span>
                            <span className="text-gray-400 text-xs">/100</span>
                          </td>
                          <td className="p-3.5 text-xs text-gray-500">
                            {student.lastActive ? (
                              new Date(student.lastActive).toLocaleDateString('es-CO', {
                                month: 'short',
                                day: 'numeric',
                                hour: '2-digit',
                                minute: '2-digit',
                              })
                            ) : (
                              <span className="text-gray-300">Nunca</span>
                            )}
                          </td>
                          <td className="p-3.5 text-center">
                            <span className={`inline-block text-[11px] font-bold px-2.5 py-1 rounded-full border ${getStatusBadge(student.status)}`}>
                              {student.status}
                            </span>
                          </td>
                          <td className="p-3.5 text-right">
                            <div className="flex items-center justify-end gap-1">
                              <button
                                onClick={() => setSelectedStudent(student)}
                                className="btn-primary text-xs py-1.5 px-3 rounded-xl flex items-center gap-1 shadow-xs"
                              >
                                <span>Ver Detalle</span>
                                <ChevronRight className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => {
                                  if (confirm(`¿Desvincular a ${student.fullName} de tu clase?`)) {
                                    unassignMutation.mutate(student.studentId)
                                  }
                                }}
                                className="p-1.5 text-gray-400 hover:text-red-500 rounded-lg hover:bg-red-50 transition-colors"
                                title="Desvincular de la clase"
                              >
                                <X className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}

        {/* MODAL DETALLE DE PROGRESO DEL ALUMNO */}
        <Modal
          isOpen={!!selectedStudent}
          onClose={() => setSelectedStudent(null)}
          title={`Ficha Pedagógica: ${selectedStudent?.fullName || 'Alumno'}`}
          size="lg"
        >
          {selectedStudent && (
            <div className="space-y-6">
              {/* Tarjeta de Resumen del Alumno */}
              <div className="p-4 bg-primary-50/50 rounded-2xl border border-primary-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-full bg-primary text-white flex items-center justify-center font-display font-black text-lg">
                    {selectedStudent.fullName.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <h3 className="font-display font-black text-dark text-base">{selectedStudent.fullName}</h3>
                    <p className="text-xs text-gray-500">{selectedStudent.email} • Grupo: {selectedStudent.groupName}</p>
                  </div>
                </div>
                <div className="text-right">
                  <span className={`inline-block text-xs font-bold px-3 py-1 rounded-full border ${getStatusBadge(selectedStudent.status)}`}>
                    {selectedStudent.status}
                  </span>
                </div>
              </div>

              {/* Estadísticas Clave */}
              <div className="grid grid-cols-3 gap-3 text-center">
                <div className="p-3 bg-gray-50 rounded-xl border border-gray-100">
                  <p className="text-xs text-gray-500">Puntaje Máximo</p>
                  <p className="text-xl font-display font-black text-primary">{selectedStudent.highestScore} pts</p>
                </div>
                <div className="p-3 bg-gray-50 rounded-xl border border-gray-100">
                  <p className="text-xs text-gray-500">Nivel Más Alto</p>
                  <p className="text-xl font-display font-black text-accent">Nivel {selectedStudent.highestLevel}</p>
                </div>
                <div className="p-3 bg-gray-50 rounded-xl border border-gray-100">
                  <p className="text-xs text-gray-500">Tiempo Jugado</p>
                  <p className="text-xl font-display font-black text-dark">{selectedStudent.totalPlayTimeMinutes} min</p>
                </div>
              </div>

              {/* Desglose Juego por Juego */}
              <div>
                <h4 className="text-xs font-display font-bold text-dark uppercase tracking-wider mb-2 flex items-center gap-1.5">
                  <Gamepad2 className="w-4 h-4 text-primary" />
                  <span>Historial de Juegos Completados</span>
                </h4>

                {selectedStudent.games.length === 0 ? (
                  <p className="text-xs text-gray-400 text-center py-6 bg-gray-50 rounded-xl">
                    Este alumno aún no ha jugado ninguna partida.
                  </p>
                ) : (
                  <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                    {selectedStudent.games.map((g) => (
                      <div
                        key={g.gameId}
                        className="p-3 rounded-xl border border-gray-100 bg-white hover:bg-gray-50 flex items-center justify-between text-xs"
                      >
                        <div>
                          <p className="font-display font-bold text-dark">{g.gameTitle}</p>
                          <p className="text-gray-400 text-[11px]">{g.category} • Nivel {g.levelReached}</p>
                        </div>
                        <div className="text-right">
                          <p className="font-bold text-primary">{g.score} pts</p>
                          <p className="text-gray-400 text-[11px]">{g.playTimeMinutes} min dedicados</p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Recomendación Pedagógica personalizada */}
              <div className="p-4 rounded-2xl bg-amber-50/60 border border-amber-200 text-xs text-amber-900 flex items-start gap-3">
                <Sparkles className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold text-dark mb-0.5">Observación Pedagógica del Sistema:</p>
                  <p>
                    {selectedStudent.status === 'Excelente'
                      ? 'El alumno muestra gran dominio de las dinámicas y alta velocidad de resolución. Se sugiere avanzar a juegos de nivel intermedio o primaria avanzada.'
                      : selectedStudent.status === 'Buen Ritmo'
                      ? 'El alumno mantiene una práctica constante y buen entendimiento conceptual. Se recomienda continuar con refuerzos en materias de razonamiento lógico.'
                      : selectedStudent.status === 'Requiere Refuerzo'
                      ? 'Se detectan puntajes bajos en algunas partidas. Se aconseja acompañamiento personalizado o repetición de los niveles introductorios.'
                      : 'El estudiante no ha iniciado sus actividades en la plataforma. Se sugiere motivar la participación con un juego introductorio.'}
                  </p>
                </div>
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="button"
                  onClick={() => setSelectedStudent(null)}
                  className="btn-primary text-xs py-2 px-5"
                >
                  Cerrar Ficha
                </button>
              </div>
            </div>
          )}
        </Modal>

        {/* MODAL VINCULAR ALUMNO A LA CLASE */}
        <Modal
          isOpen={isAssignModalOpen}
          onClose={() => setIsAssignModalOpen(false)}
          title="Vincular Alumno a tu Clase"
          size="md"
        >
          <form onSubmit={handleAssignSubmit} className="space-y-4">
            <p className="text-xs text-gray-500">
              Selecciona uno de los estudiantes registrados en la plataforma y asígnalo a tu grupo o grado para hacer seguimiento de sus estadísticas.
            </p>

            <AnimatePresence>
              {assignError && (
                <div className="p-3 bg-red-50 text-red-600 rounded-xl text-xs flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                  <span>{assignError}</span>
                </div>
              )}
              {assignSuccess && (
                <div className="p-3 bg-green-50 text-green-700 rounded-xl text-xs flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
                  <span>{assignSuccess}</span>
                </div>
              )}
            </AnimatePresence>

            <div>
              <label className="block text-xs font-display font-bold text-dark mb-1">
                Selecciona el Estudiante *
              </label>
              <select
                required
                value={assignForm.studentId}
                onChange={(e) => setAssignForm({ ...assignForm, studentId: e.target.value })}
                className="input-field text-sm w-full py-2"
              >
                <option value="">-- Elige un estudiante --</option>
                {(availableStudents || []).map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.fullName} ({s.email}) {s.isAssigned ? `[Ya en: ${s.groupName || 'tu clase'}]` : ''}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-display font-bold text-dark mb-1">
                Grupo / Salón / Grado *
              </label>
              <input
                type="text"
                required
                value={assignForm.groupName}
                onChange={(e) => setAssignForm({ ...assignForm, groupName: e.target.value })}
                placeholder="Ej: Grado 2A - Mañana"
                className="input-field text-sm w-full py-2"
              />
            </div>

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-gray-100">
              <button
                type="button"
                onClick={() => setIsAssignModalOpen(false)}
                className="btn-ghost text-xs py-2 px-4"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={assignMutation.isPending}
                className="btn-primary text-xs py-2 px-6 flex items-center gap-2"
              >
                {assignMutation.isPending ? (
                  <>
                    <LoadingSpinner size="sm" />
                    <span>Vinculando...</span>
                  </>
                ) : (
                  <>
                    <UserPlus className="w-4 h-4" />
                    <span>Vincular Alumno</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </Modal>
      </div>
    </div>
  )
}
