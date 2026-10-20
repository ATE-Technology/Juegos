import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Star,
  Shield,
  UserX,
  UserPlus,
  Search,
  KeyRound,
  Eye,
  EyeOff,
  Trash2,
  CheckCircle,
  AlertCircle,
  UserCheck,
} from 'lucide-react'
import api from '../../services/api'
import LoadingSpinner from '../../components/common/LoadingSpinner'
import Modal from '../../components/common/Modal'
import type { User, UserRole, ProfileType, CreateUserData, PaginatedResponse } from '../../types'

interface TeacherOption {
  id: string
  fullName: string
  email: string
}

export default function ManageUsers() {
  const queryClient = useQueryClient()
  const [searchTerm, setSearchTerm] = useState('')
  const [roleFilter, setRoleFilter] = useState<string>('all')
  const [profileFilter, setProfileFilter] = useState<string>('all')

  // Modal de creación de usuario
  const [isCreateOpen, setIsCreateOpen] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [formData, setFormData] = useState<CreateUserData>({
    fullName: '',
    email: '',
    password: '',
    role: 'free',
    profileType: 'student',
    teacherId: '',
    groupName: 'General',
  })
  const [formError, setFormError] = useState<string | null>(null)
  const [formSuccess, setFormSuccess] = useState<string | null>(null)

  // Consulta de usuarios
  const { data, isLoading } = useQuery({
    queryKey: ['admin-users', searchTerm, roleFilter, profileFilter],
    queryFn: async () => {
      const params = new URLSearchParams()
      if (searchTerm) params.append('search', searchTerm)
      if (roleFilter !== 'all') params.append('role', roleFilter)
      if (profileFilter !== 'all') params.append('profileType', profileFilter)
      const { data } = await api.get<PaginatedResponse<User>>(`/admin/users?${params.toString()}`)
      return data
    },
  })

  // Consulta de docentes disponibles para asignación
  const { data: teachers } = useQuery<TeacherOption[]>({
    queryKey: ['admin-teachers'],
    queryFn: async () => {
      const { data } = await api.get<TeacherOption[]>('/admin/teachers')
      return data
    },
    enabled: isCreateOpen,
  })

  // Mutación para cambiar rol
  const roleMutation = useMutation({
    mutationFn: ({ id, role }: { id: string; role: UserRole }) => api.put(`/admin/users/${id}/role`, { role }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-users'] })
      queryClient.invalidateQueries({ queryKey: ['admin-stats'] })
    },
  })

  // Mutación para eliminar usuario
  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/admin/users/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-users'] })
      queryClient.invalidateQueries({ queryKey: ['admin-stats'] })
    },
  })

  // Mutación para crear usuario manual
  const createUserMutation = useMutation({
    mutationFn: (payload: CreateUserData) => api.post('/admin/users', payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-users'] })
      queryClient.invalidateQueries({ queryKey: ['admin-stats'] })
      setFormSuccess('¡Usuario agregado exitosamente a la base de datos!')
      setTimeout(() => {
        setIsCreateOpen(false)
        setFormSuccess(null)
        setFormData({
          fullName: '',
          email: '',
          password: '',
          role: 'free',
          profileType: 'student',
          teacherId: '',
          groupName: 'General',
        })
      }, 1500)
    },
    onError: (err: any) => {
      const msg = err.response?.data?.message || 'Error al crear el usuario. Verifica los datos.'
      setFormError(Array.isArray(msg) ? msg.join(', ') : msg)
    },
  })

  const generateSecurePassword = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#$%&*'
    let pwd = ''
    for (let i = 0; i < 10; i++) {
      pwd += chars.charAt(Math.floor(Math.random() * chars.length))
    }
    setFormData((prev) => ({ ...prev, password: pwd }))
    setShowPassword(true)
  }

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setFormError(null)

    if (!formData.fullName.trim()) {
      setFormError('El nombre completo es obligatorio')
      return
    }
    if (!formData.email.trim() || !formData.email.includes('@')) {
      setFormError('Ingresa un correo electrónico válido')
      return
    }
    if (!formData.password || formData.password.length < 6) {
      setFormError('La contraseña debe tener al menos 6 caracteres')
      return
    }

    createUserMutation.mutate(formData)
  }

  const roleLabels: Record<UserRole, string> = { free: '🆓 Free', premium: '⭐ Premium', admin: '🛡️ Admin' }
  const roleColors: Record<UserRole, string> = { free: 'text-gray-500', premium: 'text-accent', admin: 'text-primary' }

  return (
    <div className="p-6 md:p-8 space-y-6">
      {/* Encabezado con acción principal */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-display font-black text-dark">Gestión de Usuarios</h1>
          <p className="text-gray-500">{data?.total ?? 0} usuarios registrados en la base de datos</p>
        </div>
        <button
          onClick={() => {
            setFormError(null)
            setFormSuccess(null)
            setIsCreateOpen(true)
          }}
          className="btn-primary inline-flex items-center gap-2 self-start sm:self-auto shadow-md hover:shadow-lg transition-shadow"
        >
          <UserPlus className="w-5 h-5" />
          <span>+ Agregar Usuario Manualmente</span>
        </button>
      </div>

      {/* Barra de filtros y búsqueda */}
      <div className="bg-white rounded-2xl shadow-card p-4 flex flex-col md:flex-row gap-4 items-center justify-between">
        <div className="relative w-full md:w-96">
          <Search className="w-4 h-4 absolute left-3.5 top-3.5 text-gray-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Buscar por nombre o correo..."
            className="input-field pl-10 py-2 text-sm w-full"
          />
        </div>

        <div className="flex items-center gap-3 w-full md:w-auto">
          <div className="flex items-center gap-2">
            <span className="text-xs text-gray-500 font-semibold">Rol:</span>
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="input-field py-1.5 px-3 text-xs rounded-xl"
            >
              <option value="all">Todos los roles</option>
              <option value="free">Free</option>
              <option value="premium">Premium</option>
              <option value="admin">Admin</option>
            </select>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs text-gray-500 font-semibold">Perfil:</span>
            <select
              value={profileFilter}
              onChange={(e) => setProfileFilter(e.target.value)}
              className="input-field py-1.5 px-3 text-xs rounded-xl"
            >
              <option value="all">Todos los perfiles</option>
              <option value="student">🎒 Estudiante</option>
              <option value="teacher">👩‍🏫 Docente</option>
              <option value="parent">👨‍👩‍👧 Padre</option>
            </select>
          </div>
        </div>
      </div>

      {/* Tabla de usuarios */}
      {isLoading ? (
        <div className="flex justify-center py-20">
          <LoadingSpinner size="lg" />
        </div>
      ) : (
        <div className="bg-white rounded-3xl shadow-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-100">
                <tr>
                  <th className="text-left p-4 font-display font-bold text-dark">Usuario</th>
                  <th className="text-left p-4 font-display font-bold text-dark">Perfil</th>
                  <th className="text-left p-4 font-display font-bold text-dark">Rol actual</th>
                  <th className="text-left p-4 font-display font-bold text-dark">Fecha Registro</th>
                  <th className="text-left p-4 font-display font-bold text-dark">Cambiar rol</th>
                  <th className="text-right p-4 font-display font-bold text-dark">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {(!data?.data || data.data.length === 0) ? (
                  <tr>
                    <td colSpan={6} className="text-center py-12 text-gray-400">
                      No se encontraron usuarios registrados con los filtros aplicados.
                    </td>
                  </tr>
                ) : (
                  data.data.map((user) => (
                    <motion.tr
                      key={user.id}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="hover:bg-gray-50 transition-colors"
                    >
                      <td className="p-4">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-full bg-gradient-card flex items-center justify-center text-white text-sm font-black flex-shrink-0">
                            {user.fullName ? user.fullName.charAt(0).toUpperCase() : 'U'}
                          </div>
                          <div>
                            <p className="font-display font-semibold text-dark">{user.fullName}</p>
                            <p className="text-gray-400 text-xs">{user.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="p-4 text-gray-600">
                        {user.profileType === 'parent' ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-amber-50 text-amber-700 rounded-lg text-xs font-semibold">
                            👨‍👩‍👧 Padre
                          </span>
                        ) : user.profileType === 'student' ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-blue-50 text-blue-700 rounded-lg text-xs font-semibold">
                            🎒 Estudiante
                          </span>
                        ) : user.profileType === 'teacher' ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-purple-50 text-purple-700 rounded-lg text-xs font-semibold">
                            👩‍🏫 Docente
                          </span>
                        ) : (
                          <span className="text-gray-400 text-xs">Sin asignar</span>
                        )}
                      </td>
                      <td className="p-4">
                        <span className={`font-display font-bold text-xs uppercase px-2.5 py-1 rounded-full ${
                          user.role === 'premium' ? 'bg-accent/10 text-accent' :
                          user.role === 'admin' ? 'bg-primary-50 text-primary' :
                          'bg-gray-100 text-gray-600'
                        }`}>
                          {roleLabels[user.role]}
                        </span>
                      </td>
                      <td className="p-4 text-gray-500 text-xs">
                        {new Date(user.createdAt).toLocaleDateString('es-CO', {
                          year: 'numeric',
                          month: 'short',
                          day: 'numeric',
                        })}
                      </td>
                      <td className="p-4">
                        <div className="flex items-center gap-1">
                          {(['free', 'premium', 'admin'] as UserRole[])
                            .filter((r) => r !== user.role)
                            .map((role) => (
                              <button
                                key={role}
                                onClick={() => {
                                  if (confirm(`¿Cambiar el rol de ${user.fullName} a ${role}?`)) {
                                    roleMutation.mutate({ id: user.id, role })
                                  }
                                }}
                                className={`p-1.5 rounded-lg hover:scale-110 transition-transform ${
                                  role === 'premium'
                                    ? 'text-accent hover:bg-accent/10'
                                    : role === 'admin'
                                    ? 'text-primary hover:bg-primary-50'
                                    : 'text-gray-400 hover:bg-gray-100'
                                }`}
                                aria-label={`Cambiar rol a ${role}`}
                                title={`Cambiar a ${role}`}
                              >
                                {role === 'premium' ? (
                                  <Star className="w-4 h-4" />
                                ) : role === 'admin' ? (
                                  <Shield className="w-4 h-4" />
                                ) : (
                                  <UserX className="w-4 h-4" />
                                )}
                              </button>
                            ))}
                        </div>
                      </td>
                      <td className="p-4 text-right">
                        <button
                          onClick={() => {
                            if (confirm(`¿Estás seguro de eliminar al usuario ${user.fullName} (${user.email})? Esta acción no se puede deshacer.`)) {
                              deleteMutation.mutate(user.id)
                            }
                          }}
                          className="p-1.5 text-red-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                          title="Eliminar usuario"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </motion.tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal para Crear Nuevo Usuario Manualmente */}
      <Modal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        title="Crear Nuevo Usuario en Base de Datos"
        size="lg"
      >
        <form onSubmit={handleCreateSubmit} className="space-y-4">
          <p className="text-gray-500 text-xs">
            Registra manualmente un nuevo usuario en la base de datos asignando su rol, contraseña y perfil pedagógico.
          </p>

          <AnimatePresence>
            {formError && (
              <motion.div
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="p-3 bg-red-50 border border-red-200 text-red-600 rounded-xl text-xs flex items-center gap-2"
              >
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{formError}</span>
              </motion.div>
            )}

            {formSuccess && (
              <motion.div
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="p-3 bg-green-50 border border-green-200 text-green-700 rounded-xl text-xs flex items-center gap-2"
              >
                <CheckCircle className="w-4 h-4 flex-shrink-0" />
                <span>{formSuccess}</span>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Nombre y Correo */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-display font-bold text-dark mb-1">
                Nombre Completo *
              </label>
              <input
                type="text"
                required
                value={formData.fullName}
                onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                placeholder="Ej: Daniel Rodríguez"
                className="input-field text-sm w-full py-2"
              />
            </div>
            <div>
              <label className="block text-xs font-display font-bold text-dark mb-1">
                Correo Electrónico *
              </label>
              <input
                type="email"
                required
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                placeholder="usuario@ejemplo.com"
                className="input-field text-sm w-full py-2"
              />
            </div>
          </div>

          {/* Contraseña con generador seguro */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-xs font-display font-bold text-dark">
                Contraseña de Acceso *
              </label>
              <button
                type="button"
                onClick={generateSecurePassword}
                className="text-xs text-primary hover:underline font-semibold flex items-center gap-1"
              >
                <KeyRound className="w-3.5 h-3.5" />
                Generar clave segura
              </button>
            </div>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                required
                minLength={6}
                value={formData.password}
                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                placeholder="Mínimo 6 caracteres"
                className="input-field text-sm w-full py-2 pr-10"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-2.5 text-gray-400 hover:text-gray-600"
                tabIndex={-1}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Rol y Perfil */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-display font-bold text-dark mb-1">
                Rol en la Plataforma
              </label>
              <select
                value={formData.role}
                onChange={(e) => setFormData({ ...formData, role: e.target.value as UserRole })}
                className="input-field text-sm w-full py-2"
              >
                <option value="free">🆓 Free (Básico)</option>
                <option value="premium">⭐ Premium (Acceso Total)</option>
                <option value="admin">🛡️ Administrador</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-display font-bold text-dark mb-1">
                Tipo de Perfil Pedagógico
              </label>
              <select
                value={formData.profileType}
                onChange={(e) => setFormData({ ...formData, profileType: e.target.value as ProfileType })}
                className="input-field text-sm w-full py-2"
              >
                <option value="student">🎒 Estudiante</option>
                <option value="teacher">👩‍🏫 Docente</option>
                <option value="parent">👨‍👩‍👧 Padre de Familia</option>
              </select>
            </div>
          </div>

          {/* Asignación a Docente si es estudiante */}
          {formData.profileType === 'student' && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="p-4 bg-primary-50/50 rounded-2xl border border-primary-100 space-y-3"
            >
              <div className="flex items-center gap-2 text-primary font-display font-bold text-xs">
                <UserCheck className="w-4 h-4" />
                <span>Asignación a Docente & Salón (Opcional)</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-gray-600 mb-1">
                    Docente Encargado:
                  </label>
                  <select
                    value={formData.teacherId || ''}
                    onChange={(e) => setFormData({ ...formData, teacherId: e.target.value })}
                    className="input-field text-xs w-full py-1.5 bg-white"
                  >
                    <option value="">-- Sin docente asignado --</option>
                    {(teachers || []).map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.fullName} ({t.email})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-gray-600 mb-1">
                    Grupo / Salón:
                  </label>
                  <input
                    type="text"
                    value={formData.groupName || ''}
                    onChange={(e) => setFormData({ ...formData, groupName: e.target.value })}
                    placeholder="Ej: Grado 2A - Mañana"
                    className="input-field text-xs w-full py-1.5 bg-white"
                  />
                </div>
              </div>
            </motion.div>
          )}

          {/* Botones de acción */}
          <div className="flex items-center justify-end gap-3 pt-3 border-t border-gray-100">
            <button
              type="button"
              onClick={() => setIsCreateOpen(false)}
              className="btn-ghost text-sm py-2 px-4"
              disabled={createUserMutation.isPending}
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={createUserMutation.isPending}
              className="btn-primary text-sm py-2 px-6 flex items-center gap-2"
            >
              {createUserMutation.isPending ? (
                <>
                  <LoadingSpinner size="sm" />
                  <span>Guardando...</span>
                </>
              ) : (
                <>
                  <UserPlus className="w-4 h-4" />
                  <span>Crear Usuario</span>
                </>
              )}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
