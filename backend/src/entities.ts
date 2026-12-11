import { Column, CreateDateColumn, Entity, JoinColumn, ManyToOne, OneToMany, PrimaryGeneratedColumn, Unique } from 'typeorm';

export type Role = 'participant' | 'admin';
export type SessionStatus = 'open' | 'full' | 'cancelled';
export type RegistrationStatus = 'confirmed' | 'cancelled';

@Entity('users')
export class User {
  @PrimaryGeneratedColumn() id: number;
  @Column() name: string;
  @Column({ unique: true }) email: string;
  @Column() passwordHash: string;
  @Column({ type: 'varchar', default: 'participant' }) role: Role;
  @Column({ type: 'text', default: '' }) interests: string;
  @Column({ type: 'text', default: '' }) skills: string;
  @OneToMany(() => Registration, (r) => r.user) registrations: Registration[];
}

@Entity('trainers')
export class Trainer {
  @PrimaryGeneratedColumn() id: number;
  @Column() name: string;
  @Column() email: string;
  @Column() specialty: string;
  @Column({ type: 'text', default: '' }) bio: string;
  @OneToMany(() => Session, (s) => s.trainer) sessions: Session[];
}

@Entity('sessions')
export class Session {
  @PrimaryGeneratedColumn() id: number;
  @Column() title: string;
  @Column({ type: 'text' }) description: string;
  @Column() category: string;
  @Column({ type: 'timestamptz' }) startDate: Date;
  @Column({ type: 'timestamptz' }) endDate: Date;
  @Column() location: string;
  @Column({ type: 'varchar', default: 'beginner' }) level: string;
  @Column({ type: 'varchar', default: 'in-person' }) format: string;
  @Column({ type: 'text', nullable: true }) meetingUrl: string | null;
  @Column({ type: 'text', default: '' }) resources: string;
  @Column({ type: 'text', default: '' }) gallery: string;
  @Column({ type: 'int' }) capacity: number;
  @Column({ type: 'varchar', default: 'open' }) status: SessionStatus;
  @Column() trainerId: number;
  @ManyToOne(() => Trainer, (t) => t.sessions, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'trainerId' })
  trainer: Trainer;
  @OneToMany(() => Registration, (r) => r.session) registrations: Registration[];
}

@Entity('registrations')
export class Registration {
  @PrimaryGeneratedColumn() id: number;
  @Column() sessionId: number;
  @Column() userId: number;
  @Column({ type: 'varchar', default: 'confirmed' }) status: RegistrationStatus;
  @Column({ type: 'varchar', default: 'pending' }) attendance: 'pending' | 'present' | 'absent';
  @Column({ type: 'varchar', nullable: true, unique: true }) checkInCode: string | null;
  @CreateDateColumn({ type: 'timestamptz' }) registeredAt: Date;
  @ManyToOne(() => Session, (s) => s.registrations, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'sessionId' })
  session: Session;
  @ManyToOne(() => User, (u) => u.registrations, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'userId' })
  user: User;
}

@Entity('waitlist_entries')
@Unique(['sessionId', 'userId'])
export class WaitlistEntry {
  @PrimaryGeneratedColumn() id: number;
  @Column() sessionId: number;
  @Column() userId: number;
  @CreateDateColumn({ type: 'timestamptz' }) createdAt: Date;
  @ManyToOne(() => Session, { onDelete: 'CASCADE' }) @JoinColumn({ name: 'sessionId' }) session: Session;
  @ManyToOne(() => User, { onDelete: 'CASCADE' }) @JoinColumn({ name: 'userId' }) user: User;
}

@Entity('session_feedback')
@Unique(['sessionId', 'userId'])
export class SessionFeedback {
  @PrimaryGeneratedColumn() id: number;
  @Column() sessionId: number;
  @Column() userId: number;
  @Column({ type: 'int' }) rating: number;
  @Column({ type: 'text', default: '' }) comment: string;
  @CreateDateColumn({ type: 'timestamptz' }) createdAt: Date;
  @ManyToOne(() => Session, { onDelete: 'CASCADE' }) @JoinColumn({ name: 'sessionId' }) session: Session;
  @ManyToOne(() => User, { onDelete: 'CASCADE' }) @JoinColumn({ name: 'userId' }) user: User;
}

@Entity('learning_paths')
export class LearningPath {
  @PrimaryGeneratedColumn() id: number;
  @Column() title: string;
  @Column({ type: 'text', default: '' }) description: string;
  @OneToMany(() => LearningPathSession, (item) => item.path, { cascade: true }) sessions: LearningPathSession[];
}

@Entity('learning_path_sessions')
@Unique(['pathId', 'sessionId'])
export class LearningPathSession {
  @PrimaryGeneratedColumn() id: number;
  @Column() pathId: number;
  @Column() sessionId: number;
  @Column({ type: 'int', default: 0 }) position: number;
  @ManyToOne(() => LearningPath, (path) => path.sessions, { onDelete: 'CASCADE' }) @JoinColumn({ name: 'pathId' }) path: LearningPath;
  @ManyToOne(() => Session, { onDelete: 'CASCADE' }) @JoinColumn({ name: 'sessionId' }) session: Session;
}

@Entity('user_notifications')
export class UserNotification {
  @PrimaryGeneratedColumn() id: number;
  @Column() userId: number;
  @Column({ type: 'int', nullable: true }) sessionId: number | null;
  @Column() type: string;
  @Column({ type: 'text' }) message: string;
  @Column({ type: 'boolean', default: false }) isRead: boolean;
  @CreateDateColumn({ type: 'timestamptz' }) createdAt: Date;
  @ManyToOne(() => User, { onDelete: 'CASCADE' }) @JoinColumn({ name: 'userId' }) user: User;
}

@Entity('session_favorites')
@Unique(['userId', 'sessionId'])
export class SessionFavorite {
  @PrimaryGeneratedColumn() id: number;
  @Column() userId: number;
  @Column() sessionId: number;
  @CreateDateColumn({ type: 'timestamptz' }) createdAt: Date;
  @ManyToOne(() => User, { onDelete: 'CASCADE' }) @JoinColumn({ name: 'userId' }) user: User;
  @ManyToOne(() => Session, { onDelete: 'CASCADE' }) @JoinColumn({ name: 'sessionId' }) session: Session;
}
