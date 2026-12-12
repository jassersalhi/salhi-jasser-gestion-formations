import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { randomUUID } from 'crypto';
import * as bcrypt from 'bcryptjs';
import { DataSource } from 'typeorm';
import { LearningPath, LearningPathSession, Registration, Session, SessionFavorite, SessionFeedback, Trainer, User } from './entities';

/** Comptes et contenu de démonstration, ajoutés de façon idempotente au démarrage. */
@Injectable()
export class SeedService implements OnApplicationBootstrap {
  constructor(private ds: DataSource) {}

  async onApplicationBootstrap() {
    if (await this.ds.getRepository(User).count()) {
      await this.seedAdditionalDemoData();
      await this.seedDemoPath();
      return;
    }
    const hash = (p: string) => bcrypt.hash(p, 10);
    await this.ds.getRepository(User).save([
      { name: 'Administrateur', email: process.env.ADMIN_EMAIL || 'admin@formaclub.tn', passwordHash: await hash(process.env.ADMIN_PASSWORD || 'Admin123!'), role: 'admin' },
      { name: 'Étudiant Démo', email: 'etudiant@formaclub.tn', passwordHash: await hash('Etudiant123!'), role: 'participant', interests: 'Développement web, intelligence artificielle', skills: 'JavaScript, bases de Python' },
    ]);
    const trainers = await this.ds.getRepository(Trainer).save([
      { name: 'Ahmed Trabelsi', email: 'ahmed@club.tn', specialty: 'Angular & Web', bio: 'Ingénieur full-stack, passionné par Angular.' },
      { name: 'Sarra Ben Ali', email: 'sarra@club.tn', specialty: 'Docker & DevOps', bio: 'Ingénieure DevOps, formatrice en conteneurisation.' },
      { name: 'Yassine Mejri', email: 'yassine@club.tn', specialty: 'Data & IA', bio: 'Data scientist et mentor de hackathons.' },
    ]);
    const day = 24 * 3600 * 1000, now = Date.now();
    const mk = (title: string, category: string, d: number, hours: number, capacity: number, t: number, location: string, description: string) => ({
      title, category, description, location, capacity, trainerId: trainers[t].id, status: 'open' as const,
      startDate: new Date(now + d * day), endDate: new Date(now + d * day + hours * 3600 * 1000),
    });
    await this.ds.getRepository(Session).save([
      mk('Atelier Angular Signals', 'Web', 5, 3, 30, 0, 'Salle B12', 'Découvrez les Signals, computed et le nouveau contrôle de flux @if / @for.'),
      mk('Bootcamp Docker en 1 jour', 'DevOps', 9, 6, 20, 1, 'Labo Info 3', 'Dockerfile multi-étapes, docker compose et bonnes pratiques.'),
      mk('Introduction au Machine Learning', 'Data', 12, 3, 2, 2, 'Amphi A', 'Les bases du ML avec Python. Places très limitées !'),
      mk('Talk : Carrière dans le Cloud', 'Talk', 16, 2, 100, 1, 'Amphi B', 'Retour d’expérience et conseils pour démarrer dans le cloud.'),
      mk('Workshop API REST & Swagger', 'Web', 20, 4, 25, 0, 'Salle B12', 'Concevoir et documenter une API REST avec OpenAPI.'),
      mk('Hackathon IA (48h)', 'Data', 30, 48, 40, 2, 'Campus', 'Deux jours pour construire un prototype d’IA en équipe.'),
    ]);
    await this.seedAdditionalDemoData();
    await this.seedDemoPath();
    new Logger('Seed').log('Base initialisée : admin@formaclub.tn / Admin123! — etudiant@formaclub.tn / Etudiant123!');
  }

  /** Complète aussi les bases déjà initialisées, sans recréer les mêmes exemples. */
  private async seedAdditionalDemoData() {
    const users = this.ds.getRepository(User);
    let participant = await users.findOne({ where: { email: 'etudiant@formaclub.tn' } });
    if (!participant) {
      participant = await users.save(users.create({
        name: 'Étudiant Démo', email: 'etudiant@formaclub.tn', passwordHash: await bcrypt.hash('Etudiant123!', 10), role: 'participant',
        interests: 'Développement web, intelligence artificielle', skills: 'JavaScript, bases de Python',
      }));
    }

    const trainerRepo = this.ds.getRepository(Trainer);
    const trainer = await trainerRepo.findOne({ where: { email: 'ahmed@club.tn' } })
      ?? await trainerRepo.save(trainerRepo.create({
        name: 'Ahmed Trabelsi', email: 'ahmed@club.tn', specialty: 'Angular & Web',
        bio: 'Ingénieur full-stack, passionné par Angular.',
      }));

    const sessionRepo = this.ds.getRepository(Session);
    const now = Date.now();
    const day = 24 * 60 * 60 * 1000;
    const examples = [
      { title: 'Git & GitHub : travailler en équipe', category: 'Web', offset: 3, hours: 2, capacity: 24, description: 'Branches, pull requests et résolution de conflits dans un projet collaboratif.' },
      { title: 'UI/UX : prototyper une idée', category: 'Design', offset: 7, hours: 3, capacity: 20, description: 'Passez du besoin utilisateur à un prototype interactif et testable.' },
      { title: 'Construire sa première API avec NestJS', category: 'Backend', offset: 11, hours: 3, capacity: 18, description: 'Créez une API structurée avec contrôleurs, services et validation.' },
      { title: 'Découverte de la cybersécurité', category: 'Sécurité', offset: 15, hours: 2, capacity: 30, description: 'Comprendre les risques courants et adopter les bons réflexes de sécurité.' },
      { title: 'Portfolio développeur : de zéro à publié', category: 'Carrière', offset: 19, hours: 2, capacity: 25, description: 'Préparez un portfolio clair et publiez votre premier projet.' },
      { title: 'Data visualisation avec Python', category: 'Data', offset: 24, hours: 3, capacity: 16, description: 'Transformez un jeu de données en graphiques lisibles avec Python.' },
      { title: 'Retour sur le dernier hackathon', category: 'Communauté', offset: -10, hours: 2, capacity: 40, description: 'Retrouvez les projets présentés par les équipes et leurs retours d’expérience.' },
    ];

    for (const item of examples) {
      let session = await sessionRepo.findOne({ where: { title: item.title } });
      if (!session) {
        const startDate = new Date(now + item.offset * day);
        session = await sessionRepo.save(sessionRepo.create({
          title: item.title, category: item.category, description: item.description,
          location: 'Campus · Salle B12', capacity: item.capacity, trainerId: trainer.id,
          status: 'open', level: 'beginner', format: 'in-person',
          startDate, endDate: new Date(startDate.getTime() + item.hours * 60 * 60 * 1000),
        }));
      }

      // Give the demo account an upcoming QR code and a completed session with feedback.
      const registrationRepo = this.ds.getRepository(Registration);
      const registration = await registrationRepo.findOne({ where: { sessionId: session.id, userId: participant.id } });
      if (!registration && (item.offset === 3 || item.offset === -10)) {
        await registrationRepo.save(registrationRepo.create({
          sessionId: session.id, userId: participant.id, status: 'confirmed',
          attendance: item.offset < 0 ? 'present' : 'pending', checkInCode: randomUUID(),
        }));
      }
      if (item.offset < 0) {
        const favoriteRepo = this.ds.getRepository(SessionFavorite);
        if (!(await favoriteRepo.findOne({ where: { userId: participant.id, sessionId: session.id } })))
          await favoriteRepo.save(favoriteRepo.create({ userId: participant.id, sessionId: session.id }));
        const feedbackRepo = this.ds.getRepository(SessionFeedback);
        if (!(await feedbackRepo.findOne({ where: { userId: participant.id, sessionId: session.id } })))
          await feedbackRepo.save(feedbackRepo.create({ userId: participant.id, sessionId: session.id, rating: 5, comment: 'Une session conviviale et très pratique. Hâte de participer à la prochaine !' }));
      }
    }
  }

  private async seedDemoPath() {
    const pathRepository = this.ds.getRepository(LearningPath);
    const title = 'Parcours découverte du développement web';
    if (await pathRepository.exists({ where: { title } })) return;

    const sessionRepository = this.ds.getRepository(Session);
    const angular = await sessionRepository.findOne({ where: { title: 'Atelier Angular Signals' } });
    const swagger = await sessionRepository.findOne({ where: { title: 'Workshop API REST & Swagger' } });
    if (!angular || !swagger) return;

    const path = await pathRepository.save(pathRepository.create({
      title,
      description: 'Un parcours pratique pour découvrir Angular, puis concevoir et documenter une API REST.',
    }));
    await this.ds.getRepository(LearningPathSession).save([
      { pathId: path.id, sessionId: angular.id, position: 0 },
      { pathId: path.id, sessionId: swagger.id, position: 1 },
    ]);
  }
}
