import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsNotEmpty } from 'class-validator';

export class ResendVerificationDto {
    @ApiProperty({ 
        example: 'onurgokkaya2265@gmail.com', 
        description: 'Doğrulama mailini tekrar almak istediğiniz e-posta adresi' 
    })
    @IsEmail({}, { message: 'Lütfen geçerli bir e-posta adresi giriniz.' })
    @IsNotEmpty({ message: 'E-posta alanı boş bırakılamaz.' })
    email: string;
}