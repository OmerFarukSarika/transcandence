import { IsString, IsNotEmpty, MinLength, MaxLength, Matches } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CompleteOAuthDto {
  @ApiProperty({ 
    description: 'Kullanıcının seçtiği yeni, benzersiz kullanıcı adı', 
    example: 'HarikaMimar42' 
  })
  @IsString()
  @IsNotEmpty()
  @MinLength(3, { message: 'Kullanıcı adı en az 3 karakter olmalıdır.' })
  @MaxLength(20, { message: 'Kullanıcı adı en fazla 20 karakter olmalıdır.' })
  @Matches(/^[a-zA-Z0-9_]+$/, { message: 'Kullanıcı adı sadece İngilizce harf, rakam ve alt çizgi içerebilir.' })
  nickname!: string;

  @ApiProperty({ 
    description: 'Google/42 girişinden dönen 15 dakikalık geçici token',
    example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...'
  })
  @IsString()
  @IsNotEmpty()
  temporaryToken!: string;
}