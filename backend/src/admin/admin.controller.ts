import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Param,
  Body,
  Query,
  UseGuards,
  ConflictException,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common'
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger'
import { InjectRepository } from '@nestjs/typeorm'
import { Repository, Like, In } from 'typeorm'
import * as argon2 from 'argon2'
import { User, UserRole } from '../users/entities/user.entity'
import { Game } from '../games/entities/game.entity'
import { CustomDashboard, DashboardWidget } from './entities/custom-dashboard.entity'
import { TeacherStudent } from '../users/entities/teacher-student.entity'
import { GameProgress } from '../games/entities/game-progress.entity'
import { Subscription } from '../subscriptions/entities/subscription.entity'
import { SubscriptionsService } from '../subscriptions/subscriptions.service'
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard'
import { RolesGuard } from '../auth/guards/roles.guard'
import { Roles } from '../auth/decorators/roles.decorator'
import { CreateUserDto } from './dto/create-user.dto'
import { CreateDashboardDto } from './dto/create-dashboard.dto'

@ApiTags('Admin')
@Controller('admin')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('admin')
@ApiBearerAuth()
export class AdminController {
  constructor(
    @InjectRepository(User) private usersRepo: Repository<User>,
    @InjectRepository(Game) private gamesRepo: Repository<Game>,
    @InjectRepository(CustomDashboard) private dashboardsRepo: Repository<CustomDashboard>,
    @InjectRepository(TeacherStudent) private teacherStudentsRepo: Repository<TeacherStudent>,
    @InjectRepository(GameProgress) private progressRepo: Repository<GameProgress>,
    @InjectRepository(Subscription) private subsRepo: Repository<Subscription>,
    private subscriptionsService: SubscriptionsService,
  ) {}

  // ── ESTADÍSTICAS BÁSICAS ──────────────────────────────────────
  @Get('stats')
  @ApiOperation({ summary: 'Métricas generales del sistema' })
  async getStats() {
    const [totalUsers, totalGames, activeSubscriptions, pendingRequests] = await Promise.all([
      this.usersRepo.count(),
      this.gamesRepo.count({ where: { isActive: true } }),
      this.usersRepo.count({ where: { role: 'premium' } }),
      this.subscriptionsService.getPending().then((r) => r.length),
    ])
    return { totalUsers, totalGames, activeSubscriptions, pendingRequests }
  }

  // ── GESTIÓN DE USUARIOS ───────────────────────────────────────
  @Get('users')
  @ApiOperation({ summary: 'Listar usuarios registrados' })
  async getUsers(
    @Query('search') search?: string,
    @Query('role') role?: UserRole,
    @Query('profileType') profileType?: string,
  ) {
    const query = this.usersRepo.createQueryBuilder('user')

    if (search && search.trim()) {
      const term = `%${search.trim().toLowerCase()}%`
      query.andWhere('(LOWER(user.full_name) LIKE :term OR LOWER(user.email) LIKE :term)', { term })
    }

    if (role) {
      query.andWhere('user.role = :role', { role })
    }

    if (profileType) {
      query.andWhere('user.profile_type = :profileType', { profileType })
    }

    query.orderBy('user.created_at', 'DESC').take(100)

    const [users, total] = await query.getManyAndCount()

    return {
      data: users.map((u) => {
        const { passwordHash, resetPasswordToken, resetPasswordExpiry, ...safe } = u
        void passwordHash
        void resetPasswordToken
        void resetPasswordExpiry
        return safe
      }),
      total,
    }
  }

  @Post('users')
  @ApiOperation({ summary: 'Crear usuario manualmente en la base de datos' })
  async createUser(@Body() dto: CreateUserDto) {
    const cleanEmail = dto.email.toLowerCase().trim()

    // 1. Verificar duplicados
    const existing = await this.usersRepo.findOne({ where: { email: cleanEmail } })
    if (existing) {
      throw new ConflictException('Ya existe un usuario registrado con este correo electrónico')
    }

    // 2. Hash con Argon2id
    const passwordHash = await argon2.hash(dto.password, {
      type: argon2.argon2id,
      memoryCost: 65536,
      timeCost: 3,
      parallelism: 1,
    })

    // 3. Crear usuario
    const newUser = this.usersRepo.create({
      fullName: dto.fullName.trim(),
      email: cleanEmail,
      passwordHash,
      role: dto.role || 'free',
      profileType: dto.profileType,
    })

    const savedUser = await this.usersRepo.save(newUser)

    // 4. Si se especificó un docente y es estudiante, vincularlo
    if (dto.teacherId && dto.profileType === 'student') {
      try {
        const ts = this.teacherStudentsRepo.create({
          teacherId: dto.teacherId,
          studentId: savedUser.id,
          groupName: dto.groupName?.trim() || 'General',
        })
        await this.teacherStudentsRepo.save(ts)
      } catch (err) {
        // Log silently
      }
    }

    const { passwordHash: _, resetPasswordToken: __, resetPasswordExpiry: ___, ...safeUser } = savedUser
    return {
      message: 'Usuario creado exitosamente en la base de datos',
      data: safeUser,
    }
  }

  @Put('users/:id/role')
  @ApiOperation({ summary: 'Actualizar rol de un usuario' })
  async updateRole(@Param('id') id: string, @Body() body: { role: UserRole }) {
    await this.usersRepo.update(id, { role: body.role })
    return { message: 'Rol actualizado exitosamente' }
  }

  @Delete('users/:id')
  @ApiOperation({ summary: 'Eliminar un usuario de la base de datos' })
  async deleteUser(@Param('id') id: string) {
    const user = await this.usersRepo.findOne({ where: { id } })
    if (!user) {
      throw new NotFoundException('Usuario no encontrado')
    }
    await this.usersRepo.delete(id)
    return { message: 'Usuario eliminado correctamente' }
  }

  @Get('teachers')
  @ApiOperation({ summary: 'Listar usuarios docentes disponibles' })
  async getTeachers() {
    const teachers = await this.usersRepo.find({
      where: [{ profileType: 'teacher' }, { role: 'admin' }],
      order: { fullName: 'ASC' },
    })
    return teachers.map((t) => ({
      id: t.id,
      fullName: t.fullName,
      email: t.email,
      role: t.role,
      profileType: t.profileType,
    }))
  }

  // ── SUSCRIPCIONES PENDIENTES ──────────────────────────────────
  @Get('subscriptions/pending')
  getPending() {
    return this.subscriptionsService.getPending()
  }

  @Put('subscriptions/:id/activate')
  activate(@Param('id') id: string) {
    return this.subscriptionsService.activate(id)
  }

  // ── DASHBOARDS PERSONALIZADOS DE NEGOCIO ───────────────────────
  @Get('dashboards')
  @ApiOperation({ summary: 'Obtener todos los dashboards de negocio generados' })
  async getDashboards() {
    let dashboards = await this.dashboardsRepo.find({
      order: { isDefault: 'DESC', createdAt: 'ASC' },
    })

    // Si aún no existen dashboards creados, inicializar 3 plantillas clave del negocio
    if (dashboards.length === 0) {
      dashboards = await this.initializeDefaultDashboards()
    }

    return dashboards
  }

  @Post('dashboards')
  @ApiOperation({ summary: 'Generar un nuevo dashboard según necesidad del negocio' })
  async createDashboard(@Body() dto: CreateDashboardDto) {
    if (!dto.title || dto.title.trim().length === 0) {
      throw new BadRequestException('El título del dashboard es obligatorio')
    }

    const dashboard = this.dashboardsRepo.create({
      title: dto.title.trim(),
      description: dto.description?.trim() || '',
      category: dto.category || 'general',
      widgets: dto.widgets || [],
      filters: dto.filters || { period: '30d' },
      isDefault: dto.isDefault ?? false,
    })

    const saved = await this.dashboardsRepo.save(dashboard)
    return {
      message: 'Nuevo dashboard de negocio generado exitosamente',
      data: saved,
    }
  }

  @Get('dashboards/:id')
  @ApiOperation({ summary: 'Obtener un dashboard por ID' })
  async getDashboardById(@Param('id') id: string) {
    const dashboard = await this.dashboardsRepo.findOne({ where: { id } })
    if (!dashboard) {
      throw new NotFoundException('Dashboard no encontrado')
    }
    return dashboard
  }

  @Put('dashboards/:id')
  @ApiOperation({ summary: 'Actualizar configuración de un dashboard' })
  async updateDashboard(@Param('id') id: string, @Body() dto: Partial<CreateDashboardDto>) {
    const dashboard = await this.dashboardsRepo.findOne({ where: { id } })
    if (!dashboard) {
      throw new NotFoundException('Dashboard no encontrado')
    }

    if (dto.title !== undefined) dashboard.title = dto.title.trim()
    if (dto.description !== undefined) dashboard.description = dto.description.trim()
    if (dto.category !== undefined) dashboard.category = dto.category
    if (dto.widgets !== undefined) dashboard.widgets = dto.widgets
    if (dto.filters !== undefined) dashboard.filters = dto.filters
    if (dto.isDefault !== undefined) dashboard.isDefault = dto.isDefault

    const updated = await this.dashboardsRepo.save(dashboard)
    return { message: 'Dashboard actualizado exitosamente', data: updated }
  }

  @Delete('dashboards/:id')
  @ApiOperation({ summary: 'Eliminar un dashboard de negocio' })
  async deleteDashboard(@Param('id') id: string) {
    const count = await this.dashboardsRepo.count()
    if (count <= 1) {
      throw new BadRequestException('No se puede eliminar el único dashboard disponible en el sistema')
    }
    await this.dashboardsRepo.delete(id)
    return { message: 'Dashboard eliminado exitosamente' }
  }

  // ── ANALYTICS / DATOS DINÁMICOS DEL NEGOCIO ───────────────────
  @Get('analytics/business-metrics')
  @ApiOperation({ summary: 'Métricas de negocio agregadas en tiempo real para dashboards' })
  async getBusinessMetrics() {
    // 1. Usuarios por rol
    const [totalUsers, freeUsers, premiumUsers, adminUsers] = await Promise.all([
      this.usersRepo.count(),
      this.usersRepo.count({ where: { role: 'free' } }),
      this.usersRepo.count({ where: { role: 'premium' } }),
      this.usersRepo.count({ where: { role: 'admin' } }),
    ])

    // 2. Usuarios por perfil pedagógico
    const [studentsCount, teachersCount, parentsCount] = await Promise.all([
      this.usersRepo.count({ where: { profileType: 'student' } }),
      this.usersRepo.count({ where: { profileType: 'teacher' } }),
      this.usersRepo.count({ where: { profileType: 'parent' } }),
    ])

    // 3. Suscripciones
    const [activeMonthly, activeAnnual, pendingSubs] = await Promise.all([
      this.subsRepo.count({ where: { status: 'active', plan: 'monthly' } }),
      this.subsRepo.count({ where: { status: 'active', plan: 'annual' } }),
      this.subsRepo.count({ where: { status: 'pending' } }),
    ])

    const totalActiveSubs = activeMonthly + activeAnnual
    const estimatedMRR = activeMonthly * 15000 + (activeAnnual * 120000) / 12 // Precios COP aprox
    const conversionRate = totalUsers > 0 ? Number(((premiumUsers / totalUsers) * 100).toFixed(1)) : 0

    // 4. Juegos y progreso
    const [totalGames, activeGames, allProgress] = await Promise.all([
      this.gamesRepo.count(),
      this.gamesRepo.count({ where: { isActive: true } }),
      this.progressRepo.find(),
    ])

    const totalPlays = allProgress.length
    const totalPlayTimeSec = allProgress.reduce((sum, p) => sum + (p.playTimeSeconds || 0), 0)
    const totalPlayHours = Number((totalPlayTimeSec / 3600).toFixed(1))
    const averageScore = totalPlays > 0 ? Math.round(allProgress.reduce((s, p) => s + (p.score || 0), 0) / totalPlays) : 0

    // Top juegos
    const gamesList = await this.gamesRepo.find()
    const gameMap = new Map(gamesList.map((g) => [g.id, g]))
    const playsByGame: Record<string, { title: string; category: string; plays: number; totalScore: number; playTime: number }> = {}

    allProgress.forEach((p) => {
      const g = gameMap.get(p.gameId)
      const title = g?.title || 'Juego Educativo'
      const category = g?.category || 'General'
      if (!playsByGame[p.gameId]) {
        playsByGame[p.gameId] = { title, category, plays: 0, totalScore: 0, playTime: 0 }
      }
      playsByGame[p.gameId].plays += 1
      playsByGame[p.gameId].totalScore += p.score || 0
      playsByGame[p.gameId].playTime += p.playTimeSeconds || 0
    })

    const topGames = Object.values(playsByGame)
      .sort((a, b) => b.plays - a.plays)
      .slice(0, 5)

    // Agrupación por categoría temática
    const categoryStats: Record<string, { plays: number; hours: number; gamesCount: number }> = {}
    gamesList.forEach((g) => {
      const cat = g.category || 'Otros'
      if (!categoryStats[cat]) {
        categoryStats[cat] = { plays: 0, hours: 0, gamesCount: 0 }
      }
      categoryStats[cat].gamesCount += 1
    })

    allProgress.forEach((p) => {
      const g = gameMap.get(p.gameId)
      const cat = g?.category || 'Otros'
      if (!categoryStats[cat]) {
        categoryStats[cat] = { plays: 0, hours: 0, gamesCount: 0 }
      }
      categoryStats[cat].plays += 1
      categoryStats[cat].hours += Number(((p.playTimeSeconds || 0) / 3600).toFixed(2))
    })

    const categoriesArray = Object.entries(categoryStats).map(([name, data]) => ({
      category: name,
      plays: data.plays,
      hours: Number(data.hours.toFixed(1)),
      gamesCount: data.gamesCount,
    }))

    return {
      users: {
        total: totalUsers,
        free: freeUsers,
        premium: premiumUsers,
        admin: adminUsers,
        students: studentsCount,
        teachers: teachersCount,
        parents: parentsCount,
        conversionRate,
      },
      finance: {
        activeSubscriptions: totalActiveSubs,
        activeMonthly,
        activeAnnual,
        pendingSubscriptions: pendingSubs,
        estimatedMRR,
      },
      games: {
        total: totalGames,
        active: activeGames,
        totalPlays,
        totalPlayHours,
        averageScore,
        topGames,
        categories: categoriesArray,
      },
    }
  }

  // ── INICIALIZADOR DE DASHBOARDS PREDETERMINADOS ────────────────
  private async initializeDefaultDashboards(): Promise<CustomDashboard[]> {
    const defaults: Partial<CustomDashboard>[] = [
      {
        title: 'Visión General del Negocio & Finanzas',
        description: 'Monitoreo de ingresos, suscripciones premium y crecimiento de usuarios',
        category: 'ventas',
        isDefault: true,
        filters: { period: '30d' },
        widgets: [
          { id: 'w1', title: 'Total Usuarios', type: 'stat', width: '1/4', metricKey: 'users.total' },
          { id: 'w2', title: 'Suscripciones Premium', type: 'stat', width: '1/4', metricKey: 'users.premium' },
          { id: 'w3', title: 'Tasa de Conversión', type: 'stat', width: '1/4', metricKey: 'users.conversionRate' },
          { id: 'w4', title: 'MRR Estimado (COP)', type: 'stat', width: '1/4', metricKey: 'finance.estimatedMRR' },
          { id: 'w5', title: 'Distribución por Rol', type: 'pie', width: '1/2', metricKey: 'users.rolesDistribution' },
          { id: 'w6', title: 'Planes de Suscripción', type: 'bar', width: '1/2', metricKey: 'finance.plansBreakdown' },
        ],
      },
      {
        title: 'Engagement & Rendimiento de Juegos',
        description: 'Métricas de horas jugadas, títulos más populares y niveles alcanzados',
        category: 'producto',
        isDefault: false,
        filters: { period: '30d' },
        widgets: [
          { id: 'w7', title: 'Juegos Activos', type: 'stat', width: '1/4', metricKey: 'games.active' },
          { id: 'w8', title: 'Partidas Jugadas', type: 'stat', width: '1/4', metricKey: 'games.totalPlays' },
          { id: 'w9', title: 'Horas Totales de Práctica', type: 'stat', width: '1/4', metricKey: 'games.totalPlayHours' },
          { id: 'w10', title: 'Puntaje Promedio', type: 'stat', width: '1/4', metricKey: 'games.averageScore' },
          { id: 'w11', title: 'Top 5 Juegos Más Jugados', type: 'table', width: '1/2', metricKey: 'games.topGames' },
          { id: 'w12', title: 'Uso por Asignatura / Categoría', type: 'bar', width: '1/2', metricKey: 'games.categories' },
        ],
      },
      {
        title: 'Métricas Pedagógicas y Comunidad Escolar',
        description: 'Seguimiento de estudiantes, docentes y padres de familia registrados',
        category: 'pedagogico',
        isDefault: false,
        filters: { period: '30d' },
        widgets: [
          { id: 'w13', title: 'Estudiantes Registrados', type: 'stat', width: '1/3', metricKey: 'users.students' },
          { id: 'w14', title: 'Docentes en Plataforma', type: 'stat', width: '1/3', metricKey: 'users.teachers' },
          { id: 'w15', title: 'Padres de Familia', type: 'stat', width: '1/3', metricKey: 'users.parents' },
          { id: 'w16', title: 'Composición de la Comunidad', type: 'pie', width: '1/2', metricKey: 'users.profilesDistribution' },
          { id: 'w17', title: 'Horas de Práctica por Asignatura', type: 'bar', width: '1/2', metricKey: 'games.categoriesHours' },
        ],
      },
    ]

    const created = this.dashboardsRepo.create(defaults)
    return this.dashboardsRepo.save(created)
  }
}
