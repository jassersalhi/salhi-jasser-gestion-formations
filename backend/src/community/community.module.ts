import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { LearningPath, LearningPathSession, Registration, Session, SessionFavorite, SessionFeedback, User, UserNotification } from '../entities';
import { CommunityController, CommunityService } from './community';

@Module({
  imports: [TypeOrmModule.forFeature([User, Session, Registration, SessionFavorite, SessionFeedback, LearningPath, LearningPathSession, UserNotification])],
  controllers: [CommunityController],
  providers: [CommunityService],
})
export class CommunityModule {}
