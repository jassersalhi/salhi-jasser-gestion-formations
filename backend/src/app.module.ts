import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from './auth/auth.module';
import { RegistrationsModule } from './registrations/registrations.module';
import { SeedService } from './seed';
import { SessionsModule } from './sessions/sessions.module';
import { TrainersModule } from './trainers/trainers.module';
import { CommunityModule } from './community/community.module';
import { AppController } from './app.controller';
import { AppService } from './app.service';

@Module({
  imports: [
    TypeOrmModule.forRoot({
      type: 'postgres',
      host: process.env.DB_HOST || 'localhost',
      port: +(process.env.DB_PORT || 5432),
      username: process.env.POSTGRES_USER || 'formaclub',
      password: process.env.POSTGRES_PASSWORD || 'change-me',
      database: process.env.POSTGRES_DB || 'formaclub',
      autoLoadEntities: true,
      synchronize: true, // OK pour un projet pÃ©dagogique ; utiliser des migrations en production
    }),
    AuthModule, TrainersModule, SessionsModule, RegistrationsModule, CommunityModule,
  ],
  controllers: [AppController],
  providers: [AppService, SeedService],
})
export class AppModule {}
