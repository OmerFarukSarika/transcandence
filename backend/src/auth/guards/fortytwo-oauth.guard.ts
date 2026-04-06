import { Injectable, ExecutionContext, UnauthorizedException, Logger } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

@Injectable()
export class FortyTwoOAuthGuard extends AuthGuard('42') { 
    private readonly logger = new Logger(FortyTwoOAuthGuard.name);

    handleRequest(err: any, user: any, info: any, context: ExecutionContext, status?: any) {
        if (err || !user) {
            this.logger.error('FortyTwo OAuth Error:', { err, info });
            throw new UnauthorizedException('42 Intra giriş işlemi geçersiz veya sayfa yenilendi. Lütfen baştan giriş yapın.');
        }
        
        return user;
    }
}