export type Role = 'participant' | 'admin';
export type SessionStatus = 'open' | 'full' | 'cancelled';

export interface User { id: number; name: string; email: string; role: Role; interests?: string; skills?: string }
export interface AuthResponse { token: string; user: User }
export interface Trainer { id: number; name: string; email: string; specialty: string; bio: string }
export type TrainerInput = Omit<Trainer, 'id'>;

export interface Session {
  id: number; title: string; description: string; category: string; startDate: string; endDate: string;
  location: string; capacity: number; status: SessionStatus; trainerId: number; trainer?: Trainer;
  level?: string; format?: string; meetingUrl?: string; resources?: string; gallery?: string;
  registeredCount: number; seatsLeft: number;
}
export interface SessionInput {
  title: string; description: string; category: string; startDate: string; endDate: string;
  location: string; capacity: number; trainerId: number;
  level?: string; format?: string; meetingUrl?: string; resources?: string; gallery?: string;
}
export interface Registration {
  id: number; sessionId: number; userId: number; status: 'confirmed' | 'cancelled'; attendance?: 'pending' | 'present' | 'absent'; checkInCode?: string; registeredAt: string;
  session?: Session; user?: Pick<User, 'id' | 'name' | 'email'>;
}
export interface WaitlistEntry { id: number; sessionId: number; userId: number; createdAt: string; session: Session }
export interface FeedbackSummary { average: number; count: number; items: { rating: number; comment: string; createdAt: string; name: string }[] }
export interface LearningPath { id: number; title: string; description: string; sessions: { id: number; sessionId: number; position: number; session: Session }[] }
export interface UserNotification { id: number; sessionId: number | null; type: string; message: string; isRead: boolean; createdAt: string }
export interface DashboardStats {
  totalSessions: number; activeSessions: number; fullSessions: number; totalRegistrations: number; fillRate: number; upcoming: Session[];
  attendanceRate: number; topCategories: { category: string; registrations: number }[]; monthlyRegistrations: { month: string; count: number }[];
}
