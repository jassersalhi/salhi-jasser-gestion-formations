import {
  Body, ConflictException, Controller, Delete, Get, Injectable, NotFoundException, Param, ParseIntPipe, Post, Put, UseGuards,
} from '@nestjs/common';
import { ApiProperty, ApiPropertyOptional, ApiTags, PartialType } from '@nestjs/swagger';
import { InjectRepository } from '@nestjs/typeorm';
import { IsEmail, IsOptional, IsString, MinLength } from 'class-validator';
import { Repository } from 'typeorm';
import { Doc, JwtAuthGuard, Roles, RolesGuard } from '../common/common';
import { Session, Trainer } from '../entities';

export class CreateTrainerDto {
  @ApiProperty({ example: 'Ahmed Trabelsi' }) @IsString() @MinLength(2) name: string;
  @ApiProperty({ example: 'ahmed@club.tn' }) @IsEmail() email: string;
  @ApiProperty({ example: 'Angular & Web' }) @IsString() @MinLength(2) specialty: string;
  @ApiPropertyOptional({ example: 'Ingénieur full-stack, 8 ans d’expérience.' }) @IsOptional() @IsString() bio?: string;
}
export class UpdateTrainerDto extends PartialType(CreateTrainerDto) {}

@Injectable()
export class TrainersService {
  constructor(
    @InjectRepository(Trainer) private repo: Repository<Trainer>,
    @InjectRepository(Session) private sessions: Repository<Session>,
  ) {}
  findAll() { return this.repo.find({ order: { name: 'ASC' } }); }
  async findOne(id: number) {
    const t = await this.repo.findOne({ where: { id } });
    if (!t) throw new NotFoundException('Formateur introuvable');
    return t;
  }
  create(dto: CreateTrainerDto) { return this.repo.save(this.repo.create({ bio: '', ...dto })); }
  async update(id: number, dto: UpdateTrainerDto) {
    const t = await this.findOne(id);
    return this.repo.save(Object.assign(t, dto));
  }
  async remove(id: number) {
    const t = await this.findOne(id);
    // RG6 : un formateur ayant encore des sessions ne peut pas être supprimé
    if (await this.sessions.count({ where: { trainerId: id } }))
      throw new ConflictException('Ce formateur a encore des sessions : suppression impossible');
    await this.repo.remove(t);
  }
}

@ApiTags('Trainers')
@Controller('trainers')
export class TrainersController {
  constructor(private service: TrainersService) {}

  @Get()
  @Doc('Lister les formateurs', 'Lecture publique.', [200])
  findAll() { return this.service.findAll(); }

  @Get(':id')
  @Doc('Détail d’un formateur', 'Lecture publique.', [200, 404])
  findOne(@Param('id', ParseIntPipe) id: number) { return this.service.findOne(id); }

  @Post() @UseGuards(JwtAuthGuard, RolesGuard) @Roles('admin')
  @Doc('Créer un formateur', 'Réservé aux administrateurs (RG5).', [201, 400, 401, 403], true)
  create(@Body() dto: CreateTrainerDto) { return this.service.create(dto); }

  @Put(':id') @UseGuards(JwtAuthGuard, RolesGuard) @Roles('admin')
  @Doc('Modifier un formateur', 'Réservé aux administrateurs (RG5).', [200, 400, 401, 403, 404], true)
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateTrainerDto) { return this.service.update(id, dto); }

  @Delete(':id') @UseGuards(JwtAuthGuard, RolesGuard) @Roles('admin')
  @Doc('Supprimer un formateur', 'Réservé aux administrateurs. Refusé (409) si le formateur a encore des sessions (RG6).', [200, 401, 403, 404, 409], true)
  remove(@Param('id', ParseIntPipe) id: number) { return this.service.remove(id); }
}
