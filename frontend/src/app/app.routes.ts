import { Routes } from '@angular/router';
import { adminGuard, authGuard } from './core/guards';
import { SessionsListComponent } from './pages/sessions-list.component';
import { SessionDetailComponent } from './pages/session-detail.component';
import { LoginComponent, RegisterComponent } from './pages/auth.components';
import { MyRegistrationsComponent } from './pages/my-registrations.component';
import { AdminDashboardComponent } from './pages/admin/admin-dashboard.component';
import { AdminSessionsComponent } from './pages/admin/admin-sessions.component';
import { AdminSessionFormComponent } from './pages/admin/admin-session-form.component';
import { AdminTrainersComponent } from './pages/admin/admin-trainers.component';
import { AdminRegistrationsComponent } from './pages/admin/admin-registrations.component';
import { CalendarComponent } from './pages/calendar.component';
import { ProfileComponent } from './pages/profile.component';
import { LearningPathsComponent } from './pages/learning-paths.component';
import { NotificationsComponent } from './pages/notifications.component';
import { FavoritesComponent } from './pages/favorites.component';
import { HomeComponent } from './pages/home.component';

export const routes: Routes = [
  { path: '', component: HomeComponent },
  { path: 'favorites', component: FavoritesComponent, canActivate: [authGuard] },
  { path: 'sessions', component: SessionsListComponent },
  { path: 'calendar', component: CalendarComponent },
  { path: 'paths', component: LearningPathsComponent },
  { path: 'profile', component: ProfileComponent, canActivate: [authGuard] },
  { path: 'notifications', component: NotificationsComponent, canActivate: [authGuard] },
  { path: 'sessions/:id', component: SessionDetailComponent },
  { path: 'login', component: LoginComponent },
  { path: 'register', component: RegisterComponent },
  { path: 'my-registrations', component: MyRegistrationsComponent, canActivate: [authGuard] },
  {
    path: 'admin', canActivate: [adminGuard], children: [
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
      { path: 'dashboard', component: AdminDashboardComponent },
      { path: 'sessions', component: AdminSessionsComponent },
      { path: 'sessions/new', component: AdminSessionFormComponent },
      { path: 'sessions/:id/edit', component: AdminSessionFormComponent },
      { path: 'sessions/:id/registrations', component: AdminRegistrationsComponent },
      { path: 'trainers', component: AdminTrainersComponent },
    ],
  },
  { path: '**', redirectTo: 'sessions' },
];
