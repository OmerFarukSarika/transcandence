import { CanActivate, ExecutionContext, Injectable, ForbiddenException, Inject, forwardRef } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Request } from 'express';
import { ConfigService } from '@nestjs/config';
import { UsersService } from '../../users/users.service';

@Injectable()
export class OptionalAuthGuard implements CanActivate {
    constructor(
        private jwtService: JwtService,
        private configService: ConfigService,
        @Inject(forwardRef(() => UsersService))
        private usersService: UsersService 
    ) {}

    async canActivate(context: ExecutionContext): Promise<boolean> {
        const request = context.switchToHttp().getRequest();
        const token = this.extractTokenFromHeader(request);

        if (!token) {
            request['user'] = null;
            return true;
        }

        try {
            const payload = await this.jwtService.verifyAsync(token, {
                secret: this.configService.get<string>('JWT_SECRET'),
            });

            // 🚨 GÜVENLİK YAMASI 1: Erişim token'ı değilse direkt ziyaretçi say
            if (payload.tokenType !== 'ACCESS') {
                request['user'] = null;
                return true;
            }

            const userId = payload.sub || payload.id;
            
            // Veritabanından GBT kontrolü
            const user = await this.usersService.findOne(userId);
            
            if (!user) {
                request['user'] = null; 
            }
            // 🚨 GÜVENLİK YAMASI 2: Versiyon uyumsuzsa token ölmüştür, ziyaretçi say
            else if (payload.token_version !== user.token_version) {
                request['user'] = null;
            }
            else if (user.is_banned) {
                throw new ForbiddenException({ 
                    statusCode: 403, 
                    message: 'BANNED', 
                    nickname: user.nickname,
                    reason: user.ban_reason || 'Sistem kuralları ihlali sebebiyle uzaklaştırıldınız.' 
                });
            }
            else {
                request['user'] = payload;
            }
        }
        catch (error) {
            if (error instanceof ForbiddenException) throw error;
            
            request['user'] = null;
        }

        return true;
    }

    private extractTokenFromHeader(request: Request): string | undefined {
        const [type, token] = request.headers.authorization?.split(' ') ?? [];
        return type === 'Bearer' ? token : undefined;
    }
}