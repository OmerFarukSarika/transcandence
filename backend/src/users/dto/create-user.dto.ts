import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNotEmpty, MinLength, MaxLength, IsStrongPassword, IsEmail, Matches, IsOptional, IsDateString, IsUrl, IsBoolean } from 'class-validator';
import { IsPastDate } from '../../utils/validators';

export class CreateUserDto {
    @ApiProperty({ 
        example: 'Onur Gökkaya', 
        description: 'Kullanıcının profilinde görünecek isim. Benzersiz olması gerekmez.',
        minLength: 2,
        maxLength: 30
    })
    @IsString()
    @IsNotEmpty({ message: 'Görünen isim alanı boş bırakılamaz.' })
    @MinLength(2, { message: 'Görünen isim en az 2 karakter olmalıdır.' })
    @MaxLength(30, { message: 'Görünen isim en fazla 30 karakter olabilir.' })
    username: string;

    @ApiProperty({ 
        example: 'ogokkaya', 
        description: 'Kullanıcının benzersiz takma adı (@nickname). Giriş işlemleri ve profil linki için kullanılır.',
        minLength: 3,
        maxLength: 15
    })
    @IsString()
    @IsNotEmpty({ message: 'Takma ad (nickname) boş bırakılamaz.' })
    @MinLength(3, { message: 'Takma ad en az 3 karakter olmalıdır.' })
    @MaxLength(15, { message: 'Takma ad en fazla 15 karakter olabilir.' })
    @Matches(/^[a-zA-Z0-9_]+$/, { 
        message: 'Takma ad sadece İngilizce harf, rakam ve alt çizgi (_) içerebilir.' 
    })
    nickname: string;

    @ApiProperty({ 
        example: 'onurgokkaya2265@gmail.com', 
        description: 'Kullanıcının sisteme kayıtlı benzersiz e-posta adresi.' 
    })
    @IsEmail({}, { message: 'Lütfen geçerli bir e-posta adresi giriniz.' })
    @IsNotEmpty({ message: 'E-posta adresi boş bırakılamaz.' })
    email: string; //

    @ApiProperty({ 
        example: '123456Aa!', 
        description: 'En az 8 karakter; 1 büyük harf, 1 küçük harf, 1 rakam ve 1 özel karakter içermelidir.' 
    })
    @IsString()
    @IsNotEmpty({ message: 'Şifre alanı boş bırakılamaz.' })
    @IsStrongPassword({
        minLength: 8,
        minLowercase: 1,
        minUppercase: 1,
        minNumbers: 1,
        minSymbols: 1,
    }, { 
        message: 'Şifreniz çok zayıf! En az 8 karakter olmalı; büyük/küçük harf, rakam ve özel karakter içermelidir.' 
    })
    password: string;

    @ApiProperty({ description: 'Kullanıcının doğum tarihi', example: '2000-01-01', required: false })
    @IsOptional()
    @IsDateString({}, { message: 'Geçerli bir tarih giriniz (YYYY-MM-DD).' })
    @IsPastDate({ message: 'Doğum tarihi bugünden ileri bir tarih olamaz.' })
    birth_date?: string;

    @ApiProperty({ description: 'Doğum tarihini profile herkese açık göster', example: false, required: false })
    @IsOptional()
    @IsBoolean()
    show_birth_date?: boolean;

    @ApiProperty({ description: 'Yaşadığı ülke', example: 'Türkiye', required: false })
    @IsOptional()
    @IsString()
    @MaxLength(50)
    country?: string;

    @ApiProperty({ description: 'Kullanıcı biyografisi', example: 'Siber güvenlik meraklısı.', required: false })
    @IsOptional()
    @IsString()
    @MaxLength(500)
    bio?: string;

    @ApiProperty({ description: 'Kişisel web sitesi veya profil linki', example: 'https://github.com/ogokkaya', required: false })
    @IsOptional()
    @IsUrl({}, { message: 'Lütfen geçerli bir URL adresi giriniz.' })
    website_url?: string;
}

export class LoginDto {
    @ApiProperty({ 
        example: 'ogokkaya', 
        description: 'Giriş için kullanılan takma ad (@nickname) veya e-posta adresi.' 
    })
    @IsNotEmpty({ message: 'Lütfen takma adınızı veya e-posta adresinizi giriniz.' })
    identifier: string; // AuthService'deki yeni mantığa göre 'identifier' yaptık

    @ApiProperty({ 
        example: '123456Aa!', 
        description: 'Kullanıcının gizli şifresi.' 
    })
    @IsNotEmpty({ message: 'Şifre alanı boş bırakılamaz.' })
    password: string;
}