import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Session, Trainer } from '../entities';
import { TrainersController, TrainersService } from './trainers';

@Module({ imports: [TypeOrmModule.forFeature([Trainer, Session])], controllers: [TrainersController], providers: [TrainersService] })
export class TrainersModule {}
