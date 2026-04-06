import { Injectable, NotFoundException, Inject, forwardRef, OnModuleInit, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Notification, NotificationType } from './entities/notification.entity';
import { EventsGateway } from '../events/events.gateway';

@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);

  constructor(
    @InjectRepository(Notification)
    private readonly notificationsRepo: Repository<Notification>,
    @Inject(forwardRef(() => EventsGateway))
    private readonly eventsGateway: EventsGateway,
  ) {}
  
  private getPagination(page: number, limit: number) {
    const safePage = Math.max(1, Number(page) || 1);
    const safeLimit = Math.min(50, Math.max(1, Number(limit) || 20));
    return { skip: (safePage - 1) * safeLimit, take: safeLimit };
  }
  
  async onModuleInit() {
    try {
        const result = await this.notificationsRepo.update(
            { type: 'FOLLOW' as any }, 
            { type: NotificationType.FRIEND_REQUEST }
        );
        if (result.affected && result.affected > 0) {
            this.logger.log(`[Migration] ${result.affected} adet legacy 'FOLLOW' bildirimi 'FRIEND_REQUEST' olarak güncellendi.`);
        }
    } catch (error) {
        this.logger.error('[Migration] Bildirim migrasyonu başarısız:', error.message);
    }
  }

  async createNotification(recipientId: number, senderId: number, type: NotificationType, postId?: number, friendRequestId?: number) {
    if (recipientId === senderId) {
      return;
    }

    const existing = await this.notificationsRepo.findOne({
      where: { 
        recipient_id: recipientId, 
        sender_id: senderId, 
        type, 
        post_id: postId || undefined,
        is_read: false 
      }
    });
    
    if (existing) {
      return;
    }

    const notification = this.notificationsRepo.create({
      recipient_id: recipientId,
      sender_id: senderId,
      type,
      post_id: postId,
      friend_request_id: friendRequestId
    });

    const savedNotification = await this.notificationsRepo.save(notification);

    const notificationWithSender = await this.notificationsRepo.findOne({
      where: { id: savedNotification.id },
      relations: ['sender'],
      select: {
        sender: { id: true, username: true, nickname: true, avatar_url: true }
      }
    });

    if (this.eventsGateway.sendToUser) {
        this.eventsGateway.sendToUser(recipientId, 'newNotification', notificationWithSender);
    }
    this.eventsGateway.broadcast('notificationUpdated', { userId: recipientId });

    return savedNotification;
  }

  async getUserNotifications(userId: number, page: number = 1, limit: number = 20) {
    const { skip, take } = this.getPagination(page, limit);

    return await this.notificationsRepo.find({
      where: { recipient_id: userId },
      relations: ['sender'],
      select: {
        sender: { id: true, username: true, nickname: true, avatar_url: true }
      },
      order: { created_at: 'DESC' },
      skip: skip,
      take: take,
    });
  }

  async markAsRead(notificationId: number, userId: number) {
    const notification = await this.notificationsRepo.findOne({ where: { id: notificationId } });
    if (!notification || notification.recipient_id !== userId) {
        throw new NotFoundException('Bildirim bulunamadı.');
    }

    notification.is_read = true;
    const savedNotification = await this.notificationsRepo.save(notification);

    this.eventsGateway.broadcast('notificationUpdated', { userId: userId });

    return savedNotification;
  }

  async markAllAsRead(userId: number) {
    await this.notificationsRepo.update({ recipient_id: userId, is_read: false }, { is_read: true });
  
    this.eventsGateway.broadcast('notificationUpdated', { userId: userId });

    return { success: true, message: 'Tüm bildirimler okundu olarak işaretlendi.' };
  }

  async deleteAll(userId: number) {
    await this.notificationsRepo.delete({ recipient_id: userId });
    this.eventsGateway.broadcast('notificationUpdated', { userId: userId });

    return { success: true, message: 'Tüm bildirimler silindi.' };
  }
}