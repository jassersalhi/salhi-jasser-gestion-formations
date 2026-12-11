import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { API_URL } from './api';
import { AuthService } from './auth.service';
import { NotificationService } from './notification.service';

/** Bonus : ajoute le jeton JWT à chaque requête vers l'API */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const token = inject(AuthService).token();
  return next(token && req.url.startsWith(API_URL) ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req);
};

/** Bonus : gestion centralisée des erreurs HTTP (notification + déconnexion si 401) */
export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const notif = inject(NotificationService);
  const auth = inject(AuthService);
  return next(req).pipe(
    catchError((e: HttpErrorResponse) => {
      let msg: string;
      if (e.status === 0) msg = 'Serveur injoignable. Vérifiez que l’API est démarrée.';
      else if (e.status === 401 && !req.url.includes('/auth/')) { msg = 'Session expirée, veuillez vous reconnecter.'; auth.logout(); }
      else if (e.status === 403) msg = 'Accès interdit.';
      else {
        const m = e.error?.message;
        msg = Array.isArray(m) ? m.join(' · ') : m ?? `Erreur ${e.status}`;
      }
      notif.error(msg);
      return throwError(() => e);
    }),
  );
};
