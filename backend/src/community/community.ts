import { Body, Controller, Delete, ForbiddenException, Get, Injectable, NotFoundException, Param, ParseIntPipe, Patch, Post, UseGuards, BadRequestException } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { InjectRepository } from '@nestjs/typeorm';
import { IsArray, IsInt, IsOptional, IsString, Max, Min, MinLength } from 'class-validator';
import { Repository } from 'typeorm';
import { AuthUser, CurrentUser, Doc, JwtAuthGuard, Roles, RolesGuard } from '../common/common';
import { LearningPath, LearningPathSession, Registration, Session, SessionFavorite, SessionFeedback, User, UserNotification } from '../entities';

class ProfileDto { @IsOptional() @IsString() @MinLength(2) name?: string; @IsOptional() @IsString() interests?: string; @IsOptional() @IsString() skills?: string; }
class FeedbackDto { @IsInt() @Min(1) @Max(5) rating: number; @IsOptional() @IsString() comment?: string; }
class PathDto { @IsString() @MinLength(3) title: string; @IsOptional() @IsString() description?: string; @IsArray() sessionIds: number[]; }

@Injectable()
class CommunityService {
  constructor(
    @InjectRepository(User) private users: Repository<User>,
    @InjectRepository(Session) private sessions: Repository<Session>,
    @InjectRepository(Registration) private regs: Repository<Registration>,
    @InjectRepository(SessionFavorite) private favorites: Repository<SessionFavorite>,
    @InjectRepository(SessionFeedback) private feedback: Repository<SessionFeedback>,
    @InjectRepository(LearningPath) private paths: Repository<LearningPath>,
    @InjectRepository(LearningPathSession) private pathSessions: Repository<LearningPathSession>,
    @InjectRepository(UserNotification) private notifications: Repository<UserNotification>,
  ) {}

  profile(userId: number) { return this.users.findOne({ where: { id: userId }, select: { id: true, name: true, email: true, role: true, interests: true, skills: true } }); }
  async updateProfile(userId: number, dto: ProfileDto) { await this.users.update(userId, dto); return this.profile(userId); }
  async favoriteSessions(userId: number) {
    const favorites = await this.favorites.find({ where: { userId }, relations: { session: { trainer: true } }, order: { createdAt: 'DESC' } });
    return favorites.map((favorite) => favorite.session);
  }
  async addFavorite(sessionId: number, userId: number) {
    if (!(await this.sessions.exists({ where: { id: sessionId } }))) throw new NotFoundException('Session introuvable.');
    const existing = await this.favorites.findOne({ where: { sessionId, userId } });
    return existing ?? this.favorites.save(this.favorites.create({ sessionId, userId }));
  }
  async removeFavorite(sessionId: number, userId: number) {
    await this.favorites.delete({ sessionId, userId });
    return { sessionId, status: 'removed' };
  }
  async addFeedback(sessionId: number, userId: number, dto: FeedbackDto) {
    const session = await this.sessions.findOne({ where: { id: sessionId } });
    if (!session) throw new NotFoundException('Session introuvable');
    if (new Date(session.endDate) > new Date()) throw new BadRequestException('Les avis sont ouverts après la session.');
    if (!(await this.regs.exists({ where: { sessionId, userId, status: 'confirmed' } }))) throw new ForbiddenException('Réservé aux personnes inscrites.');
    const current = await this.feedback.findOne({ where: { sessionId, userId } });
    return this.feedback.save(this.feedback.create({ ...current, sessionId, userId, ...dto }));
  }
  async feedbackForSession(sessionId: number) {
    const rows = await this.feedback.find({ where: { sessionId }, relations: { user: true }, order: { createdAt: 'DESC' } });
    return { average: rows.length ? Math.round(rows.reduce((sum, r) => sum + r.rating, 0) / rows.length * 10) / 10 : 0, count: rows.length, items: rows.map((r) => ({ rating: r.rating, comment: r.comment, createdAt: r.createdAt, name: r.user.name })) };
  }
  async createPath(dto: PathDto) {
    const path = await this.paths.save(this.paths.create({ title: dto.title, description: dto.description ?? '' }));
    await this.pathSessions.save(dto.sessionIds.map((sessionId, position) => this.pathSessions.create({ pathId: path.id, sessionId, position })));
    return this.paths.findOne({ where: { id: path.id }, relations: { sessions: { session: { trainer: true } } } });
  }
  listPaths() { return this.paths.find({ relations: { sessions: { session: { trainer: true } } }, order: { id: 'DESC' } }); }
  myNotifications(userId: number) { return this.notifications.find({ where: { userId }, order: { createdAt: 'DESC' }, take: 30 }); }
  async markRead(id: number, userId: number) {
    const item = await this.notifications.findOne({ where: { id } });
    if (!item) throw new NotFoundException('Notification introuvable');
    if (item.userId !== userId) throw new ForbiddenException();
    item.isRead = true; return this.notifications.save(item);
  }
  async checkIn(code: string) {
    const registration = await this.regs.findOne({ where: { checkInCode: code, status: 'confirmed' } });
    if (!registration) throw new NotFoundException('Code de présence invalide.');
    registration.attendance = 'present'; return this.regs.save(registration);
  }
  async setAttendance(id: number, attendance: 'present' | 'absent' | 'pending') {
    if (!['present', 'absent', 'pending'].includes(attendance)) throw new BadRequestException('Statut de présence invalide.');
    const registration = await this.regs.findOne({ where: { id } });
    if (!registration) throw new NotFoundException('Inscription introuvable.');
    registration.attendance = attendance; return this.regs.save(registration);
  }
}

@ApiTags('Community')
@Controller()
class CommunityController {
  constructor(private service: CommunityService) {}
  @Get('profile/me') @UseGuards(JwtAuthGuard) @Doc('Mon profil', 'Profil participant et centres d’intérêt.', [200, 401], true)
  profile(@CurrentUser() user: AuthUser) { return this.service.profile(user.id); }
  @Patch('profile/me') @UseGuards(JwtAuthGuard) @Doc('Modifier mon profil', 'Met à jour nom, compétences et centres d’intérêt.', [200, 401], true)
  updateProfile(@CurrentUser() user: AuthUser, @Body() dto: ProfileDto) { return this.service.updateProfile(user.id, dto); }
  @Get('favorites/me') @UseGuards(JwtAuthGuard) @Doc('Mes favoris', 'Sessions enregistrées par le participant.', [200, 401], true)
  favorites(@CurrentUser() user: AuthUser) { return this.service.favoriteSessions(user.id); }
  @Post('sessions/:id/favorite') @UseGuards(JwtAuthGuard) @Doc('Ajouter aux favoris', 'Enregistre une session dans les favoris.', [201, 401, 404], true)
  addFavorite(@Param('id', ParseIntPipe) id: number, @CurrentUser() user: AuthUser) { return this.service.addFavorite(id, user.id); }
  @Delete('favorites/:sessionId') @UseGuards(JwtAuthGuard) @Doc('Retirer des favoris', 'Supprime une session des favoris.', [200, 401], true)
  removeFavorite(@Param('sessionId', ParseIntPipe) id: number, @CurrentUser() user: AuthUser) { return this.service.removeFavorite(id, user.id); }
  @Get('sessions/:id/feedback') @Doc('Avis d’une session', 'Notes et commentaires publics.', [200, 404])
  feedback(@Param('id', ParseIntPipe) id: number) { return this.service.feedbackForSession(id); }
  @Post('sessions/:id/feedback') @UseGuards(JwtAuthGuard) @Doc('Donner un avis', 'Réservé aux inscrits après la session.', [201, 400, 401, 403], true)
  addFeedback(@Param('id', ParseIntPipe) id: number, @CurrentUser() user: AuthUser, @Body() dto: FeedbackDto) { return this.service.addFeedback(id, user.id, dto); }
  @Get('paths') @Doc('Parcours GDG', 'Parcours et sessions associées.', [200])
  paths() { return this.service.listPaths(); }
  @Post('paths') @UseGuards(JwtAuthGuard, RolesGuard) @Roles('admin') @Doc('Créer un parcours', 'Admin uniquement.', [201, 401, 403], true)
  createPath(@Body() dto: PathDto) { return this.service.createPath(dto); }
  @Get('notifications/me') @UseGuards(JwtAuthGuard) @Doc('Mes notifications', 'Notifications récentes du participant.', [200, 401], true)
  notifications(@CurrentUser() user: AuthUser) { return this.service.myNotifications(user.id); }
  @Patch('notifications/:id/read') @UseGuards(JwtAuthGuard) @Doc('Lire une notification', 'Marque la notification comme lue.', [200, 401, 403, 404], true)
  markRead(@Param('id', ParseIntPipe) id: number, @CurrentUser() user: AuthUser) { return this.service.markRead(id, user.id); }
  @Patch('attendance/:code') @UseGuards(JwtAuthGuard, RolesGuard) @Roles('admin') @Doc('Scanner le QR de présence', 'Admin uniquement.', [200, 401, 403, 404], true)
  checkIn(@Param('code') code: string) { return this.service.checkIn(code); }
  @Patch('registrations/:id/attendance') @UseGuards(JwtAuthGuard, RolesGuard) @Roles('admin') @Doc('Marquer présent ou absent', 'Admin uniquement.', [200, 401, 403, 404], true)
  setAttendance(@Param('id', ParseIntPipe) id: number, @Body('attendance') attendance: 'present' | 'absent' | 'pending') { return this.service.setAttendance(id, attendance); }
}

export { CommunityController, CommunityService };
