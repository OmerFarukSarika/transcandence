import { Injectable, ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

@Injectable()
export class GoogleOAuthGuard extends AuthGuard('google') {
    // Bu metod, Google'dan dönen yanıtı yakalayıp içeri almadan önce çalışan son kontrol noktasıdır
    handleRequest(err: any, user: any, info: any, context: ExecutionContext, status?: any) {
        // Eğer Google bir hata fırlattıysa (sayfa yenileme, geçersiz kod vs.) veya kullanıcı yoksa
        if (err || !user) {
            // Sunucuyu 500 ile çökertmek yerine, standart ve temiz bir 401 hatası fırlatıyoruz.
            // İleride Frontend ekibi buraya yönlendirme (redirect) bile ekleyebilir.
            throw new UnauthorizedException('Giriş işlemi geçersiz veya sayfa yenilendi. Lütfen baştan giriş yapın.');
        }
        
        // Sorun yoksa adamı içeri al (Controller'a gönder)
        return user;
    }
}