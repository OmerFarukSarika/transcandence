import { IsString, IsNotEmpty, Length } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class Verify2FaDto {
  @ApiProperty({ description: 'Şifre doğru girildikten sonra backendin verdiği 5 dakikalık geçici token' })
  @IsString()
  @IsNotEmpty({ message: 'Geçici token eksik.' })
  temporaryToken: string;

  @ApiProperty({ example: '123456', description: 'Google Authenticator uygulamasındaki 6 haneli kod' })
  @IsString()
  @IsNotEmpty()
  @Length(6, 6, { message: '2FA kodu tam olarak 6 haneli olmalıdır.' })
  twoFactorAuthenticationCode: string;
}