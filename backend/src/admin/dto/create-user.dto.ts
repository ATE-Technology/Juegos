import { IsEmail, IsNotEmpty, IsString, MinLength, MaxLength, IsIn, IsOptional, IsUUID } from 'class-validator'
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'
import { UserRole, ProfileType } from '../../users/entities/user.entity'

export class CreateUserDto {
  @ApiProperty({ example: 'Carlos Mendoza', description: 'Nombre completo del usuario' })
  @IsString()
  @IsNotEmpty({ message: 'El nombre completo es obligatorio' })
  @MaxLength(120, { message: 'El nombre no puede superar 120 caracteres' })
  fullName: string

  @ApiProperty({ example: 'carlos@educativo.com', description: 'Correo electrónico único' })
  @IsEmail({}, { message: 'El correo electrónico no es válido' })
  email: string

  @ApiProperty({ example: 'ClaveSegura2026!', description: 'Contraseña de acceso' })
  @IsString()
  @MinLength(6, { message: 'La contraseña debe tener al menos 6 caracteres' })
  password: string

  @ApiProperty({ enum: ['free', 'premium', 'admin'], default: 'free', description: 'Rol del usuario' })
  @IsIn(['free', 'premium', 'admin'], { message: 'El rol debe ser free, premium o admin' })
  role: UserRole

  @ApiPropertyOptional({ enum: ['parent', 'student', 'teacher'], description: 'Tipo de perfil' })
  @IsOptional()
  @IsIn(['parent', 'student', 'teacher'], { message: 'El perfil debe ser parent, student o teacher' })
  profileType?: ProfileType

  @ApiPropertyOptional({ description: 'ID del docente asignado si es estudiante' })
  @IsOptional()
  @IsUUID('all', { message: 'El ID del docente debe ser un UUID válido' })
  teacherId?: string

  @ApiPropertyOptional({ example: 'Grado 2A', description: 'Grupo o salón asignado' })
  @IsOptional()
  @IsString()
  groupName?: string
}
