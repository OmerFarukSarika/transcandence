import { Injectable, UnauthorizedException, BadRequestException } from "@nestjs/common";
import { UsersService } from "../users/users.service";
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { authenticator } from 'otplib';
import { toDataURL } from 'qrcode';
import { CompleteOAuthDto } from './dto/complete-oauth.dto';
import { downloadExternalImage } from '../utils/file-helpers';
import { MailerService } from '@nestjs-modules/mailer';
import * as crypto from 'crypto';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class AuthService {
    constructor(
        private usersService: UsersService,
        private jwtService: JwtService,
        private mailerService: MailerService,
        private configService: ConfigService
    ) { }

    async login(identifier: string, pass: string) {
        const user = await this.usersService.findByIdentifier(identifier);
        if (!user || !user.password) {
            throw new UnauthorizedException('Takma ad/E-posta veya şifre hatalı.');
        }

        const isMatch = await bcrypt.compare(pass, user.password);
        if (!isMatch) {
            throw new UnauthorizedException('Takma ad/E-posta veya şifre hatalı.');
        }

        if (user.is_two_fa_enabled) {
            const tempPayload = { sub: user.id, nickname: user.nickname, isTwoFactorPending: true, tokenType: '2FA_PENDING' };
            return {
                mesaj: 'Şifre doğru. Ancak hesabınızda 2FA aktif. Lütfen 6 haneli kodunuzu giriniz.',
                isTwoFactorRequired: true,
                temporaryToken: await this.jwtService.signAsync(tempPayload, { expiresIn: '5m' })
            };
        }

        const newTokenVersion = await this.usersService.incrementTokenVersion(user.id);
        const payload = { sub: user.id, username: user.username, nickname: user.nickname, role: user.role, token_version: newTokenVersion, tokenType: 'ACCESS' };
        return { access_token: await this.jwtService.signAsync(payload) };
    }

    async oAuthLogin(userDto: any) {
        let user = await this.usersService.findOneByEmail(userDto.email);

        const incomingAvatar = userDto.avatar_url || userDto.picture || null;

        if (user && user.is_email_verified === false) {
            await this.usersService.remove(user.id);
            user = null;
        }

        if (!user) {
            const tempPayload = {
                email: userDto.email,
                username: userDto.username,
                provider: userDto.provider,
                provider_id: userDto.provider_id,
                picture: incomingAvatar,
                isTemporary: true,
                tokenType: 'OAUTH_REGISTRATION'
            };
            return {
                isRegistrationIncomplete: true,
                mesaj: 'Lütfen bir @nickname belirleyin.',
                temporary_token: await this.jwtService.signAsync(tempPayload, { expiresIn: '15m' })
            };
        }

        if (user.is_two_fa_enabled) {
            const tempPayload = { sub: user.id, nickname: user.nickname, isTwoFactorPending: true, tokenType: '2FA_PENDING' };
            return {
                mesaj: 'OAuth başarılı. 2FA kodunuzu giriniz.',
                isTwoFactorRequired: true,
                temporaryToken: await this.jwtService.signAsync(tempPayload, { expiresIn: '5m' }),
                username: user.username,
            };
        }

        const newTokenVersion = await this.usersService.incrementTokenVersion(user.id);
        const payload = { sub: user.id, username: user.username, nickname: user.nickname, role: user.role, token_version: newTokenVersion, tokenType: 'ACCESS' };
        return {
            access_token: await this.jwtService.signAsync(payload),
            mesaj: "VIP Odaya giriş başarılı",
            kullanici_bilgisi: user
        };
    }

    async completeOAuthRegistration(dto: CompleteOAuthDto) {
        let payload;
        try {
            payload = await this.jwtService.verifyAsync(dto.temporaryToken);

            if (payload.tokenType !== 'OAUTH_REGISTRATION') {
                throw new UnauthorizedException('Geçersiz token türü. Bu işlem için kayıt tokeni gereklidir.');
            }

        }
        catch (e) {
            if (e instanceof UnauthorizedException) throw e;
            throw new UnauthorizedException('Geçici token geçersiz veya süresi dolmuş.');
        }

        const existingUser = await this.usersService.findOneByNickname(dto.nickname);
        if (existingUser) {
            throw new BadRequestException('Bu kullanıcı adı zaten alınmış.');
        }

        let finalAvatarUrl: string | null = null;
        if (payload.picture && payload.picture.startsWith('http')) {
            finalAvatarUrl = await downloadExternalImage(payload.picture, 'uploads/avatars');
        }

        const user = await this.usersService.createOAuthUser(
            dto.nickname,
            payload.username,
            payload.email,
            payload.provider,
            payload.provider_id,
            finalAvatarUrl || payload.picture
        );

        const newTokenVersion = await this.usersService.incrementTokenVersion(user.id);
        const newPayload = { sub: user.id, username: user.username, nickname: user.nickname, role: user.role, token_version: newTokenVersion, tokenType: 'ACCESS' };
        return {
            access_token: await this.jwtService.signAsync(newPayload),
            mesaj: "Kayıt başarıyla tamamlandı!",
            kullanici_bilgisi: user
        };
    }

    async sendVerificationEmail(user: any) {
  const frontendUrl = this.configService.get<string>('FRONTEND_URL') || 'http://localhost:5173';
  const verifyLink = `${frontendUrl}/verify-email#token=${user.email_verification_token}`;

  await this.mailerService.sendMail({
    to: user.email,
    subject: 'Micro Blog — E-posta Adresini Doğrula ✉️',
    html: `
        <!DOCTYPE html>
        <html lang="tr">
        <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        </head>
        <body style="margin:0; padding:0; background:#f4f2ef; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;">
        <table width="100%" cellpadding="0" cellspacing="0" style="padding: 32px 16px;">
            <tr><td align="center">
            <table width="560" cellpadding="0" cellspacing="0" style="background:#ffffff; border-radius:12px; overflow:hidden; border:1px solid #e5e5e5;">

                <tr>
                <td style="background:#1a1a2e; padding:20px 32px;">
                    <span style="color:#AFA9EC; font-size:12px; letter-spacing:0.08em; font-family:monospace;">Micro Blog</span>
                </td>
                </tr>

                <tr>
                <td style="padding:32px 32px 0;">
                    <table cellpadding="0" cellspacing="0">
                    <tr>
                        <td style="width:44px; vertical-align:top; padding-right:12px;">
                        <div style="width:40px; height:40px; border-radius:50%; background:#EEEDFE; text-align:center; line-height:40px; font-size:18px;">✉️</div>
                        </td>
                        <td style="vertical-align:middle;">
                        <p style="margin:0; font-size:11px; color:#888; letter-spacing:0.06em; text-transform:uppercase;">E-posta Doğrulama</p>
                        <p style="margin:4px 0 0; font-size:17px; font-weight:600; color:#1a1a2e;">Merhaba, ${user.username} 👋</p>
                        </td>
                    </tr>
                    </table>
                </td>
                </tr>

                <tr>
                <td style="padding:20px 32px 0;">
                    <div style="border-left:3px solid #7F77DD; padding-left:14px;">
                    <p style="margin:0; font-size:14px; line-height:1.7; color:#555;">
                        Micro Blog'a hoş geldin! Aşağıdaki butona tıklayarak
                        <strong style="color:#1a1a2e;">e-posta adresini doğrulayabilirsin.</strong>
                    </p>
                    </div>
                </td>
                </tr>

                <tr>
                <td style="padding:24px 32px 8px;">
                    <a href="${verifyLink}"
                    style="display:inline-block; padding:12px 24px; background:#534AB7; color:#ffffff;
                            text-decoration:none; border-radius:8px; font-size:14px; font-weight:500;">
                    ✅ &nbsp;E-postamı Doğrula
                    </a>
                </td>
                </tr>
                <tr>
                <td style="padding:8px 32px 32px;">
                    <p style="margin:0; font-size:12px; color:#aaa;">
                    Buton çalışmıyorsa şu bağlantıyı tarayıcına yapıştır:<br>
                    <a href="${verifyLink}" style="color:#534AB7; font-family:monospace; font-size:11px; word-break:break-all;">${verifyLink}</a>
                    </p>
                </td>
                </tr>

                <tr>
                <td style="border-top:1px solid #f0f0f0; padding:14px 32px;">
                    <table width="100%" cellpadding="0" cellspacing="0">
                    <tr>
                        <td style="font-size:11px; color:#aaa;">Micro Blog Platform</td>
                        <td align="right" style="font-size:11px; color:#aaa;">Bu isteği siz yapmadıysanız görmezden gelin.</td>
                    </tr>
                    </table>
                </td>
                </tr>

            </table>
            </td></tr>
        </table>
        </body>
        </html>
            `,
        });
    }

    async forgotPassword(email: string) {
    const user = await this.usersService.findOneByEmail(email);
    if (!user) {
        return { message: 'Eğer sistemimizde bu e-posta adresi kayıtlıysa, şifre sıfırlama linki gönderilmiştir.' };
    }

    if (user.is_email_verified === false) {
        throw new BadRequestException('Şifre sıfırlama talebinde bulunabilmek için öncelikle e-posta adresinizi onaylamanız gerekmektedir. Lütfen doğrulama mailinizi kontrol edin veya yeniden doğrulama maili isteyin.');
    }

    const token = crypto.randomBytes(32).toString('hex');
    const expires = new Date();
    expires.setHours(expires.getHours() + 1);

    await this.usersService.setResetToken(user.id, token, expires);

    const frontendUrl = this.configService.get<string>('FRONTEND_URL') || 'http://localhost:5173';
    const resetLink = `${frontendUrl}/reset-password#token=${token}`;

    await this.mailerService.sendMail({
        to: user.email,
        subject: 'Micro Blog — Şifre Sıfırlama Talebi 🔐',
        html: `
        <!DOCTYPE html>
        <html lang="tr">
        <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        </head>
        <body style="margin:0; padding:0; background:#f4f2ef; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;">
        <table width="100%" cellpadding="0" cellspacing="0" style="padding: 32px 16px;">
            <tr><td align="center">
            <table width="560" cellpadding="0" cellspacing="0" style="background:#ffffff; border-radius:12px; overflow:hidden; border:1px solid #e5e5e5;">

                <tr>
                <td style="background:#1a1a2e; padding:20px 32px;">
                    <span style="color:#AFA9EC; font-size:12px; letter-spacing:0.08em; font-family:monospace;">Micro Blog</span>
                </td>
                </tr>

                <tr>
                <td style="padding:32px 32px 0;">
                    <table cellpadding="0" cellspacing="0">
                    <tr>
                        <td style="width:44px; vertical-align:top; padding-right:12px;">
                        <div style="width:40px; height:40px; border-radius:50%; background:#EEEDFE; text-align:center; line-height:40px; font-size:18px;">🔐</div>
                        </td>
                        <td style="vertical-align:middle;">
                        <p style="margin:0; font-size:11px; color:#888; letter-spacing:0.06em; text-transform:uppercase;">Şifre Sıfırlama</p>
                        <p style="margin:4px 0 0; font-size:17px; font-weight:600; color:#1a1a2e;">Merhaba, ${user.username}</p>
                        </td>
                    </tr>
                    </table>
                </td>
                </tr>

                <tr>
                <td style="padding:20px 32px 0;">
                    <div style="border-left:3px solid #7F77DD; padding-left:14px;">
                    <p style="margin:0; font-size:14px; line-height:1.7; color:#555;">
                        Şifrenizi sıfırlamak için bir talepte bulundunuz. Aşağıdaki butona tıklayarak
                        <strong style="color:#1a1a2e;">yeni şifrenizi belirleyebilirsiniz.</strong>
                    </p>
                    </div>
                </td>
                </tr>

                <tr>
                <td style="padding:16px 32px 0;">
                    <table width="100%" cellpadding="0" cellspacing="0" style="background:#EEEDFE; border-radius:8px;">
                    <tr>
                        <td style="padding:14px 18px;">
                        <p style="margin:0; font-size:13px; line-height:1.6; color:#3C3489;">
                            ⏱️ &nbsp;Bu link güvenlik gereği <strong>1 saat sonra geçersiz</strong> olacaktır.
                        </p>
                        </td>
                    </tr>
                    </table>
                </td>
                </tr>

                <tr>
                <td style="padding:24px 32px 8px;">
                    <a href="${resetLink}"
                    style="display:inline-block; padding:12px 24px; background:#534AB7; color:#ffffff;
                            text-decoration:none; border-radius:8px; font-size:14px; font-weight:500;">
                    🔑 &nbsp;Şifremi Sıfırla
                    </a>
                </td>
                </tr>
                <tr>
                <td style="padding:8px 32px 32px;">
                    <p style="margin:0; font-size:12px; color:#aaa;">
                    Buton çalışmıyorsa şu bağlantıyı tarayıcına yapıştır:<br>
                    <a href="${resetLink}" style="color:#534AB7; font-family:monospace; font-size:11px; word-break:break-all;">${resetLink}</a>
                    </p>
                </td>
                </tr>

                <tr>
                <td style="border-top:1px solid #f0f0f0; padding:14px 32px;">
                    <table width="100%" cellpadding="0" cellspacing="0">
                    <tr>
                        <td style="font-size:11px; color:#aaa;">Micro Blog Platform</td>
                        <td align="right" style="font-size:11px; color:#aaa;">Bu isteği siz yapmadıysanız görmezden gelin.</td>
                    </tr>
                    </table>
                </td>
                </tr>

            </table>
            </td></tr>
        </table>
        </body>
        </html>
                `,
    });
        return { message: 'Şifre sıfırlama linki e-posta adresinize başarıyla gönderildi.' };
    }

    async resetPassword(token: string, newPassword: string) {
        if (!token || !newPassword) {
            throw new BadRequestException('Token ve yeni şifre zorunludur.');
        }

        const user = await this.usersService.findByResetToken(token);
        if (!user) {
            throw new BadRequestException('Bu şifre sıfırlama linki geçersiz veya daha önce kullanılmış.');
        }

        if (!user.reset_password_expires || new Date() > user.reset_password_expires) {
            throw new BadRequestException('Bu şifre sıfırlama linkinin süresi dolmuş. Lütfen tekrar "Şifremi Unuttum" talebi oluşturun.');
        }

        await this.usersService.updatePasswordAndClearToken(user.id, newPassword);

        return { message: 'Şifreniz başarıyla güncellendi! Artık yeni şifrenizle giriş yapabilirsiniz.' };
    }


    async generateTwoFactorAuthenticationSecret(user: any) {
        const secret = authenticator.generateSecret();
        const appName = 'ft_transcendence';
        const otpauthUrl = authenticator.keyuri(user.email, appName, secret);

        const userId = user.id || user.sub;

        await this.usersService.setTwoFactorAuthenticationSecret(secret, userId);

        return { secret, otpauthUrl };
    }

    async generateQrCodeDataURL(otpAuthUrl: string) {
        return toDataURL(otpAuthUrl);
    }

    async isTwoFactorAuthenticationCodeValid(twoFactorAuthenticationCode: string, user: any) {
        const fullUser = await this.usersService.findOneByNickname(user.nickname);
        if (!fullUser || !fullUser.two_fa_secret) {
            return false;
        }

        return authenticator.verify({
            token: twoFactorAuthenticationCode,
            secret: fullUser.two_fa_secret,
        });
    }

    async loginWith2fa(twoFactorAuthenticationCode: string, temporaryToken: string) {
        let payload;
        try {
            payload = await this.jwtService.verifyAsync(temporaryToken);

            if (payload.tokenType !== '2FA_PENDING') {
                throw new UnauthorizedException('Geçersiz token türü. Bu işlem için 2FA tokeni gereklidir.');
            }

        }
        catch (e) {
            if (e instanceof UnauthorizedException) throw e;
            throw new UnauthorizedException('Geçici biletiniz geçersiz veya süresi dolmuş. Lütfen tekrar şifrenizle giriş yapın.');
        }

        const user = await this.usersService.findOne(payload.sub);
        if (!user) {
            throw new UnauthorizedException('Kullanıcı bulunamadı.');
        }

        const isCodeValid = await this.isTwoFactorAuthenticationCodeValid(twoFactorAuthenticationCode, user);
        if (!isCodeValid) {
            throw new UnauthorizedException('Girdiğiniz 2FA kodu hatalı veya süresi dolmuş!');
        }

        const newTokenVersion = await this.usersService.incrementTokenVersion(user.id);
        const newPayload = { sub: user.id, username: user.username, nickname: user.nickname, role: user.role, token_version: newTokenVersion, tokenType: 'ACCESS' };
        return { access_token: await this.jwtService.signAsync(newPayload) };
    }

    async adminLogin(identifier: string, pass: string) {
        const loginResult = await this.login(identifier, pass);

        const user = await this.usersService.findOneByEmail(identifier) || await this.usersService.findOneByNickname(identifier);

        if (!user || user.role !== 'admin') {
            throw new UnauthorizedException('Erişim reddedildi. Bu panele sadece yöneticiler giriş yapabilir!');
        }
        return loginResult;
    }

    async requestVerificationEmail(email: string) {
        const user = await this.usersService.findOneByEmail(email);

        if (!user) {
            return { message: 'Eğer sistemimizde bu e-posta adresi kayıtlıysa, doğrulama maili gönderilmiştir.' };
        }

        if (user.is_email_verified) {
            throw new BadRequestException('Bu hesap zaten doğrulanmış. Herhangi bir işlem yapmanıza gerek yok.');
        }

        const newToken = crypto.randomBytes(32).toString('hex');
        await this.usersService.updateVerificationToken(user.id, newToken);

        user.email_verification_token = newToken;

        await this.sendVerificationEmail(user);

        return { message: 'Doğrulama maili e-posta adresinize başarıyla gönderildi. Lütfen Spam/Gereksiz kutunuzu da kontrol ediniz.' };
    }
}