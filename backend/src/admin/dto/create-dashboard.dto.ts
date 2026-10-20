import { IsNotEmpty, IsString, MaxLength, IsOptional, IsArray, IsObject, IsBoolean } from 'class-validator'
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'
import { DashboardWidget, DashboardFilters } from '../entities/custom-dashboard.entity'

export class CreateDashboardDto {
  @ApiProperty({ example: 'Métricas de Conversión y Negocio', description: 'Título del dashboard' })
  @IsString()
  @IsNotEmpty({ message: 'El título del dashboard es obligatorio' })
  @MaxLength(150, { message: 'El título no puede superar los 150 caracteres' })
  title: string

  @ApiPropertyOptional({ example: 'Análisis de crecimiento de usuarios y conversión premium' })
  @IsOptional()
  @IsString()
  description?: string

  @ApiPropertyOptional({ example: 'ventas', default: 'general' })
  @IsOptional()
  @IsString()
  category?: string

  @ApiProperty({ description: 'Listado de widgets que componen el dashboard' })
  @IsArray()
  widgets: DashboardWidget[]

  @ApiPropertyOptional({ description: 'Filtros globales del dashboard' })
  @IsOptional()
  @IsObject()
  filters?: DashboardFilters

  @ApiPropertyOptional({ description: 'Si es un dashboard predeterminado' })
  @IsOptional()
  @IsBoolean()
  isDefault?: boolean
}
