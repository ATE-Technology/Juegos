import {
  Controller,
  Get,
  Post,
  Delete,
  Param,
  Body,
  UseGuards,
  Request,
  ForbiddenException,
} from '@nestjs/common'
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger'
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard'
import { TeacherService } from './teacher.service'

@ApiTags('Teacher')
@Controller('teacher')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class TeacherController {
  constructor(private teacherService: TeacherService) {}

  private checkTeacherOrAdmin(req: any) {
    const user = req.user
    // Permitir si es docente o administrador
    if (user.profileType !== 'teacher' && user.role !== 'admin') {
      throw new ForbiddenException('Acceso restringido para perfil docente o administrador')
    }
    return user
  }

  @Get('reports/usage')
  @ApiOperation({ summary: 'Obtener reportes de utilización y progreso de alumnos' })
  async getUsageReport(@Request() req: any) {
    const user = this.checkTeacherOrAdmin(req)
    const isAdmin = user.role === 'admin'
    return this.teacherService.getUsageReport(user.id, isAdmin)
  }

  @Get('students')
  @ApiOperation({ summary: 'Listar alumnos asignados al docente' })
  async getStudents(@Request() req: any) {
    const user = this.checkTeacherOrAdmin(req)
    return this.teacherService.getAssignedStudents(user.id)
  }

  @Post('students/assign')
  @ApiOperation({ summary: 'Vincular un alumno a la clase del docente' })
  async assignStudent(
    @Request() req: any,
    @Body() body: { studentId: string; groupName?: string },
  ) {
    const user = this.checkTeacherOrAdmin(req)
    return this.teacherService.assignStudent(user.id, body.studentId, body.groupName)
  }

  @Delete('students/:studentId')
  @ApiOperation({ summary: 'Desvincular un alumno de la clase' })
  async unassignStudent(@Request() req: any, @Param('studentId') studentId: string) {
    const user = this.checkTeacherOrAdmin(req)
    return this.teacherService.unassignStudent(user.id, studentId)
  }

  @Get('available-students')
  @ApiOperation({ summary: 'Obtener listado de todos los estudiantes disponibles para vincular' })
  async getAvailableStudents(@Request() req: any) {
    const user = this.checkTeacherOrAdmin(req)
    return this.teacherService.getAvailableStudents(user.id)
  }
}
