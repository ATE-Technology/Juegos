import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common'
import { InjectRepository } from '@nestjs/typeorm'
import { Repository, In } from 'typeorm'
import { User } from '../users/entities/user.entity'
import { TeacherStudent } from '../users/entities/teacher-student.entity'
import { GameProgress } from '../games/entities/game-progress.entity'
import { Game } from '../games/entities/game.entity'

export interface StudentGameDetail {
  gameId: string
  gameTitle: string
  category: string
  score: number
  levelReached: number
  playTimeMinutes: number
  lastPlayedAt: Date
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
  lastActive: Date | null
  status: 'Excelente' | 'Buen Ritmo' | 'Requiere Refuerzo' | 'Sin Actividad'
  games: StudentGameDetail[]
}

export interface CategorySummary {
  category: string
  totalPlayMinutes: number
  averageScore: number
  gamesCount: number
}

@Injectable()
export class TeacherService {
  constructor(
    @InjectRepository(User) private usersRepo: Repository<User>,
    @InjectRepository(TeacherStudent) private teacherStudentsRepo: Repository<TeacherStudent>,
    @InjectRepository(GameProgress) private progressRepo: Repository<GameProgress>,
    @InjectRepository(Game) private gamesRepo: Repository<Game>,
  ) {}

  async getUsageReport(teacherUserId: string, isAdmin: boolean) {
    // 1. Obtener los alumnos asociados al docente
    let links = await this.teacherStudentsRepo.find({
      where: { teacherId: teacherUserId },
      relations: ['student'],
    })

    // Si el usuario es admin o el docente aún no tiene alumnos asignados manualmente,
    // incluir a todos los usuarios registrados con perfil 'student'
    let studentUsers: User[] = []
    const groupMap = new Map<string, string>()

    if (links.length > 0) {
      studentUsers = links.map((l) => l.student).filter(Boolean)
      links.forEach((l) => groupMap.set(l.studentId, l.groupName || 'General'))
    } else {
      studentUsers = await this.usersRepo.find({
        where: { profileType: 'student' },
        order: { fullName: 'ASC' },
      })
      studentUsers.forEach((s) => groupMap.set(s.id, 'Grupo General'))
    }

    if (studentUsers.length === 0) {
      return {
        summary: {
          totalStudents: 0,
          totalHours: 0,
          averageScore: 0,
          activeGamesCount: 0,
          statusCounts: { excelente: 0, buenRitmo: 0, requiereRefuerzo: 0, sinActividad: 0 },
        },
        categoryBreakdown: [],
        students: [],
      }
    }

    const studentIds = studentUsers.map((s) => s.id)

    // 2. Obtener todos los juegos para vincular títulos y categorías
    const games = await this.gamesRepo.find()
    const gameMap = new Map<string, Game>(games.map((g) => [g.id, g]))

    // 3. Obtener el progreso de los alumnos
    const progressList = await this.progressRepo.find({
      where: { userId: In(studentIds) },
    })

    // Agrupar progresos por estudiante
    const progressByStudent = new Map<string, GameProgress[]>()
    progressList.forEach((p) => {
      const list = progressByStudent.get(p.userId) || []
      list.push(p)
      progressByStudent.set(p.userId, list)
    })

    // 4. Construir reportes detallados por alumno
    let totalAllMinutes = 0
    let totalScoreSum = 0
    let totalScoresCount = 0
    const statusCounts = { excelente: 0, buenRitmo: 0, requiereRefuerzo: 0, sinActividad: 0 }
    const categoryStats: Record<string, { minutes: number; scoreSum: number; scoreCount: number }> = {}

    const studentReports: StudentUsageReport[] = studentUsers.map((student) => {
      const progress = progressByStudent.get(student.id) || []
      const gamesCount = progress.length
      const playTimeSeconds = progress.reduce((sum, p) => sum + (p.playTimeSeconds || 0), 0)
      const playTimeMinutes = Math.round(playTimeSeconds / 60)
      const playTimeHours = Number((playTimeMinutes / 60).toFixed(1))

      totalAllMinutes += playTimeMinutes

      const scores = progress.map((p) => p.score || 0)
      const averageScore = scores.length > 0 ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : 0
      const highestScore = scores.length > 0 ? Math.max(...scores) : 0
      const highestLevel = progress.length > 0 ? Math.max(...progress.map((p) => p.levelReached || 0)) : 0

      if (scores.length > 0) {
        totalScoreSum += scores.reduce((a, b) => a + b, 0)
        totalScoresCount += scores.length
      }

      // Última actividad
      let lastActive: Date | null = null
      if (progress.length > 0) {
        const sortedDates = progress
          .map((p) => p.updatedAt)
          .filter(Boolean)
          .sort((a, b) => new Date(b).getTime() - new Date(a).getTime())
        if (sortedDates.length > 0) {
          lastActive = sortedDates[0]
        }
      }

      // Detalle de juegos individuales
      const studentGames: StudentGameDetail[] = progress.map((p) => {
        const game = gameMap.get(p.gameId)
        const category = game?.category || 'General'
        const mins = Math.round((p.playTimeSeconds || 0) / 60)

        // Acumular stats por categoría
        if (!categoryStats[category]) {
          categoryStats[category] = { minutes: 0, scoreSum: 0, scoreCount: 0 }
        }
        categoryStats[category].minutes += mins
        categoryStats[category].scoreSum += p.score || 0
        categoryStats[category].scoreCount += 1

        return {
          gameId: p.gameId,
          gameTitle: game?.title || 'Juego Educativo',
          category,
          score: p.score || 0,
          levelReached: p.levelReached || 0,
          playTimeMinutes: mins,
          lastPlayedAt: p.updatedAt,
        }
      })

      // Determinar estado pedagógico
      let status: 'Excelente' | 'Buen Ritmo' | 'Requiere Refuerzo' | 'Sin Actividad' = 'Sin Actividad'
      if (gamesCount === 0) {
        status = 'Sin Actividad'
        statusCounts.sinActividad += 1
      } else if (averageScore >= 80) {
        status = 'Excelente'
        statusCounts.excelente += 1
      } else if (averageScore >= 50) {
        status = 'Buen Ritmo'
        statusCounts.buenRitmo += 1
      } else {
        status = 'Requiere Refuerzo'
        statusCounts.requiereRefuerzo += 1
      }

      return {
        studentId: student.id,
        fullName: student.fullName,
        email: student.email,
        avatarUrl: student.avatarUrl,
        groupName: groupMap.get(student.id) || 'General',
        totalGamesPlayed: gamesCount,
        totalPlayTimeMinutes: playTimeMinutes,
        totalPlayTimeHours: playTimeHours,
        averageScore,
        highestScore,
        highestLevel,
        lastActive,
        status,
        games: studentGames,
      }
    })

    // 5. Resumen por categoría
    const categoryBreakdown: CategorySummary[] = Object.entries(categoryStats).map(([cat, data]) => ({
      category: cat,
      totalPlayMinutes: data.minutes,
      averageScore: data.scoreCount > 0 ? Math.round(data.scoreSum / data.scoreCount) : 0,
      gamesCount: data.scoreCount,
    }))

    const globalAverageScore = totalScoresCount > 0 ? Math.round(totalScoreSum / totalScoresCount) : 0
    const totalHours = Number((totalAllMinutes / 60).toFixed(1))

    return {
      summary: {
        totalStudents: studentUsers.length,
        totalHours,
        averageScore: globalAverageScore,
        activeGamesCount: games.length,
        statusCounts,
      },
      categoryBreakdown,
      students: studentReports,
    }
  }

  async getAssignedStudents(teacherUserId: string) {
    const links = await this.teacherStudentsRepo.find({
      where: { teacherId: teacherUserId },
      relations: ['student'],
    })
    return links.map((l) => ({
      id: l.id,
      studentId: l.studentId,
      studentName: l.student?.fullName || 'Estudiante',
      studentEmail: l.student?.email || '',
      groupName: l.groupName,
      assignedAt: l.createdAt,
    }))
  }

  async assignStudent(teacherUserId: string, studentId: string, groupName: string = 'General') {
    const student = await this.usersRepo.findOne({ where: { id: studentId } })
    if (!student) {
      throw new NotFoundException('Estudiante no encontrado en la base de datos')
    }

    let link = await this.teacherStudentsRepo.findOne({
      where: { teacherId: teacherUserId, studentId },
    })

    if (link) {
      link.groupName = groupName
      await this.teacherStudentsRepo.save(link)
      return { message: 'Grupo del alumno actualizado exitosamente', data: link }
    }

    link = this.teacherStudentsRepo.create({
      teacherId: teacherUserId,
      studentId,
      groupName,
    })

    const saved = await this.teacherStudentsRepo.save(link)
    return { message: 'Alumno vinculado exitosamente a tu clase', data: saved }
  }

  async unassignStudent(teacherUserId: string, studentId: string) {
    const link = await this.teacherStudentsRepo.findOne({
      where: { teacherId: teacherUserId, studentId },
    })
    if (!link) {
      throw new NotFoundException('El alumno no está asignado a este docente')
    }
    await this.teacherStudentsRepo.delete(link.id)
    return { message: 'Alumno desvinculado exitosamente' }
  }

  async getAvailableStudents(teacherUserId: string) {
    const allStudents = await this.usersRepo.find({
      where: { profileType: 'student' },
      order: { fullName: 'ASC' },
    })

    const links = await this.teacherStudentsRepo.find({
      where: { teacherId: teacherUserId },
    })
    const assignedIds = new Set(links.map((l) => l.studentId))

    return allStudents.map((s) => ({
      id: s.id,
      fullName: s.fullName,
      email: s.email,
      isAssigned: assignedIds.has(s.id),
      groupName: links.find((l) => l.studentId === s.id)?.groupName || null,
    }))
  }
}
