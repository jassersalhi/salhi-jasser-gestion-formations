import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Registration, Session, UserNotification, WaitlistEntry } from '../entities';
import { RegistrationsController, RegistrationsService } from './registrations';

@Module({ imports: [TypeOrmModule.forFeature([Registration, Session, WaitlistEntry, UserNotification])], controllers: [RegistrationsController], providers: [RegistrationsService] })
export class RegistrationsModule {}
