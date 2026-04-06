import { Injectable, UnauthorizedException, Logger } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { Strategy } from 'passport-42';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class FortyTwoStrategy extends PassportStrategy(Strategy, '42') {
  private readonly logger = new Logger(FortyTwoStrategy.name);

  constructor(private configService: ConfigService) {
    const backendUrl = configService.get<string>('BACKEND_URL') || 'http://localhost:3000';

    super({
      clientID: configService.getOrThrow<string>('FORTYTWO_CLIENT_ID'),
      clientSecret: configService.getOrThrow<string>('FORTYTWO_CLIENT_SECRET'),
      callbackURL: `${backendUrl}/auth/42/callback`,
    });
  }

  async validate(accessToken: string, refreshToken: string, profile: any) {
    try {
      const email = (profile.emails && profile.emails.length > 0) 
        ? profile.emails[0].value 
        : `${profile.username}@student.42.fr`;

      const avatar_url = profile._json?.image?.link || profile._json?.image?.versions?.medium || null;

      return {
        email: email,
        username: profile.username,
        nickname: profile.username.toLowerCase(),
        avatar_url: avatar_url,
        provider: '42',
        provider_id: String(profile.id),
      };
    } catch (error) {
      this.logger.error('42 Intra Validate Hatası:', error);
      throw new UnauthorizedException('42 profil bilgileri işlenirken bir sorun oluştu.');
    }
  }
}