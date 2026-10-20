import { Module } from '@nestjs/common'
import { TypeOrmModule } from '@nestjs/typeorm'
import { TeacherController } from './teacher.controller'
import { TeacherService } from './teacher.service'
import { User } from '../users/entities/user.entity'
import { TeacherStudent } from '../users/entities/teacher-student.entity'
import { GameProgress } from '../games/entities/game-progress.entity'
import { Game } from '../games/entities/game.entity'

@Module({
  imports: [
    TypeOrmModule.forFeature([User, TeacherStudent, GameProgress, Game]),
  ],
  controllers: [TeacherController],
  providers: [TeacherService],
  exports: [TeacherService],
})
export class TeacherModule {}
