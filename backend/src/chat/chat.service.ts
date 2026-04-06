import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Not } from 'typeorm';
import { Conversation } from './entities/conversation.entity';
import { Message } from './entities/message.entity';
import { UsersService } from '../users/users.service';
import { EventsGateway } from '../events/events.gateway';

@Injectable()
export class ChatService {
  constructor(
    @InjectRepository(Conversation) private conversationRepo: Repository<Conversation>,
    @InjectRepository(Message) private messageRepo: Repository<Message>,
    private usersService: UsersService,
    private eventsGateway: EventsGateway,
  ) {}

  private getPagination(page: number, limit: number, maxLimit: number = 50) {
    const safePage = Math.max(1, Number(page) || 1);
    const safeLimit = Math.min(maxLimit, Math.max(1, Number(limit) || 20));
    return { skip: (safePage - 1) * safeLimit, take: safeLimit };
  }

  async sendMessage(senderId: number, receiverNickname: string, content: string) {
    const receiver = await this.usersService.findOneByNickname(receiverNickname);
    if (!receiver) {
      throw new NotFoundException('Kullanıcı bulunamadı.');
    }
    if (senderId === receiver.id) {
      throw new ForbiddenException('Kendinize mesaj gönderemezsiniz.');
    }

    let conversation = await this.conversationRepo.createQueryBuilder('conv')
      .where('(conv.user_one_id = :senderId AND conv.user_two_id = :receiverId)', { senderId, receiverId: receiver.id })
      .orWhere('(conv.user_one_id = :receiverId AND conv.user_two_id = :senderId)', { senderId, receiverId: receiver.id })
      .getOne();

    if (!conversation) {
      conversation = this.conversationRepo.create({ user_one: { id: senderId }, user_two: { id: receiver.id } });
      conversation = await this.conversationRepo.save(conversation);
    }

    const newMessage = this.messageRepo.create({
      content,
      conversation: { id: conversation.id },
      sender: { id: senderId },
      sender_id: senderId,
    });
    const savedMessage = await this.messageRepo.save(newMessage);

    await this.conversationRepo.update(conversation.id, { updated_at: new Date() });

    const sender = await this.usersService.findOne(senderId);
    savedMessage.sender = sender;
    (savedMessage as any).conversation_id = conversation.id;

    this.eventsGateway.sendToUser(receiver.id, 'newMessage', savedMessage);

    return savedMessage;
  }

  async getConversations(userId: number, page: number = 1, limit: number = 20) {
    const { skip, take } = this.getPagination(page, limit, 50);

    return await this.conversationRepo.createQueryBuilder('conv')
      .leftJoinAndSelect('conv.user_one', 'user_one')
      .leftJoinAndSelect('conv.user_two', 'user_two')
      .leftJoinAndSelect('conv.messages', 'message')
      .where('conv.user_one_id = :userId OR conv.user_two_id = :userId', { userId })
      .orderBy('conv.updated_at', 'DESC') 
      .addOrderBy('message.created_at', 'ASC')
      .skip(skip)
      .take(take)
      .getMany();
  }

  async getMessages(conversationId: number, userId: number, page: number = 1, limit: number = 50) {
    const conversation = await this.conversationRepo.findOne({
      where: { id: conversationId },
      relations: ['user_one', 'user_two'],
    });

    if (!conversation) {
      throw new NotFoundException('Sohbet bulunamadı.');
    }
    if (conversation.user_one.id !== userId && conversation.user_two.id !== userId) {
      throw new ForbiddenException('Bu sohbete erişim izniniz yok.');
    }

    const { skip, take } = this.getPagination(page, limit, 100);

    const messages = await this.messageRepo.find({
      where: { conversation: { id: conversationId } },
      relations: ['sender'],
      order: { created_at: 'DESC' }, 
      skip,
      take,
    });

    messages.reverse();

    const unreadMessagesIds = messages
      .filter(m => Number(m.sender_id) !== Number(userId) && !m.is_read)
      .map(m => m.id);

    if (unreadMessagesIds.length > 0) {
      await this.messageRepo.update(unreadMessagesIds, { is_read: true });

      const otherUserId = conversation.user_one.id === userId ? conversation.user_two.id : conversation.user_one.id;
      this.eventsGateway.sendToUser(otherUserId, 'messagesRead', {
        conversationId: conversation.id,
        readMessageIds: unreadMessagesIds 
      });
    }

    return messages;
  }

  async countUnreadMessages(userId: number) {
    return await this.messageRepo.count({
      where: [
        { conversation: { user_one: { id: userId } }, sender_id: Not(userId), is_read: false },
        { conversation: { user_two: { id: userId } }, sender_id: Not(userId), is_read: false },
      ],
    });
  }

  async markAsRead(conversationId: number, userId: number) {
    const conversation = await this.conversationRepo.findOne({ 
      where: { id: conversationId }, 
      relations: ['user_one', 'user_two'] 
    });
    
    if (!conversation) {
      throw new NotFoundException('Sohbet bulunamadı.');
    }

    const messages = await this.messageRepo.find({
      where: { conversation: { id: conversationId }, is_read: false },
      relations: ['sender'],
    });

    const unreadIds = messages.filter(m => Number(m.sender_id) !== Number(userId)).map(m => m.id);

    if (unreadIds.length > 0) {
      await this.messageRepo.update(unreadIds, { is_read: true });
      
      const otherUserId = conversation.user_one.id === userId ? conversation.user_two.id : conversation.user_one.id;
      this.eventsGateway.sendToUser(otherUserId, 'messagesRead', {
        conversationId: conversation.id,
        readMessageIds: unreadIds
      });
    }

    return { success: true, readCount: unreadIds.length };
  }
}