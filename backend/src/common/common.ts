import {
  applyDecorators, CanActivate, createParamDecorator, ExecutionContext, ForbiddenException,
  Injectable, SetMetadata, UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { ApiBearerAuth, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { Role } from '../entities';

export interface AuthUser { id: number; email: string; name: string; role: Role }

/** Vérifie le jeton JWT (Authorization: Bearer ...) et place l'utilisateur dans req.user */
@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(private jwt: JwtService) {}
  canActivate(ctx: ExecutionContext): boolean {
    const req = ctx.switchToHttp().getRequest();
    const [type, token] = (req.headers.authorization ?? '').split(' ');
    if (type !== 'Bearer' || !token) throw new UnauthorizedException('Jeton manquant');
    try {
      const p = this.jwt.verify(token);
      req.user = { id: p.sub, email: p.email, name: p.name, role: p.role } as AuthUser;
      return true;
    } catch {
      throw new UnauthorizedException('Jeton invalide ou expiré');
    }
  }
}

export const Roles = (...roles: Role[]) => SetMetadata('roles', roles);

/** RG5 : réserve une route aux rôles indiqués via @Roles() */
@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private reflector: Reflector) {}
  canActivate(ctx: ExecutionContext): boolean {
    const roles = this.reflector.getAllAndOverride<Role[]>('roles', [ctx.getHandler(), ctx.getClass()]);
    if (!roles) return true;
    const user = ctx.switchToHttp().getRequest().user as AuthUser;
    if (!user || !roles.includes(user.role)) throw new ForbiddenException('Accès réservé aux administrateurs');
    return true;
  }
}

export const CurrentUser = createParamDecorator(
  (_: unknown, ctx: ExecutionContext) => ctx.switchToHttp().getRequest().user as AuthUser,
);

const DESCRIPTIONS: Record<number, string> = {
  200: 'Succès', 201: 'Ressource créée', 204: 'Supprimé', 400: 'Données invalides',
  401: 'Non authentifié', 403: 'Accès interdit', 404: 'Ressource introuvable', 409: 'Conflit (règle de gestion)',
};

/** Documentation Swagger standard : résumé, description, codes de réponse, authentification */
export function Doc(summary: string, description: string, codes: number[], auth = false) {
  return applyDecorators(
    ApiOperation({ summary, description }),
    ...codes.map((status) => ApiResponse({ status, description: DESCRIPTIONS[status] })),
    ...(auth ? [ApiBearerAuth()] : []),
  );
}
