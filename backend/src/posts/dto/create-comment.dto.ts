import { IsString, IsNotEmpty, MaxLength, IsOptional, IsNumber } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateCommentDto {
  @ApiProperty({ description: 'Yorum içeriği', example: 'Bu gerçekten harika bir bakış açısı!' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(250, { message: 'Yorumunuz 250 karakterden uzun olamaz!' })
  content: string;

  @ApiProperty({ description: 'Yanıt veriliyorsa üst yorumun ID numarası', required: false })
  @IsOptional()
  @IsNumber()
  parentId?: number;
}