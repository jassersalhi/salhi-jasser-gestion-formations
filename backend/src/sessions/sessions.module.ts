import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Registration, Session, Trainer, UserNotification } from '../entities';
import { DashboardController, SessionsController, SessionsService } from './sessions';

@Module({
  imports: [TypeOrmModule.forFeature([Session, Registration, Trainer, UserNotification])],
  controllers: [SessionsController, DashboardController],
  providers: [SessionsService],
})
export class SessionsModule {}
