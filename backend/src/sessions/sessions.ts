import {
  BadRequestException, Body, Controller, Delete, Get, Injectable, NotFoundException, Param, ParseIntPipe, Patch, Post, Put, Query, UseGuards,
} from '@nestjs/common';
import { ApiProperty, ApiPropertyOptional, ApiQuery, ApiTags, PartialType } from '@nestjs/swagger';
import { InjectRepository } from '@nestjs/typeorm';
import { IsDateString, IsInt, IsOptional, IsString, Min, MinLength } from 'class-validator';
import { Type } from 'class-transformer';
import { Repository } from 'typeorm';
import { Doc, JwtAuthGuard, Roles, RolesGuard } from '../common/common';
import { Registration, Session, Trainer, UserNotification } from '../entities';

export class CreateSessionDto {
  @ApiProperty({ example: 'Atelier Angular Signals' }) @IsString() @MinLength(3) title: string;
  @ApiProperty({ example: 'Découvrez les Signals et le nouveau contrôle de flux.' }) @IsString() description: string;
  @ApiProperty({ example: 'Web' }) @IsString() @MinLength(2) category: string;
  @ApiProperty({ example: '2027-01-15T14:00:00.000Z' }) @IsDateString() startDate: string;
  @ApiProperty({ example: '2027-01-15T17:00:00.000Z', description: 'Doit être postérieure à startDate (RG3)' }) @IsDateString() endDate: string;
  @ApiProperty({ example: 'Salle B12' }) @IsString() location: string;
  @ApiPropertyOptional({ example: 'intermediate' }) @IsOptional() @IsString() level?: string;
  @ApiPropertyOptional({ example: 'hybrid' }) @IsOptional() @IsString() format?: string;
  @ApiPropertyOptional({ example: 'https://meet.google.com/abc-defg-hij' }) @IsOptional() @IsString() meetingUrl?: string;
  @ApiPropertyOptional({ description: 'Liens de ressources, un par ligne' }) @IsOptional() @IsString() resources?: string;
  @ApiPropertyOptional({ description: 'URLs d’images, une par ligne' }) @IsOptional() @IsString() gallery?: string;
  @ApiProperty({ example: 30, minimum: 1, description: 'RG4 : capacité >= 1' }) @Type(() => Number) @IsInt() @Min(1) capacity: number;
  @ApiProperty({ example: 1 }) @Type(() => Number) @IsInt() trainerId: number;
}
export class UpdateSessionDto extends PartialType(CreateSessionDto) {}

export class SessionFilterDto {
  @ApiPropertyOptional({ description: 'Recherche dans le titre et la description' }) @IsOptional() @IsString() q?: string;
  @ApiPropertyOptional({ description: 'Catégorie exacte' }) @IsOptional() @IsString() category?: string;
  @ApiPropertyOptional({ description: 'true : uniquement les sessions ouvertes (places disponibles)' }) @IsOptional() @IsString() available?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() level?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() format?: string;
}

@Injectable()
export class SessionsService {
  constructor(
    @InjectRepository(Session) private repo: Repository<Session>,
    @InjectRepository(Registration) private regs: Repository<Registration>,
    @InjectRepository(Trainer) private trainers: Repository<Trainer>,
    @InjectRepository(UserNotification) private notifications: Repository<UserNotification>,
  ) {}

  /** Ajoute registeredCount et seatsLeft (inscriptions confirmées uniquement) */
  async decorate(list: Session[]) {
    if (!list.length) return [];
    const rows = await this.regs.createQueryBuilder('r')
      .select('r.sessionId', 'sessionId').addSelect('COUNT(*)', 'count')
      .where("r.status = 'confirmed'").andWhere('r.sessionId IN (:...ids)', { ids: list.map((s) => s.id) })
      .groupBy('r.sessionId').getRawMany();
    const counts = new Map<number, number>(rows.map((r) => [Number(r.sessionId), Number(r.count)]));
    return list.map((s) => {
      const registeredCount = counts.get(s.id) ?? 0;
      return { ...s, registeredCount, seatsLeft: Math.max(0, s.capacity - registeredCount) };
    });
  }

  async findAll(f: SessionFilterDto) {
    const qb = this.repo.createQueryBuilder('s').leftJoinAndSelect('s.trainer', 't').orderBy('s.startDate', 'ASC');
    if (f.q) qb.andWhere('(s.title ILIKE :q OR s.description ILIKE :q)', { q: `%${f.q}%` });
    if (f.category) qb.andWhere('s.category = :category', { category: f.category });
    if (f.level) qb.andWhere('s.level = :level', { level: f.level });
    if (f.format) qb.andWhere('s.format = :format', { format: f.format });
    if (f.available === 'true') qb.andWhere("s.status = 'open'");
    return this.decorate(await qb.getMany());
  }

  async findOne(id: number) {
    const s = await this.repo.findOne({ where: { id }, relations: { trainer: true } });
    if (!s) throw new NotFoundException('Session introuvable');
    return (await this.decorate([s]))[0];
  }

  private async check(dto: Partial<CreateSessionDto>, current?: Session) {
    const start = new Date(dto.startDate ?? current.startDate);
    const end = new Date(dto.endDate ?? current.endDate);
    if (!(end > start)) throw new BadRequestException('La date de fin doit être postérieure à la date de début'); // RG3
    if (dto.trainerId !== undefined && !(await this.trainers.exists({ where: { id: dto.trainerId } })))
      throw new NotFoundException('Formateur introuvable');
  }

  async create(dto: CreateSessionDto) {
    await this.check(dto);
    const s = await this.repo.save(this.repo.create({ ...dto, startDate: new Date(dto.startDate), endDate: new Date(dto.endDate) }));
    return this.findOne(s.id);
  }

  async update(id: number, dto: UpdateSessionDto) {
    const s = await this.repo.findOne({ where: { id } });
    if (!s) throw new NotFoundException('Session introuvable');
    const changes: string[] = [];
    if (dto.location !== undefined && dto.location !== s.location) changes.push('lieu');
    if (dto.startDate !== undefined && new Date(dto.startDate).getTime() !== new Date(s.startDate).getTime()) changes.push('date et heure');
    if (dto.endDate !== undefined && new Date(dto.endDate).getTime() !== new Date(s.endDate).getTime()) changes.push('heure de fin');
    if (dto.meetingUrl !== undefined && dto.meetingUrl !== s.meetingUrl) changes.push('lien de visioconférence');
    await this.check(dto, s);
    const count = await this.regs.count({ where: { sessionId: id, status: 'confirmed' } });
    if (dto.capacity !== undefined && dto.capacity < count)
      throw new BadRequestException(`${count} personnes sont déjà inscrites : capacité insuffisante`);
    Object.assign(s, dto);
    if (s.status !== 'cancelled') s.status = count >= s.capacity ? 'full' : 'open';
    await this.repo.save(s);
    const subscribers = await this.regs.find({ where: { sessionId: id, status: 'confirmed' } });
    if (subscribers.length) {
      const details = changes.length ? ` : ${changes.join(', ')}` : '';
      await this.notifications.save(subscribers.map((r) => this.notifications.create({ userId: r.userId, sessionId: id, type: 'session-updated', message: `Les informations de « ${s.title} » ont été modifiées${details}. Consultez la session pour voir les détails.` })));
    }
    return this.findOne(id);
  }

  async cancel(id: number) {
    const s = await this.repo.findOne({ where: { id } });
    if (!s) throw new NotFoundException('Session introuvable');
    s.status = 'cancelled';
    await this.repo.save(s);
    const subscribers = await this.regs.find({ where: { sessionId: id, status: 'confirmed' } });
    if (subscribers.length) await this.notifications.save(subscribers.map((r) => this.notifications.create({ userId: r.userId, sessionId: id, type: 'session-cancelled', message: `La session « ${s.title} » a été annulée.` })));
    return this.findOne(id);
  }

  async remove(id: number) {
    const r = await this.repo.delete(id);
    if (!r.affected) throw new NotFoundException('Session introuvable');
  }

  async stats() {
    const all = await this.decorate(await this.repo.find({ relations: { trainer: true } }));
    const active = all.filter((s) => s.status !== 'cancelled');
    const totalRegistrations = active.reduce((a, s) => a + s.registeredCount, 0);
    const totalCapacity = active.reduce((a, s) => a + s.capacity, 0);
    const now = new Date();
    const attendanceRecords = await this.regs.find({ where: { status: 'confirmed' } });
    const completed = attendanceRecords.filter((r) => r.attendance !== 'pending');
    const topicCounts = new Map<string, number>();
    for (const session of active) topicCounts.set(session.category, (topicCounts.get(session.category) ?? 0) + session.registeredCount);
    const topCategories = [...topicCounts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([category, registrations]) => ({ category, registrations }));
    const monthlyRegistrations = Array.from({ length: 6 }, (_, index) => {
      const date = new Date(now.getFullYear(), now.getMonth() - 5 + index, 1);
      return { month: new Intl.DateTimeFormat('fr-FR', { month: 'short' }).format(date), count: attendanceRecords.filter((r) => r.registeredAt.getFullYear() === date.getFullYear() && r.registeredAt.getMonth() === date.getMonth()).length };
    });
    return {
      totalSessions: all.length,
      activeSessions: active.length,
      fullSessions: active.filter((s) => s.status === 'full').length,
      totalRegistrations,
      fillRate: totalCapacity ? Math.round((100 * totalRegistrations) / totalCapacity) : 0,
      attendanceRate: completed.length ? Math.round(completed.filter((r) => r.attendance === 'present').length / completed.length * 100) : 0,
      topCategories,
      monthlyRegistrations,
      upcoming: active.filter((s) => new Date(s.startDate) > now)
        .sort((a, b) => +new Date(a.startDate) - +new Date(b.startDate)).slice(0, 5),
    };
  }
}

@ApiTags('Sessions')
@Controller('sessions')
export class SessionsController {
  constructor(private service: SessionsService) {}

  @Get()
  @ApiQuery({ name: 'q', required: false }) @ApiQuery({ name: 'category', required: false }) @ApiQuery({ name: 'available', required: false })
  @Doc('Lister les sessions', 'Lecture publique. Filtres : recherche texte (q), catégorie, disponibilité. Chaque session inclut registeredCount et seatsLeft.', [200])
  findAll(@Query() filters: SessionFilterDto) { return this.service.findAll(filters); }

  @Get(':id')
  @Doc('Détail d’une session', 'Lecture publique, avec formateur et places restantes.', [200, 404])
  findOne(@Param('id', ParseIntPipe) id: number) { return this.service.findOne(id); }

  @Post() @UseGuards(JwtAuthGuard, RolesGuard) @Roles('admin')
  @Doc('Créer une session', 'Admin uniquement. Date de fin > date de début (RG3), capacité >= 1 (RG4).', [201, 400, 401, 403, 404], true)
  create(@Body() dto: CreateSessionDto) { return this.service.create(dto); }

  @Put(':id') @UseGuards(JwtAuthGuard, RolesGuard) @Roles('admin')
  @Doc('Modifier une session', 'Admin uniquement. Refuse une capacité inférieure au nombre d’inscrits.', [200, 400, 401, 403, 404], true)
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateSessionDto) { return this.service.update(id, dto); }

  @Patch(':id/cancel') @UseGuards(JwtAuthGuard, RolesGuard) @Roles('admin')
  @Doc('Annuler une session', 'Admin uniquement. Passe le statut à « cancelled ».', [200, 401, 403, 404], true)
  cancel(@Param('id', ParseIntPipe) id: number) { return this.service.cancel(id); }

  @Delete(':id') @UseGuards(JwtAuthGuard, RolesGuard) @Roles('admin')
  @Doc('Supprimer une session', 'Admin uniquement. Supprime aussi ses inscriptions.', [200, 401, 403, 404], true)
  remove(@Param('id', ParseIntPipe) id: number) { return this.service.remove(id); }
}

@ApiTags('Dashboard')
@Controller('dashboard')
export class DashboardController {
  constructor(private service: SessionsService) {}
  @Get() @UseGuards(JwtAuthGuard, RolesGuard) @Roles('admin')
  @Doc('Statistiques du tableau de bord', 'Admin uniquement : inscrits, taux de remplissage, prochaines sessions.', [200, 401, 403], true)
  stats() { return this.service.stats(); }
}
