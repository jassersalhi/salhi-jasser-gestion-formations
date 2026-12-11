import {
  Controller, Delete, ForbiddenException, Get, Injectable, NotFoundException, Param, ParseIntPipe, Post, Query, UseGuards, ConflictException,
} from '@nestjs/common';
import { ApiQuery, ApiTags } from '@nestjs/swagger';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { randomUUID } from 'crypto';
import { AuthUser, CurrentUser, Doc, JwtAuthGuard, Roles, RolesGuard } from '../common/common';
import { Registration, Session, UserNotification, WaitlistEntry } from '../entities';

@Injectable()
export class RegistrationsService {
  constructor(
    private ds: DataSource,
    @InjectRepository(Registration) private repo: Repository<Registration>,
    @InjectRepository(Session) private sessions: Repository<Session>,
    @InjectRepository(WaitlistEntry) private waitlist: Repository<WaitlistEntry>,
    @InjectRepository(UserNotification) private notifications: Repository<UserNotification>,
  ) {}

  /** Inscription dans une transaction avec verrou sur la session (évite de dépasser la capacité en cas d'accès concurrents) */
  register(sessionId: number, userId: number) {
    return this.ds.transaction(async (m) => {
      const s = await m.getRepository(Session).createQueryBuilder('s')
        .setLock('pessimistic_write').where('s.id = :id', { id: sessionId }).getOne();
      if (!s) throw new NotFoundException('Session introuvable');
      if (s.status === 'cancelled') throw new ConflictException('Cette session est annulée');
      const existing = await m.findOne(Registration, { where: { sessionId, userId } });
      if (existing?.status === 'confirmed') throw new ConflictException('Vous êtes déjà inscrit à cette session'); // RG2
      const count = await m.count(Registration, { where: { sessionId, status: 'confirmed' } });
      if (count >= s.capacity) throw new ConflictException('Session complète : plus de places disponibles'); // RG1
      const reg = existing ? Object.assign(existing, { status: 'confirmed' as const, attendance: 'pending' as const, checkInCode: randomUUID() }) : m.create(Registration, { sessionId, userId, status: 'confirmed', checkInCode: randomUUID() });
      await m.save(reg);
      await m.save(UserNotification, { userId, sessionId, type: 'registration-confirmed', message: `Votre inscription à « ${s.title} » est confirmée.` });
      if (count + 1 >= s.capacity) { s.status = 'full'; await m.save(s); }
      return reg;
    });
  }

  mine(userId: number) {
    return this.repo.find({ where: { userId }, relations: { session: { trainer: true } }, order: { registeredAt: 'DESC' } });
  }

  async joinWaitlist(sessionId: number, userId: number) {
    const session = await this.sessions.findOne({ where: { id: sessionId } });
    if (!session) throw new NotFoundException('Session introuvable');
    if (session.status === 'cancelled') throw new ConflictException('Cette session est annulée');
    if (session.status !== 'full') throw new ConflictException('Cette session a encore des places disponibles');
    const registration = await this.repo.findOne({ where: { sessionId, userId, status: 'confirmed' } });
    if (registration) throw new ConflictException('Vous êtes déjà inscrit à cette session');
    const existing = await this.waitlist.findOne({ where: { sessionId, userId } });
    return existing ?? this.waitlist.save(this.waitlist.create({ sessionId, userId }));
  }

  myWaitlist(userId: number) {
    return this.waitlist.find({ where: { userId }, relations: { session: { trainer: true } }, order: { createdAt: 'ASC' } });
  }

  async leaveWaitlist(id: number, userId: number) {
    const entry = await this.waitlist.findOne({ where: { id } });
    if (!entry) throw new NotFoundException('Entrée de liste d’attente introuvable');
    if (entry.userId !== userId) throw new ForbiddenException('Cette entrée ne vous appartient pas');
    await this.waitlist.remove(entry);
    return { id, status: 'removed' };
  }

  async forSession(sessionId: number) {
    if (!(await this.sessions.exists({ where: { id: sessionId } }))) throw new NotFoundException('Session introuvable');
    const regs = await this.repo.find({ where: { sessionId }, relations: { user: true }, order: { registeredAt: 'ASC' } });
    return regs.map((r) => ({ id: r.id, sessionId: r.sessionId, userId: r.userId, status: r.status, attendance: r.attendance, registeredAt: r.registeredAt,
      user: { id: r.user.id, name: r.user.name, email: r.user.email } }));
  }

  /** Participant : annule sa propre inscription. Admin : annule, ou supprime définitivement (hard=true). */
  async remove(id: number, user: AuthUser, hard: boolean) {
    const reg = await this.repo.findOne({ where: { id } });
    if (!reg) throw new NotFoundException('Inscription introuvable');
    if (user.role !== 'admin' && reg.userId !== user.id) throw new ForbiddenException('Cette inscription ne vous appartient pas');
    if (hard && user.role === 'admin') await this.repo.remove(reg);
    else { reg.status = 'cancelled'; await this.repo.save(reg); }
    // RG7 : la place est libérée, la session repasse à « open » si elle était pleine
    const s = await this.sessions.findOne({ where: { id: reg.sessionId } });
    if (s && s.status === 'full') {
      const next = await this.waitlist.findOne({ where: { sessionId: s.id }, order: { createdAt: 'ASC' } });
      if (next) {
        const previous = await this.repo.findOne({ where: { sessionId: s.id, userId: next.userId } });
        await this.repo.save(previous ? Object.assign(previous, { status: 'confirmed' as const, attendance: 'pending' as const, checkInCode: randomUUID() }) : this.repo.create({ sessionId: s.id, userId: next.userId, status: 'confirmed', checkInCode: randomUUID() }));
        await this.notifications.save(this.notifications.create({ userId: next.userId, sessionId: s.id, type: 'waitlist-promoted', message: `Une place s’est libérée : votre inscription à « ${s.title} » est confirmée.` }));
        await this.waitlist.remove(next);
      } else s.status = 'open';
      await this.sessions.save(s);
    }
    return { id, status: hard && user.role === 'admin' ? 'deleted' : 'cancelled' };
  }
}

@ApiTags('Registrations')
@Controller()
export class RegistrationsController {
  constructor(private service: RegistrationsService) {}

  @Post('sessions/:id/registrations') @UseGuards(JwtAuthGuard)
  @Doc('S’inscrire à une session', 'Utilisateur connecté. 409 si la session est pleine (RG1), annulée, ou si déjà inscrit (RG2).', [201, 401, 404, 409], true)
  register(@Param('id', ParseIntPipe) id: number, @CurrentUser() user: AuthUser) { return this.service.register(id, user.id); }

  @Get('registrations/me') @UseGuards(JwtAuthGuard)
  @Doc('Mes inscriptions', 'Retourne les inscriptions de l’utilisateur connecté, avec la session et le formateur.', [200, 401], true)
  mine(@CurrentUser() user: AuthUser) { return this.service.mine(user.id); }

  @Post('sessions/:id/waitlist') @UseGuards(JwtAuthGuard)
  @Doc('Rejoindre la liste d’attente', 'Participant connecté. Disponible lorsque la session est complète.', [201, 401, 404, 409], true)
  joinWaitlist(@Param('id', ParseIntPipe) id: number, @CurrentUser() user: AuthUser) { return this.service.joinWaitlist(id, user.id); }

  @Get('waitlist/me') @UseGuards(JwtAuthGuard)
  @Doc('Ma liste d’attente', 'Entrées de liste d’attente de l’utilisateur connecté.', [200, 401], true)
  myWaitlist(@CurrentUser() user: AuthUser) { return this.service.myWaitlist(user.id); }

  @Delete('waitlist/:id') @UseGuards(JwtAuthGuard)
  @Doc('Quitter une liste d’attente', 'Le participant supprime sa propre entrée.', [200, 401, 403, 404], true)
  leaveWaitlist(@Param('id', ParseIntPipe) id: number, @CurrentUser() user: AuthUser) { return this.service.leaveWaitlist(id, user.id); }

  @Get('sessions/:id/registrations') @UseGuards(JwtAuthGuard, RolesGuard) @Roles('admin')
  @Doc('Inscrits d’une session', 'Admin uniquement.', [200, 401, 403, 404], true)
  forSession(@Param('id', ParseIntPipe) id: number) { return this.service.forSession(id); }

  @Delete('registrations/:id') @UseGuards(JwtAuthGuard)
  @ApiQuery({ name: 'hard', required: false, description: 'Admin : true pour supprimer définitivement' })
  @Doc('Annuler / supprimer une inscription', 'Le propriétaire annule son inscription ; l’admin peut annuler ou supprimer (hard=true). La place est libérée (RG7).', [200, 401, 403, 404], true)
  remove(@Param('id', ParseIntPipe) id: number, @CurrentUser() user: AuthUser, @Query('hard') hard?: string) {
    return this.service.remove(id, user, hard === 'true');
  }
}
