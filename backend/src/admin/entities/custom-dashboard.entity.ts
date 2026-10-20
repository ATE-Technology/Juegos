import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm'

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

@Entity('custom_dashboards')
export class CustomDashboard {
  @PrimaryGeneratedColumn('uuid')
  id: string

  @Column({ length: 150 })
  title: string

  @Column({ type: 'text', nullable: true })
  description: string

  @Column({ length: 50, default: 'general' })
  category: string

  @Column({ type: 'jsonb', default: () => "'[]'" })
  widgets: DashboardWidget[]

  @Column({ type: 'jsonb', default: () => "'{}'" })
  filters: DashboardFilters

  @Column({ name: 'is_default', default: false })
  isDefault: boolean

  @Column({ name: 'created_by', type: 'uuid', nullable: true })
  createdBy: string | null

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date
}
