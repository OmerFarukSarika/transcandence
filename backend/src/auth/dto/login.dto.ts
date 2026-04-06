import { IsString, IsNotEmpty} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class LoginDto{
    @ApiProperty({ 
    example: 'ogokkaya', 
    description: 'Kullanıcının sisteme kayıtlı benzersiz adı' })

    @IsString()
    @IsNotEmpty({ message: 'Kullanıcı adı veya E-posta boş bırakılamaz.' })
    identifier!: string;

    @ApiProperty({ 
    example: '123456Aa!', 
    description: 'Kullanıcının şifresi (En az 6 karakter)'})

    @IsString()
    @IsNotEmpty({ message : 'Şifre boş bırakılamaz'})
    password: string;
}