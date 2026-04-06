import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, IsStrongPassword } from 'class-validator';

export class ResetPasswordDto {
    @ApiProperty({ 
        example: 'a1b2c3d4e5f6g7h8i9j0...', 
        description: 'E-posta adresinize gönderilen güvenlik jetonu (token)' 
    })
    @IsString()
    @IsNotEmpty({ message: 'Token zorunludur.' })
    token: string;

    @ApiProperty({ 
        example: 'YeniSifre123!', 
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
        message: 'Şifreniz çok zayıf! En az 8 karakter olmalı; büyük/küçük harf, rakam ve özel karakter içermelidir.' 
    })
    @IsNotEmpty({ message: 'Yeni şifre alanı boş bırakılamaz.' })
    newPassword: string;
}