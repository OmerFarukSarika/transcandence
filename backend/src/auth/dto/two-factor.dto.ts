import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNotEmpty, Length } from 'class-validator';

export class TwoFactorDto {
    @ApiProperty({ example: '123456', description: 'Google Authenticator uygulamasındaki 6 haneli kod' })
    @IsString()
    @IsNotEmpty({ message: '2FA kodu boş bırakılamaz.' })
    @Length(6, 6, { message: '2FA kodu tam 6 haneli olmalıdır.' })
    twoFactorAuthenticationCode: string;
}