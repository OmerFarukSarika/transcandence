import { Injectable, CanActivate, ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ROLES_KEY } from '../decorators/roles.decorator';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<string[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    
    // Eğer rotada herhangi bir rol kısıtlaması yoksa direkt içeri al
    if (!requiredRoles) {
      return true;
    }

    // AuthGuard'dan geçen kullanıcının bilgilerini al
    const { user } = context.switchToHttp().getRequest();

    // Kullanıcının rolü, istenen rollerin içinde var mı kontrol et
    if (requiredRoles.includes(user.role)) {
      return true;
    }

    throw new ForbiddenException('Bu alana girmek için Admin yetkiniz bulunmuyor!');
  }
}