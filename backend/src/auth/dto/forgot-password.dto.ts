import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsNotEmpty } from 'class-validator';

export class ForgotPasswordDto {
    @ApiProperty({ 
        example: 'onurgokkaya2265@gmail.com', 
        description: 'Sistemde kayıtlı olan e-posta adresiniz' 
    })
    @IsEmail({}, { message: 'Lütfen geçerli bir e-posta adresi giriniz.' })
    @IsNotEmpty({ message: 'E-posta alanı boş bırakılamaz.' })
    email: string;
}