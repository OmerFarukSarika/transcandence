import { Injectable, NotFoundException, BadRequestException, forwardRef, Inject } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Friendship, FriendshipStatus } from './entities/friendship.entity';
import { User } from './entities/user.entity';
import { Notification } from '../notifications/entities/notification.entity';
import { EventsGateway } from '../events/events.gateway';
import { NotificationsService } from '../notifications/notifications.service';
import { NotificationType } from '../notifications/entities/notification.entity';

@Injectable()
export class FriendshipService {
  constructor(
    @InjectRepository(Friendship)
    private readonly friendshipRepo: Repository<Friendship>,
    @InjectRepository(Notification)
    private readonly notificationsRepo: Repository<Notification>,
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
    @Inject(forwardRef(() => EventsGateway))
    private readonly eventsGateway: EventsGateway,
    @Inject(forwardRef(() => NotificationsService))
    private readonly notificationsService: NotificationsService,
  ) {}

  private getPagination(page: number, limit: number) {
    const safePage = Math.max(1, Number(page) || 1);
    const safeLimit = Math.min(50, Math.max(1, Number(limit) || 20));
    return { skip: (safePage - 1) * safeLimit, take: safeLimit };
  }

  async sendFriendRequest(senderId: number, receiverNickname: string) {
    const receiver = await this.userRepo.findOne({ where: { nickname: receiverNickname } });
    if (!receiver) throw new NotFoundException('Kullanıcı bulunamadı.');
    
    const receiverId = receiver.id;

    if (senderId === receiverId) {
      throw new BadRequestException('Kendinize arkadaşlık isteği gönderemezsiniz.');
    }

    return await this.friendshipRepo.manager.transaction(async (manager) => {
      const existingRequest = await manager.findOne(Friendship, {
        where: [
          { user_id: senderId, friend_id: receiverId },
          { user_id: receiverId, friend_id: senderId },
        ],
      });

      if (existingRequest) {
        if (existingRequest.status === FriendshipStatus.ACCEPTED) {
          throw new BadRequestException('Bu kullanıcı ile zaten arkadaşsınız.');
        }
        throw new BadRequestException('Mevcut bir arkadaşlık isteği zaten var.');
      }

      const friendship = manager.create(Friendship, {
        user_id: senderId,
        friend_id: receiverId,
        status: FriendshipStatus.PENDING,
      });

      const savedFriendship = await manager.save(Friendship, friendship);

      await this.notificationsService.createNotification(
        receiverId,
        senderId,
        NotificationType.FRIEND_REQUEST,
        undefined,
        savedFriendship.id
      );

      return savedFriendship;
    });
  }

  async acceptFriendRequest(receiverId: number, requestId: number) {
    const request = await this.friendshipRepo.findOne({ 
      where: { id: requestId, friend_id: receiverId, status: FriendshipStatus.PENDING },
      relations: ['sender']
    });

    if (!request) throw new NotFoundException('İstek bulunamadı.');

    request.status = FriendshipStatus.ACCEPTED;
    await this.friendshipRepo.save(request);

    // 🚨 HATA 1 ÇÖZÜLDÜ: Güvenli Enum Kullanımı
    await this.notificationsService.createNotification(
      request.user_id,
      receiverId,
      NotificationType.FRIEND_ACCEPT
    );

    this.eventsGateway.sendToUser(request.user_id, 'friendRequestAccepted', { friend: { id: receiverId } });

    await this.notificationsRepo.delete({ 
      recipient_id: receiverId, 
      friend_request_id: requestId, 
      type: NotificationType.FRIEND_REQUEST 
    });

    return { success: true, message: 'Arkadaşlık isteği kabul edildi.' };
  }

  async declineFriendRequest(receiverId: number, requestId: number) {
    const request = await this.friendshipRepo.findOne({ 
      where: { id: requestId, friend_id: receiverId, status: FriendshipStatus.PENDING } 
    });
    if (!request) throw new NotFoundException('İstek bulunamadı.');

    request.status = FriendshipStatus.DECLINED;
    await this.friendshipRepo.save(request);

    await this.notificationsRepo.delete({ 
      recipient_id: receiverId, 
      friend_request_id: requestId, 
      type: NotificationType.FRIEND_REQUEST
    });

    return { success: true, message: 'Arkadaşlık isteği reddedildi.' };
  }

  async removeFriend(userId: number, friendNickname: string) {
    const friend = await this.userRepo.findOne({ where: { nickname: friendNickname } });
    if (!friend) throw new NotFoundException('Kullanıcı bulunamadı.');

    // 🚨 HATA 4 ÇÖZÜLDÜ: Hayalet Bildirimleri Temizleme (Garbage Collector)
    const existing = await this.friendshipRepo.findOne({
      where: [
        { user_id: userId, friend_id: friend.id },
        { user_id: friend.id, friend_id: userId }
      ]
    });

    if (existing) {
        await this.friendshipRepo.remove(existing);
        
        // Eğer istek atıp geri çektiyse veya silindiyse, ona ait okunmamış bildirimleri de sil
        await this.notificationsRepo.delete({ 
            friend_request_id: existing.id, 
            type: NotificationType.FRIEND_REQUEST 
        });
    }

    return { success: true, message: 'İşlem başarılı.' };
  }

  async getFriendsList(nickname: string, page: number = 1, limit: number = 20) {
    const { skip, take } = this.getPagination(page, limit);
    
    const user = await this.userRepo.findOne({ where: { nickname } });
    if (!user) throw new NotFoundException('Kullanıcı bulunamadı.');

    const friendships = await this.friendshipRepo.find({
      where: [
        { user_id: user.id, status: FriendshipStatus.ACCEPTED },
        { friend_id: user.id, status: FriendshipStatus.ACCEPTED },
      ],
      relations: ['sender', 'receiver'],
      skip: skip,
      take: take,
    });

    return friendships.map(f => {
      const isSender = f.user_id === user.id;
      const friendData = isSender ? f.receiver : f.sender;
      return {
        id: friendData.id,
        nickname: friendData.nickname,
        username: friendData.username,
        avatar_url: friendData.avatar_url,
      };
    });
  }

  async getPendingRequests(userId: number, page: number = 1, limit: number = 20) {
    const { skip, take } = this.getPagination(page, limit);

    const pendingRequests = await this.friendshipRepo.find({
      where: { friend_id: userId, status: FriendshipStatus.PENDING },
      relations: ['sender'],
      skip: skip,
      take: take,
    });

    return pendingRequests.map(req => ({
      request_id: req.id,
      sender: {
        id: req.sender.id,
        nickname: req.sender.nickname,
        username: req.sender.username,
        avatar_url: req.sender.avatar_url,
      },
      created_at: req.created_at,
    }));
  }

  async getFriendshipStatus(userId: number, friendNickname: string) {
    const friend = await this.userRepo.findOne({ where: { nickname: friendNickname } });
    if (!friend) return { status: 'none' };
    if (userId === friend.id) return { status: 'self' };

    const friendship = await this.friendshipRepo.findOne({
      where: [
        { user_id: userId, friend_id: friend.id },
        { user_id: friend.id, friend_id: userId }
      ]
    });

    if (!friendship) return { status: 'none' };

    if (friendship.status === FriendshipStatus.ACCEPTED) return { status: 'accepted' };
    if (friendship.status === FriendshipStatus.PENDING) {
      return { 
        status: 'pending', 
        isSender: friendship.user_id === userId,
        requestId: friendship.id
      };
    }
    return { status: 'none' };
  }

  async getFriendsListById(userId: number) {
    const friendships = await this.friendshipRepo.find({
      where: [
        { user_id: userId, status: FriendshipStatus.ACCEPTED },
        { friend_id: userId, status: FriendshipStatus.ACCEPTED }
      ],
      relations: ['sender', 'receiver']
    });

    return friendships.map(f => f.user_id === userId ? f.receiver : f.sender);
  }

}