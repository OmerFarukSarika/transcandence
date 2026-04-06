import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsString, IsStrongPassword } from 'class-validator';

export class ChangePasswordDto {
    @ApiProperty({ 
        example: 'EskiSifrem123!', 
        description: 'Güvenlik doğrulaması için mevcut şifreniz. Eğer daha önce şifre belirlemediyseniz boş bırakılabilir.' 
    })
    @IsString()
    @IsOptional()
    currentPassword: string;

    @ApiProperty({ 
        example: 'YeniSifrem456!', 
        description: 'En az 8 karakter; 1 büyük harf, 1 küçük harf, 1 rakam ve 1 özel karakter içermelidir.' 
    })
    @IsString()
    @IsStrongPassword({
        minLength: 8,
        minLowercase: 1,
        minUppercase: 1,
        minNumbers: 1,
        minSymbols: 1,
    }, { 
        message: 'Yeni şifreniz çok zayıf! En az 8 karakter olmalı; büyük/küçük harf, rakam ve özel karakter içermelidir.' 
    })
    @IsNotEmpty({ message: 'Yeni şifre alanı boş bırakılamaz.' })
    newPassword: string;
}