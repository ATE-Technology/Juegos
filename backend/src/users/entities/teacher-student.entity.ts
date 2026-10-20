import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  Unique,
  ManyToOne,
  JoinColumn,
} from 'typeorm'
import { User } from './user.entity'

@Entity('teacher_students')
@Unique(['teacherId', 'studentId'])
export class TeacherStudent {
  @PrimaryGeneratedColumn('uuid')
  id: string

  @Column({ name: 'teacher_id', type: 'uuid' })
  teacherId: string

  @Column({ name: 'student_id', type: 'uuid' })
  studentId: string

  @Column({ name: 'group_name', length: 100, default: 'General' })
  groupName: string

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'teacher_id' })
  teacher: User

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'student_id' })
  student: User
}
