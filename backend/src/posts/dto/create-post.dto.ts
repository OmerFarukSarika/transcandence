import { IsString, IsNotEmpty, MaxLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreatePostDto {
  @ApiProperty({ 
    description: 'Tweet içeriği (Maksimum 280 karakter)', 
    example: 'Bugün hava çok güzel, projeyi bitirmek üzereyim! 🚀' 
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(280, { message: 'Tweet 280 karakterden uzun olamaz!' })
  content: string;
}

/*bu DTO'nun içine authorId (Yazar ID'si) veya status (AI Onay Durumu) koymadık. Neden?
Çünkü biz Frontend'e (Kullanıcıya) asla güvenmeyiz!

Eğer DTO içine authorId koysaydık, kötü niyetli biri Postman üzerinden {"title": "Hack", "content": "Hack", "authorId": 5} yollayıp, 5 numaralı başka bir kullanıcının adına yazı paylaşabilirdi! 
Biz yazarın kim olduğunu adamın yolladığı JSON'dan değil, adamın kolundaki VIP Bileklikten (JWT Token'dan) okuyacağız.

Eğer DTO içine status koysaydık, adam {"status": "APPROVED"} yollayıp bizim AI kontrolümüzü bypass edebilirdi. Biz onu veritabanında otomatik PENDING olarak başlattık zaten.

*/