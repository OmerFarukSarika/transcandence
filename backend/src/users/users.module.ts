import { Module, forwardRef } from '@nestjs/common';
import { UsersService } from './users.service';
import { UsersController } from './users.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from './entities/user.entity';
import { Friendship } from './entities/friendship.entity';
import { Notification } from '../notifications/entities/notification.entity';
import { AdminLog } from './entities/admin-log.entity';
import { FriendshipService } from './friendship.service';
import { NotificationsModule } from '../notifications/notifications.module';
import { EventsModule } from '../events/events.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([User, Friendship, Notification, AdminLog]), 
    forwardRef(() => NotificationsModule),
    forwardRef(() => EventsModule),
  ],
  controllers: [UsersController],
  providers: [UsersService, FriendshipService],
  exports: [UsersService, FriendshipService]
})
export class UsersModule {}