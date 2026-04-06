import { Injectable, CanActivate, ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { UsersService } from '../../users/users.service';

@Injectable()
export class ApiKeyGuard implements CanActivate {
  constructor(private usersService: UsersService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const apiKey = request.headers['x-api-key'];

    if (!apiKey) {
      throw new UnauthorizedException('API Key eksik! Lütfen istek başlığına (header) "x-api-key" ekleyin.');
    }

    const user = await this.usersService.findByApiKey(apiKey);
    if (!user) {
      throw new UnauthorizedException('Geçersiz API Key!');
    }

    if (user.is_banned) {
      throw new UnauthorizedException('Hesabınız banlı olduğu için API kullanamazsınız.');
    }

    request['user'] = user; // İşlemi yapan kullanıcıyı sisteme tanıtıyoruz
    return true;
  }
}