import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import * as bcrypt from 'bcryptjs';
import { DataSource } from 'typeorm';
import { LearningPath, LearningPathSession, Session, Trainer, User } from './entities';

/** Données de démonstration, insérées uniquement si la base est vide. */
@Injectable()
export class SeedService implements OnApplicationBootstrap {
  constructor(private ds: DataSource) {}

  async onApplicationBootstrap() {
    if (await this.ds.getRepository(User).count()) {
      await this.seedDemoPath();
      return;
    }
    const hash = (p: string) => bcrypt.hash(p, 10);
    await this.ds.getRepository(User).save([
      { name: 'Administrateur', email: process.env.ADMIN_EMAIL || 'admin@formaclub.tn', passwordHash: await hash(process.env.ADMIN_PASSWORD || 'Admin123!'), role: 'admin' },
      { name: 'Étudiant Démo', email: 'etudiant@formaclub.tn', passwordHash: await hash('Etudiant123!'), role: 'participant' },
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
    await this.seedDemoPath();
    new Logger('Seed').log('Base initialisée : admin@formaclub.tn / Admin123! — etudiant@formaclub.tn / Etudiant123!');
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
