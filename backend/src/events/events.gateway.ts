import { WebSocketGateway, WebSocketServer, OnGatewayConnection, OnGatewayDisconnect, SubscribeMessage, MessageBody, ConnectedSocket } from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { JwtService } from '@nestjs/jwt';
import { Inject, forwardRef, Logger } from '@nestjs/common';
import { FriendshipService } from '../users/friendship.service';
import { ConfigService } from '@nestjs/config';
import { UsersService } from '../users/users.service';

@WebSocketGateway({
  cors: {
    origin: (origin: string, callback: (err: Error | null, allow?: boolean) => void) => {
      // Not: @WebSocketGateway decorator DI öncesi değerlendirilir,
      // bu nedenle burada process.env kullanımı zorunludur.
      // ConfigService henüz mevcut değildir.
      const frontendUrl = process.env.FRONTEND_URL || 'https://localhost';
      const allowedOrigins = [
        'http://localhost:5173',  // Geliştirici yedeği
        'http://localhost:3000',  // Geliştirici yedeği
        'https://localhost',      // Nginx SSL proxy (production/evaluation)
        'https://localhost:8443', // 42 ortamı (non-root port)
        frontendUrl,              // FRONTEND_URL env (dinamik override)
      ].filter((v, i, a) => v && a.indexOf(v) === i); // deduplicate

      // Origin yoksa veya listede varsa → izin ver
      // Ayrıca LAN IP'lerinden gelen istekleri de kabul et
      if (!origin || allowedOrigins.includes(origin) || /^https?:\/\/(localhost|(\d{1,3}\.){3}\d{1,3})(:\d+)?$/.test(origin)) {
        callback(null, true);
      } else {
        callback(new Error('WebSocket CORS engeli: Bu origin izinli değil.'));
      }
    },
    credentials: true,
  },
})
export class EventsGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  private readonly logger = new Logger(EventsGateway.name);
  private connectedUsers = new Map<number, string>();

  // WebSocket rate limiting: kullanıcı bazlı mesaj sayacı
  private messageCounters = new Map<number, { count: number; resetAt: number }>();
  private readonly WS_RATE_LIMIT = 30;       // max mesaj sayısı
  private readonly WS_RATE_WINDOW = 60000;   // 60 saniye penceresi

  constructor(
    private jwtService: JwtService,
    @Inject(forwardRef(() => FriendshipService))
    private friendshipService: FriendshipService,
    @Inject(forwardRef(() => UsersService))
    private usersService: UsersService,
    private configService: ConfigService
  ) {}

  private checkWsRateLimit(userId: number): boolean {
    const now = Date.now();
    const counter = this.messageCounters.get(userId);
    
    if (!counter || now > counter.resetAt) {
      this.messageCounters.set(userId, { count: 1, resetAt: now + this.WS_RATE_WINDOW });
      return true;
    }
    
    counter.count++;
    if (counter.count > this.WS_RATE_LIMIT) {
      this.logger.warn(`⚠️ WebSocket rate limit aşıldı: userId=${userId} (${counter.count}/${this.WS_RATE_LIMIT})`);
      return false;
    }
    
    return true;
  }

  async handleConnection(client: Socket) {
    try {
      const token = client.handshake.auth.token?.split(' ')[1] || client.handshake.headers.authorization?.split(' ')[1];
      
      if (!token) {
        client.disconnect();
        return;
      }

      const payload = this.jwtService.verify(token);
      const userId = payload.sub || payload.id;

      const user = await this.usersService.findOne(userId);
      if (!user) {
        this.logger.warn(`🔴 Silinmiş kullanıcı WebSocket'e girmeye çalıştı: ${userId}`);
        client.disconnect();
        return;
      }
      
      if (user.is_banned) {
        this.logger.warn(`🛑 BANLI KULLANICI REDDEDİLDİ! WebSocket erişimi engellendi: ${user.username} (ID: ${userId})`);
        client.emit('error', { message: 'Hesabınız banlanmıştır. Canlı sisteme bağlanamazsınız.' });
        client.disconnect();
        return;
      }

      this.connectedUsers.set(userId, client.id);
      this.logger.log(`🟢 Kullanıcı bağlandı: ${userId} (Socket: ${client.id})`);
      
      // Sadece arkadaşlarının onlineUsers listesine eklet
      const friends = await this.friendshipService.getFriendsListById(userId);
      friends.forEach(friend => {
        this.sendToUser(friend.id, 'userOnline', { userId });
      });

    } catch (error) {
      this.logger.warn('🔴 Geçersiz Socket bağlantısı denemesi');
      client.disconnect();
    }
  }

  handleDisconnect(client: Socket) {
    for (const [userId, socketId] of this.connectedUsers.entries()) {
      if (socketId === client.id) {
        this.connectedUsers.delete(userId);
        this.messageCounters.delete(userId);
        this.logger.log(`🔴 Kullanıcı çıktı: ${userId}`);
        
        // Sadece arkadaşlarına bildir
        this.friendshipService.getFriendsListById(userId).then(friends => {
          friends.forEach(friend => {
            this.sendToUser(friend.id, 'userOffline', { userId });
          });
        });
        break;
      }
    }
  }

  private getUserIdFromSocket(clientId: string): number | null {
    for (const [uid, sid] of this.connectedUsers.entries()) {
      if (sid === clientId) return uid;
    }
    return null;
  }

  @SubscribeMessage('getOnlineUsers')
  async handleGetOnlineUsers(@ConnectedSocket() client: Socket) {
    const currentUserId = this.getUserIdFromSocket(client.id);
    if (!currentUserId) return;

    // Rate limit kontrolü
    if (!this.checkWsRateLimit(currentUserId)) {
      client.emit('error', { message: 'Çok fazla istek gönderiyorsunuz, lütfen bekleyin.' });
      return;
    }

    // Sadece online olan arkadaşlarının listesini döndür
    const friends = await this.friendshipService.getFriendsListById(currentUserId);
    const onlineFriendIds = friends
      .filter(f => this.connectedUsers.has(f.id))
      .map(f => f.id);

    client.emit('onlineUsersList', onlineFriendIds);
  }

  @SubscribeMessage('checkUsersStatus')
  handleCheckUsersStatus(@ConnectedSocket() client: Socket, @MessageBody() userIds: number[]) {
    if (!userIds || !Array.isArray(userIds)){
      return;
    }

    const currentUserId = this.getUserIdFromSocket(client.id);
    if (currentUserId && !this.checkWsRateLimit(currentUserId)) {
      client.emit('error', { message: 'Çok fazla istek gönderiyorsunuz, lütfen bekleyin.' });
      return;
    }

    // Maksimum 100 kullanıcı kontrolü (büyük payload engeli)
    const limitedUserIds = userIds.slice(0, 100);

    const statusList = limitedUserIds.map(id => ({
      userId: id,
      isOnline: this.connectedUsers.has(id)
    }));

    client.emit('usersStatusResult', statusList);
  }

  isUserOnline(userId: number): boolean {
    return this.connectedUsers.has(userId);
  }

  sendToUser(userId: number, event: string, data: any) {
    const socketId = this.connectedUsers.get(userId);
    if (socketId) {
      try {
        this.server.to(socketId).emit(event, data);
      } catch (error) {
        this.logger.error(`sendToUser hatası (userId=${userId}, event=${event}): ${(error as Error).message}`);
      }
    }
  }

  broadcast(event: string, data: any) {
    this.logger.log(`📡 Broadcasting event: ${event}`);
    try {
      this.server.emit(event, data);
    } catch (error) {
      this.logger.error(`Broadcast hatası (event=${event}): ${(error as Error).message}`);
    }
  }
}