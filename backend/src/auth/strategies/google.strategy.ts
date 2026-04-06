import { Injectable } from "@nestjs/common";
import { PassportStrategy } from "@nestjs/passport";
import { Strategy, VerifyCallback } from "passport-google-oauth20";
import { ConfigService } from "@nestjs/config";

@Injectable()
export class GoogleStrategy extends PassportStrategy(Strategy, 'google') {
  constructor(private configService: ConfigService) {
    const backendUrl = configService.get<string>('BACKEND_URL') || 'http://localhost:3000';

    super({
      clientID: configService.getOrThrow<string>('GOOGLE_CLIENT_ID'),
      clientSecret: configService.getOrThrow<string>('GOOGLE_CLIENT_SECRET'),
      callbackURL: `${backendUrl}/auth/google/callback`,
      scope: ['email', 'profile'],
    });
  }

    async validate(accessToken: string, refreshToken: string, profile: any, done: VerifyCallback): Promise<any>{
        const { name, emails, photos } = profile;
        const fullName = `${name?.givenName || ''} ${name?.familyName || ''}`.trim();

        const user = {
            email: emails?.[0]?.value,
            username: fullName || emails?.[0]?.value.split('@')[0], 
            avatar_url: photos?.[0]?.value || null,
            provider: 'google',
            provider_id: profile.id, 
            accessToken,
        };

        done(null, user);
    }
}