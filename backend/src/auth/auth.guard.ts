import { CanActivate, ExecutionContext, Injectable, UnauthorizedException, ForbiddenException } from '@nestjs/common';
import { JwtService } from "@nestjs/jwt";
import { Request } from 'express';
import { UsersService } from '../users/users.service';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class AuthGuard implements CanActivate {
    constructor(
        private jwtService: JwtService,
        private usersService: UsersService,
        private configService: ConfigService
    ) {}

    async canActivate(context: ExecutionContext): Promise<boolean> {
        const request = context.switchToHttp().getRequest();
        const token = this.extractTokenFromHeader(request);

        if (!token) throw new UnauthorizedException('Bilekliğin yok, bu odaya giremezsin!');

        let payload;
        try {
            payload = await this.jwtService.verifyAsync(token, {
                secret: this.configService.get<string>('JWT_SECRET'), 
            });
        }
        catch {
            throw new UnauthorizedException('Bileklik sahte ya da süresi dolmuş!');
        }

        // 🚨 GÜVENLİK YAMASI 1: Bu gerçekten bir ACCESS token mı?
        if (payload.tokenType !== 'ACCESS') {
            throw new UnauthorizedException('Bu işlemi yapmak için geçerli bir kalıcı erişim bilekliği (ACCESS token) gerekiyor!');
        }

        try {
            const user = await this.usersService.findOne(payload.sub); 
            
            if (!user) {
                throw new UnauthorizedException('Bu hesap sistemden silinmiş, token geçersiz!');
            }

            // 🚨 GÜVENLİK YAMASI 2: Şifre değişmiş mi veya cihazdan çıkış yapılmış mı? (Versiyon Kontrolü)
            if (payload.token_version !== user.token_version) {
                throw new UnauthorizedException('Oturumunuzun süresi dolmuş veya şifreniz değiştirilmiş. Lütfen tekrar giriş yapın.');
            }

            // 🚨 GÜVENLİK YAMASI 3: Daha Kesin Ban / Appeal (İtiraz) veya Logout Kontrolü
            const isAppealRoute = request.url.includes('/users/appeal') || (request.path && request.path.includes('/users/appeal'));
            const isLogoutRoute = request.url.includes('/auth/logout') || (request.path && request.path.includes('/auth/logout'));

            if (user.is_banned && !isAppealRoute && !isLogoutRoute) {
                throw new ForbiddenException({ 
                    statusCode: 403, 
                    message: 'BANNED', 
                    nickname: user.nickname,
                    reason: user.ban_reason || 'Sistem kuralları ihlali.' 
                });
            }

            if (payload.isTwoFactorPending) {
                throw new UnauthorizedException('Hesabınızda 2FA aktif. Lütfen önce 6 haneli kodunuzu doğrulayın!');
            }

            payload.role = user.role;
        }
        catch (error) {
            if (error instanceof ForbiddenException || error instanceof UnauthorizedException){
                throw error;
            }
            throw new UnauthorizedException('Bu hesap sistemden silinmiş veya erişim reddedildi!');
        }

        request['user'] = payload;
        return true;
    }

    private extractTokenFromHeader(request: Request): string | undefined {
        const [type, token] = request.headers.authorization?.split(' ') ?? [];
        return type === 'Bearer' ? token : undefined;
    }
}