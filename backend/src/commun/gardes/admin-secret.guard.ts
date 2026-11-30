import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AuthGuard } from '@nestjs/passport';
import { timingSafeEqual } from 'crypto';

// Réutilise la stratégie 'jwt' déclarée dans le module Identité & accès (JwtStrategy).
const GardeJwt = AuthGuard('jwt');

/**
 * Protège les endpoints d'administration. Deux façons d'y accéder :
 *
 * 1. (recommandé) Un compte admin connecté : en-tête `Authorization: Bearer <accessToken>`
 *    obtenu via POST /auth/login, pour un utilisateur de rôle « admin »
 *    (cahier de conception, module 1, cas 1.5). Un membre connecté reçoit 403.
 * 2. (transitoire) Le secret partagé `x-admin-secret` = ADMIN_SECRET, conservé
 *    pour ne pas casser les intégrations existantes. À retirer une fois le
 *    frontend admin passé au jeton.
 *
 * Le nom de la classe est conservé pour ne modifier aucun contrôleur appelant.
 */
@Injectable()
export class AdminSecretGuard implements CanActivate {
  constructor(private readonly config: ConfigService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();

    const recu: string | undefined = request.headers['x-admin-secret'];
    if (recu) {
      const attendu = this.config.get<string>('admin.secret')!;
      if (!this.sontEgaux(recu, attendu)) {
        throw new UnauthorizedException('Secret admin invalide');
      }
      return true;
    }

    if (request.headers['authorization']) {
      // Lève 401 si le jeton est absent, invalide ou expiré ; remplit request.user sinon.
      await new GardeJwt().canActivate(context);
      if (request.user?.role === 'admin') {
        return true;
      }
      throw new ForbiddenException('Réservé aux administrateurs');
    }

    throw new UnauthorizedException('Authentification admin requise');
  }

  private sontEgaux(a: string, b: string): boolean {
    const bufA = Buffer.from(a);
    const bufB = Buffer.from(b);
    if (bufA.length !== bufB.length) {
      return false;
    }
    return timingSafeEqual(bufA, bufB);
  }
}
