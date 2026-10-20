import { Module } from '@nestjs/common'
import { TypeOrmModule } from '@nestjs/typeorm'
import { AdminController } from './admin.controller'
import { User } from '../users/entities/user.entity'
import { Game } from '../games/entities/game.entity'
import { CustomDashboard } from './entities/custom-dashboard.entity'
import { TeacherStudent } from '../users/entities/teacher-student.entity'
import { GameProgress } from '../games/entities/game-progress.entity'
import { Subscription } from '../subscriptions/entities/subscription.entity'
import { SubscriptionsModule } from '../subscriptions/subscriptions.module'

@Module({
  imports: [
    TypeOrmModule.forFeature([
      User,
      Game,
      CustomDashboard,
      TeacherStudent,
      GameProgress,
      Subscription,
    ]),
    SubscriptionsModule,
  ],
  controllers: [AdminController],
  exports: [TypeOrmModule],
})
export class AdminModule {}
