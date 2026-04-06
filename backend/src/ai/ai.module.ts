import { Module } from '@nestjs/common';
import { AiService } from './ai.service';
import { AiController } from './ai.controller';
import { UsersModule } from '../users/users.module'; // ★ AuthGuard → UsersService bağımlılığı

@Module({
  imports: [UsersModule], // ★ AuthGuard'ın UsersService'e erişebilmesi için
  controllers: [AiController],
  providers: [AiService],
  exports: [AiService],
})
export class AiModule {}