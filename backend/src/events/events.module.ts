import { Module, Global, forwardRef } from '@nestjs/common';
import { EventsGateway } from './events.gateway';
import { UsersModule } from '../users/users.module';

@Global()
@Module({
  imports: [
    forwardRef(() => UsersModule),
    // JwtModule AuthModule'de global: true ile kayıtlı, tekrar kayıt gereksiz
  ],
  providers: [EventsGateway],
  exports: [EventsGateway],
})
export class EventsModule {}