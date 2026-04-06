import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsOptional, MaxLength, IsUrl, IsDateString, IsBoolean } from 'class-validator';
import { IsPastDate } from '../../utils/validators';

/**
 * 🛡️ Admin profil düzenleme DTO'su
 * Sadece izin verilen alanlar güncellenebilir.
 * is_banned, xp, level, api_key, role, password gibi tehlikeli alanlar KASITLI olarak eklenmemiştir.
 */
export class AdminEditUserDto {
  @ApiProperty({ description: 'Görünen isim', required: false })
  @IsOptional()
  @IsString()
  @MaxLength(30)
  username?: string;

  @ApiProperty({ description: 'Biyografi', required: false })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  bio?: string;

  @ApiProperty({ description: 'Ülke', required: false })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  country?: string;

  @ApiProperty({ description: 'Web sitesi URL', required: false })
  @IsOptional()
  @IsUrl({}, { message: 'Geçerli bir URL giriniz.' })
  website_url?: string;

  @ApiProperty({ description: 'Doğum tarihi', required: false })
  @IsOptional()
  @IsDateString({}, { message: 'Geçerli bir tarih giriniz (YYYY-MM-DD).' })
  @IsPastDate({ message: 'Doğum tarihi bugünden ileri bir tarih olamaz.' })
  birth_date?: string;

  @ApiProperty({ description: 'Doğum tarihini göster', required: false })
  @IsOptional()
  @IsBoolean()
  show_birth_date?: boolean;
}
