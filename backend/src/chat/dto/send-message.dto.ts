import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNotEmpty, MaxLength } from 'class-validator';

export class SendMessageDto {
  @ApiProperty({ 
    description: 'Gönderilecek mesaj metni', 
    example: 'Selam, nasılsın? Proje nasıl gidiyor?' 
  })
  @IsString({ message: 'Mesaj metin formatında olmalıdır.' })
  @IsNotEmpty({ message: 'Mesaj içeriği boş olamaz.' })
  @MaxLength(2000, { message: 'Mesaj 2000 karakterden uzun olamaz.' })
  content: string;
}