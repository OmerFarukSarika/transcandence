import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString } from 'class-validator';

export class VerifyEmailDto {
    @ApiProperty({ 
        example: 'a1b2c3d4e5f6g7h8i9j0...', 
        description: 'E-posta adresinize gönderilen doğrulama kodu (token)' 
    })
    @IsString()
    @IsNotEmpty({ message: 'Doğrulama kodu (token) zorunludur.' })
    token: string;
}