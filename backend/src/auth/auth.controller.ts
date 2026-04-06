import { Controller, Post, Body, HttpCode, HttpStatus, Get, UseGuards, Request, Req, Res, Param, UnauthorizedException, BadRequestException } from '@nestjs/common';
import { Throttle, SkipThrottle } from '@nestjs/throttler';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { AuthGuard } from './auth.guard';
import { UsersService } from '../users/users.service';
import { CreateUserDto } from '../users/dto/create-user.dto';
import { ApiParam, ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { GoogleOAuthGuard } from './guards/google-oauth.guard';
import { FortyTwoOAuthGuard } from './guards/fortytwo-oauth.guard';
import { TwoFactorDto } from './dto/two-factor.dto';
import { Verify2FaDto } from './dto/verify-2fa.dto';
import { CompleteOAuthDto } from './dto/complete-oauth.dto';
import { ConfigService } from '@nestjs/config';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { ResendVerificationDto } from './dto/resend-verification.dto';
import { VerifyEmailDto } from './dto/verify-email.dto';

@ApiTags('Kimlik Doğrulama (Auth)')
@Controller('auth')
export class AuthController {
    constructor(
        private authService: AuthService,
        private usersService: UsersService,
        private configService: ConfigService
    ) { }

    @Throttle({ default: { limit: 5, ttl: 60000 } })
    @HttpCode(HttpStatus.OK)
    @Post('login')
    @ApiOperation({ summary: 'Kullanıcı girişi yapar (Email veya @Nickname ile)' })
    @ApiResponse({ status: 200, description: 'Giriş başarılı, Token üretildi.' })
    singIn(@Body() loginDto: LoginDto) {
        return this.authService.login(loginDto.identifier, loginDto.password);
    }

    @UseGuards(AuthGuard)
    @Post('logout')
    @ApiBearerAuth()
    @ApiOperation({ summary: 'Kullanıcının mevcut tokenını (ve diğer tüm cihazlardaki tokenlarını) anında geçersiz kılarak çıkış yapar' })
    @ApiResponse({ status: 200, description: 'Başarıyla çıkış yapıldı ve token imha edildi.' })
    async logout(@Request() req) {
        const userId = req.user.sub || req.user.id;
        // 🚨 Adımı veritabanında bir üst versiyona geçiriyoruz, elindeki token anında çöp oluyor!
        await this.usersService.incrementTokenVersion(userId);
        return { message: 'Tüm cihazlardan başarıyla çıkış yapıldı ve eski oturumlarınız güvenli bir şekilde kapatıldı.' };
    }

    @ApiBearerAuth()
    @UseGuards(AuthGuard)
    @Get('profile')
    @ApiOperation({ summary: 'Giriş yapmış kullanıcının kendi profil bilgilerini getirir' })
    getProfile(@Request() req) {
        return { mesaj: "VIP Odaya hoşgeldin", senin_kimligin: req.user };
    }

    @Get('google')
    @UseGuards(GoogleOAuthGuard)
    @ApiOperation({ summary: 'Google giriş sayfasına yönlendirir' })
    async googleAuth(@Req() req) { }

    @Get('google/callback')
    @UseGuards(GoogleOAuthGuard)
    @ApiOperation({ summary: 'Google giriş geri dönüş (callback) rotası' })
    async googleAuthRedirect(@Req() req, @Res() res: any) {
        const result: any = await this.authService.oAuthLogin(req.user);
        
        const frontendUrl = this.configService.get<string>('FRONTEND_URL') || 'https://localhost:8443';

        if (result.isRegistrationIncomplete) {
            return res.redirect(`${frontendUrl}/oauth-callback#status=incomplete&token=${result.temporary_token}`);
        }
        else if (result.isTwoFactorRequired) {
            return res.redirect(`${frontendUrl}/oauth-callback#status=2fa&token=${result.temporaryToken}&username=${result.username}`);
        }
        else {
            return res.redirect(`${frontendUrl}/oauth-callback#status=success&token=${result.access_token}`);
        }
    }

    @Get('42')
    @UseGuards(FortyTwoOAuthGuard)
    @ApiOperation({ summary: '42 Intra giriş sayfasına yönlendirir' })
    async fortyTwoAuth(@Req() req) { }

    @Get('42/callback')
    @UseGuards(FortyTwoOAuthGuard)
    @ApiOperation({ summary: '42 Intra giriş geri dönüş rotası' })
    async fortyTwoAuthRedirect(@Req() req, @Res() res: any) {
        const result: any = await this.authService.oAuthLogin(req.user);

        const frontendUrl = this.configService.get<string>('FRONTEND_URL') || 'https://localhost:8443';

        if (result.isRegistrationIncomplete) {
            return res.redirect(`${frontendUrl}/oauth-callback#status=incomplete&token=${result.temporary_token}`);
        }
        else if (result.isTwoFactorRequired) {
            return res.redirect(`${frontendUrl}/oauth-callback#status=2fa&token=${result.temporaryToken}&username=${result.username}`);
        }
        else {
            return res.redirect(`${frontendUrl}/oauth-callback#status=success&token=${result.access_token}`);
        }
    }

    @Throttle({ default: { limit: 3, ttl: 60000 } })
    @Post('register')
    @ApiOperation({ summary: 'Yeni kullanıcı kaydeder (Otomatik mail GÖNDERMEZ)' })
    @ApiResponse({ status: 201, description: 'Kayıt başarılı.' })
    async register(@Body() createUserDto: CreateUserDto) {
        await this.usersService.create(createUserDto);
        return {
            message: 'Kayıt başarıyla tamamlandı! Sisteme giriş yapabilirsiniz. E-posta doğrulamanızı ayarlar kısmından yapmayı unutmayın.'
        };
    }

    @Throttle({ default: { limit: 15, ttl: 60000 } })
    @Get('check-nickname/:nickname')
    @ApiOperation({ summary: 'Seçilen @nickname (Takma Ad) müsait mi kontrol eder' })
    @ApiParam({ name: 'nickname', description: 'Kontrol edilecek @handle', example: 'ogokkaya' })
    async checkNickname(@Param('nickname') nickname: string) {
        const user = await this.usersService.findOneByNickname(nickname);
        return {
            isAvailable: !user,
            mesaj: user ? "Bu kullanıcı adı başkası tarafından alınmış." : "Bu kullanıcı adı müsait!"
        };
    }

    @Throttle({ default: { limit: 15, ttl: 60000 } })
    @Get('check-email/:email')
    @ApiOperation({ summary: 'E-posta adresinin müsaitliğini kontrol eder' })
    @ApiParam({ name: 'email', example: 'onur@student.42kocaeli.com.tr' })
    async checkEmail(@Param('email') email: string) {
        const user = await this.usersService.findOneByEmail(email);
        return {
            isAvailable: !user,
            mesaj: user ? "Bu e-posta adresi sistemde zaten kayıtlı." : "E-posta adresi müsait!"
        };
    }

    @Throttle({ default: { limit: 5, ttl: 60000 } })
    @Post('verify-email')
    @ApiOperation({ summary: 'Kullanıcının e-posta adresini güvenli jeton (token) ile doğrular' })
    @ApiResponse({ status: 200, description: 'E-posta başarıyla doğrulandı.' })
    async verifyEmail(@Body() body: VerifyEmailDto) {
        await this.usersService.verifyEmailToken(body.token);
        return { message: 'E-posta adresiniz başarıyla doğrulandı! Artık giriş yapabilirsiniz.' };
    }

    @Throttle({ default: { limit: 3, ttl: 300000 } })
    @Post('request-verification')
    @ApiOperation({ summary: 'Kullanıcıya doğrulama maili gönderir (İlk kez veya tekrar)' })
    @ApiResponse({ status: 200, description: 'Doğrulama maili gönderildi.' })
    async requestVerificationEmail(@Body() body: ResendVerificationDto) {
        return this.authService.requestVerificationEmail(body.email);
    }

    @Throttle({ default: { limit: 10, ttl: 60000 } })
    @Post('complete-oauth')
    @ApiOperation({ summary: 'OAuth ilk girişinde kullanıcının @nickname seçmesini sağlar' })
    async completeOAuthRegistration(@Body() completeOAuthDto: CompleteOAuthDto) {
        return this.authService.completeOAuthRegistration(completeOAuthDto);
    }

    // =========================================================================
    // 🚨 YENİ EKLENDİ: ŞİFRE SIFIRLAMA (MAİL İLE) ROTALARI
    // =========================================================================

    @Throttle({ default: { limit: 3, ttl: 300000 } })
    @Post('forgot-password')
    @ApiOperation({ summary: 'Kullanıcının e-posta adresine şifre sıfırlama linki gönderir' })
    @ApiResponse({ status: 200, description: 'Şifre sıfırlama maili gönderildi.' })
    async forgotPassword(@Body() body: ForgotPasswordDto) {
        return this.authService.forgotPassword(body.email);
    }

    @Throttle({ default: { limit: 5, ttl: 60000 } })
    @Post('reset-password')
    @ApiOperation({ summary: 'Gelen güvenli jeton (token) ile kullanıcının şifresini kalıcı olarak değiştirir' })
    @ApiResponse({ status: 200, description: 'Şifre başarıyla güncellendi.' })
    async resetPassword(@Body() body: ResetPasswordDto) {
        return this.authService.resetPassword(body.token, body.newPassword);
    }

    // =========================================================================
    // --- 2FA İŞLEMLERİ ---
    // =========================================================================

    @UseGuards(AuthGuard)
    @Get('2fa/generate')
    @ApiBearerAuth()
    @ApiOperation({ summary: 'Kullanıcı için 2FA QR Kodu üretir' })
    async generateTwoFactorAuth(@Request() req) {
        const { otpauthUrl } = await this.authService.generateTwoFactorAuthenticationSecret(req.user);
        const qrCodeImage = await this.authService.generateQrCodeDataURL(otpauthUrl);
        return { qrCode: qrCodeImage };
    }

    @Throttle({ default: { limit: 5, ttl: 60000 } })
    @UseGuards(AuthGuard)
    @Post('2fa/turn-on')
    @ApiBearerAuth()
    @ApiOperation({ summary: '2FA kodunu doğrulayıp sistemi kalıcı aktif eder' })
    async turnOnTwoFactorAuthentication(@Request() req, @Body() body: TwoFactorDto) {
        const isCodeValid = await this.authService.isTwoFactorAuthenticationCodeValid(body.twoFactorAuthenticationCode, req.user);
        if (!isCodeValid) throw new UnauthorizedException('Girdiğiniz 2FA kodu hatalı!');

        const userId = req.user.sub || req.user.id;
        await this.usersService.turnOnTwoFactorAuthentication(userId);
        return { mesaj: 'İki aşamalı doğrulama aktif edildi!' };
    }

    @Throttle({ default: { limit: 5, ttl: 60000 } })
    @Post('2fa/authenticate')
    @HttpCode(HttpStatus.OK)
    @ApiOperation({ summary: '2FA aktifken @nickname ve 6 haneli kod ile giriş yapar' })
    async authenticate2fa(@Body() body: Verify2FaDto) {
        return this.authService.loginWith2fa(body.twoFactorAuthenticationCode, body.temporaryToken);
    }

    @UseGuards(AuthGuard)
    @Post('2fa/turn-off')
    @ApiBearerAuth()
    @ApiOperation({ summary: 'Kullanıcının 2FA özelliğini tamamen kapatır' })
    async turnOffTwoFactorAuthentication(@Request() req) {
        const userId = req.user.sub || req.user.id;
        await this.usersService.turnOffTwoFactorAuthentication(userId);
        return { mesaj: 'İki aşamalı doğrulama kapatıldı!' };
    }

    @Throttle({ default: { limit: 3, ttl: 60000 } })
    @HttpCode(HttpStatus.OK)
    @Post('admin/login')
    @ApiOperation({ summary: 'Sadece yetkili (Admin) kullanıcılar için sisteme giriş yapar' })
    @ApiResponse({ status: 200, description: 'Admin girişi başarılı, Token üretildi.' })
    @ApiResponse({ status: 401, description: 'Şifre hatalı veya kullanıcı admin yetkisine sahip değil.' })
    adminLogin(@Body() loginDto: LoginDto) {
        return this.authService.adminLogin(loginDto.identifier, loginDto.password);
    }
}