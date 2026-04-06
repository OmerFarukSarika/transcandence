import { Injectable, BadRequestException, NotFoundException, UnauthorizedException, Inject, forwardRef, Logger } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository, DataSource, In } from "typeorm";
import { CreateUserDto } from "./dto/create-user.dto";
import { UpdateUserDto } from "./dto/update-user.dto";
import { User } from './entities/user.entity';
import * as bcrypt from 'bcrypt';
import { Friendship, FriendshipStatus } from './entities/friendship.entity';
import { Notification, NotificationType } from '../notifications/entities/notification.entity';
import { AdminLog } from './entities/admin-log.entity';
import { NotificationsService } from '../notifications/notifications.service';
import { downloadExternalImage } from '../utils/file-helpers';
import { EventsGateway } from '../events/events.gateway';
import * as crypto from 'crypto';
import * as fs from 'fs';
import * as path from 'path';
import { MailerService } from '@nestjs-modules/mailer';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class UsersService {
  private readonly logger = new Logger(UsersService.name);

  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,

    @InjectRepository(Friendship)
    private readonly friendshipRepository: Repository<Friendship>,

    @InjectRepository(Notification)
    private readonly notificationRepository: Repository<Notification>,

    @InjectRepository(AdminLog)
    private readonly adminLogRepository: Repository<AdminLog>,

    @Inject(forwardRef(() => NotificationsService))
    private readonly notificationsService: NotificationsService,

    private dataSource: DataSource,

    @Inject(forwardRef(() => EventsGateway))
    private readonly eventsGateway: EventsGateway,

    private readonly mailerService: MailerService,
    private readonly configService: ConfigService,
  ) { }

  private getPagination(page: number, limit: number) {
    const safePage = Math.max(1, Number(page) || 1);
    const safeLimit = Math.min(50, Math.max(1, Number(limit) || 20));
    return { skip: (safePage - 1) * safeLimit, take: safeLimit };
  }

  private isValidDate(dateString: string): boolean {
    const regEx = /^\d{4}-\d{2}-\d{2}$/;
    return dateString.match(regEx) != null;
  }

  async create(createUserDto: CreateUserDto) {
    const normalizedNickname = createUserDto.nickname.toLowerCase();
    const existingNickname = await this.userRepository.findOne({ where: { nickname: normalizedNickname } });
    if (existingNickname) {
      throw new BadRequestException('Bu takma ad (@nickname) zaten alınmış.');
    }

    const existingEmail = await this.userRepository.findOne({ where: { email: createUserDto.email } });
    if (existingEmail) {
      throw new BadRequestException('Bu e-posta adresi sistemde zaten kayıtlı.');
    }

    const saltRounds = 10;
    const hashedPassword = await bcrypt.hash(createUserDto.password, saltRounds);

    const verificationToken = crypto.randomBytes(32).toString('hex');
    const hashedToken = crypto.createHash('sha256').update(verificationToken).digest('hex');

    const verificationExpires = new Date();
    verificationExpires.setHours(verificationExpires.getHours() + 24);

    const newUser = this.userRepository.create({
      username: createUserDto.username,
      nickname: normalizedNickname,
      email: createUserDto.email,
      password: hashedPassword,
      provider: 'local',
      is_email_verified: false,
      email_verification_token: hashedToken,
      email_verification_expires: verificationExpires,
      birth_date: createUserDto.birth_date,
      show_birth_date: createUserDto.show_birth_date,
      country: createUserDto.country,
      bio: createUserDto.bio,
      website_url: createUserDto.website_url,
    });

    const savedUser = await this.userRepository.save(newUser);
    this.eventsGateway.broadcast('systemAnalyticsUpdated', { action: 'new_user' });

    savedUser.email_verification_token = verificationToken;

    const { password, ...result } = savedUser;
    return result;
  }

  async verifyEmailToken(token: string) {
    const hashedToken = crypto.createHash('sha256').update(token).digest('hex');
    const user = await this.userRepository.findOne({ where: { email_verification_token: hashedToken } });
    if (!user) {
      throw new BadRequestException('Geçersiz veya süresi dolmuş bir doğrulama kodu!');
    }

    if (user.email_verification_expires && new Date() > user.email_verification_expires) {
      user.email_verification_token = null;
      user.email_verification_expires = null;
      await this.userRepository.save(user);
      throw new BadRequestException('Doğrulama linkinin süresi dolmuş. Lütfen yeni bir doğrulama maili isteyin.');
    }

    user.is_email_verified = true;
    user.email_verification_token = null;
    user.email_verification_expires = null;
    await this.userRepository.save(user);
    console.log('SUCCESS: Email verification complete for ID:', user.id);
    console.log('---------------------------------');

    return user;
  }

  async update(id: number, updateUserDto: UpdateUserDto) {
    const currentUser = await this.findOne(id);
    if (updateUserDto.nickname && updateUserDto.nickname.toLowerCase() !== currentUser.nickname) {
      const normalizedNickname = updateUserDto.nickname.toLowerCase();
      const nicknameExists = await this.userRepository.findOne({ where: { nickname: normalizedNickname } });
      if (nicknameExists) {
        throw new BadRequestException('Bu takma ad zaten alınmış.');
      }
      updateUserDto.nickname = normalizedNickname;
    }

    if (updateUserDto.password) {
      updateUserDto.password = await bcrypt.hash(updateUserDto.password, 10);
    }

    await this.userRepository.update(id, updateUserDto);
    return await this.findOne(id);
  }

  async findByIdentifier(identifier: string) {
    return this.userRepository.findOne({ where: [{ email: identifier }, { nickname: identifier.toLowerCase() }] });
  }

  async createOAuthUser(nickname: string, username: string, email: string, provider: string, provider_id: string, avatar_url?: string) {
    let finalAvatar = avatar_url || '/uploads/avatars/default.png';
    if (avatar_url && avatar_url.startsWith('http')) {
      const localPath = await downloadExternalImage(avatar_url, 'uploads/avatars');
      if (localPath) {
        finalAvatar = localPath;
      }
    }
    const newUser = this.userRepository.create({
      nickname: nickname.toLowerCase(),
      username,
      email,
      provider,
      provider_id,
      avatar_url: finalAvatar,
      is_email_verified: true,
      email_verification_token: null
    });
    const savedUser = await this.userRepository.save(newUser);
    this.eventsGateway.broadcast('systemAnalyticsUpdated', { action: 'new_user_oauth' });
    return savedUser;
  }

  async findOne(id: number) {
    const user = await this.userRepository.findOne({ where: { id } });
    if (!user) {
      throw new NotFoundException(`ID numarası #${id} olan kullanıcı bulunamadı.`);
    }
    return user;
  }

  async findAll(page: number = 1, limit: number = 20) {
    const { skip, take } = this.getPagination(page, limit);
    return await this.userRepository.find({
      select: ['id', 'username', 'nickname', 'email', 'avatar_url', 'role', 'xp', 'level', 'is_banned', 'created_at'],
      skip,
      take,
      order: { created_at: 'DESC' }
    });
  }

  async findOneByNickname(nickname: string) {
    return this.userRepository.findOne({ where: { nickname: nickname.toLowerCase() } });
  }

  async findOneByEmail(email: string) {
    return this.userRepository.findOne({ where: { email } });
  }

  async changePassword(userId: number, currentPassword: string, newPassword: string) {
    const user = await this.userRepository.findOne({ where: { id: userId } });
    if (!user) {
      throw new NotFoundException('Kullanıcı bulunamadı.');
    }

    if (user.password) {
      if (!currentPassword) {
        throw new BadRequestException('Şifrenizi değiştirmek için mevcut şifrenizi girmelisiniz.');
      }
      const isMatch = await bcrypt.compare(currentPassword, user.password);
      if (!isMatch) {
        throw new BadRequestException('Mevcut şifrenizi yanlış girdiniz!');
      }

      const isSame = await bcrypt.compare(newPassword, user.password);
      if (isSame) {
        throw new BadRequestException('Yeni şifreniz, eski şifrenizle aynı olamaz!');
      }
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);
    await this.userRepository.update(userId, {
      password: hashedPassword,
      token_version: user.token_version + 1
    });

    return { message: user.password ? 'Şifreniz başarıyla güncellendi!' : 'Şifreniz başarıyla oluşturuldu!' };
  }

  async setTwoFactorAuthenticationSecret(secret: string, userId: number) {
    return this.userRepository.update(userId, { two_fa_secret: secret });
  }

  async turnOnTwoFactorAuthentication(userId: number) {
    return this.userRepository.update(userId, { is_two_fa_enabled: true });
  }

  async turnOffTwoFactorAuthentication(userId: number) {
    return this.userRepository.update(userId, { is_two_fa_enabled: false, two_fa_secret: null });
  }

  async updateAvatar(userId: number, avatarUrl: string) {
    const user = await this.findOne(userId);
    if (user.avatar_url && user.avatar_url !== '/uploads/avatars/default.png' && !user.avatar_url.startsWith('http')) {
      const oldPath = path.join(process.cwd(), user.avatar_url.startsWith('/') ? user.avatar_url.slice(1) : user.avatar_url);
      try {
        fs.unlinkSync(oldPath);
      }
      catch (e) { }
    }
    await this.userRepository.update(userId, { avatar_url: avatarUrl });
    return { avatar_url: avatarUrl };
  }

  async updateBanner(userId: number, bannerUrl: string | null) {
    const user = await this.findOne(userId);
    if (user.banner_url && !user.banner_url.startsWith('http')) {
      const oldPath = path.join(process.cwd(), user.banner_url.startsWith('/') ? user.banner_url.slice(1) : user.banner_url);
      try { fs.unlinkSync(oldPath); } catch (e) { }
    }
    await this.userRepository.update(userId, { banner_url: bannerUrl });
    return { banner_url: bannerUrl };
  }

  async deleteBanner(userId: number) {
    const user = await this.findOne(userId);
    if (user?.banner_url) {
      this.safeDeleteFile(user.banner_url);
    }
    await this.userRepository.update(userId, { banner_url: null });
    return { banner_url: null };
  }

  async deleteAvatar(userId: number) {
    const user = await this.findOne(userId);
    if (user?.avatar_url && user.avatar_url !== '/uploads/avatars/default.png') {
      this.safeDeleteFile(user.avatar_url);
    }
    await this.userRepository.update(userId, { avatar_url: '/uploads/avatars/default.png' });
    return { avatar_url: '/uploads/avatars/default.png' };
  }

  private safeDeleteFile(fileUrl: string) {
    try {
      if (!fileUrl || fileUrl.startsWith('http')) {
        return;
      }
      const filePath = path.join(process.cwd(), fileUrl);
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
    }
    catch (error) {
      this.logger.error(`Dosya silme hatası (${fileUrl}):`, (error as Error).message);
    }
  }

  async remove(id: number) {
    await this.userRepository.delete(id);
    this.eventsGateway.broadcast('systemAnalyticsUpdated', { action: 'user_deleted' });
    return { mesaj: `Kullanıcı (#${id}) silindi.` };
  }

  async getSuggestions(currentUserId: number) {
    const allRelationships = await this.friendshipRepository.find({
      where: [{ user_id: Number(currentUserId) }, { friend_id: Number(currentUserId) }]
    });

    const friendIds = allRelationships.map(f =>
      Number(f.user_id) === Number(currentUserId) ? Number(f.friend_id) : Number(f.user_id)
    );
    const excludeIds = [...new Set([...friendIds, Number(currentUserId)])];

    const acceptedFriendIds = allRelationships
      .filter(f => f.status === FriendshipStatus.ACCEPTED)
      .map(f => Number(f.user_id) === Number(currentUserId) ? Number(f.friend_id) : Number(f.user_id));

    let suggestedUsers: any[] = [];

    if (acceptedFriendIds.length > 0) {
      const mutuals = await this.dataSource.query(`
        SELECT 
          CASE WHEN f.user_id = ANY($1) THEN f.friend_id ELSE f.user_id END AS suggested_id,
          COUNT(*) as mutual_friends
        FROM friendships f
        WHERE f.status = 'accepted'
          AND (f.user_id = ANY($1) OR f.friend_id = ANY($1))
        GROUP BY suggested_id
      `, [acceptedFriendIds]);

      const validMutuals = mutuals
        .filter((m: any) => !excludeIds.includes(Number(m.suggested_id)))
        .sort((a: any, b: any) => Number(b.mutual_friends) - Number(a.mutual_friends))
        .slice(0, 10);

      if (validMutuals.length > 0) {
        const users = await this.userRepository.find({
          where: { id: In(validMutuals.map((m: any) => Number(m.suggested_id))) },
          select: ['id', 'username', 'nickname', 'avatar_url', 'bio']
        });
        suggestedUsers = users.map(u => ({
          ...u,
          mutual_friends: parseInt(validMutuals.find((m: any) => Number(m.suggested_id) === u.id).mutual_friends, 10)
        }));
      }
    }

    if (suggestedUsers.length < 5) {
      const finalExcludeIds = [...excludeIds, ...suggestedUsers.map(u => u.id)];
      const discoveryUsers = await this.userRepository.createQueryBuilder('user')
        .where('user.id NOT IN (:...finalExcludeIds)', { finalExcludeIds })
        .andWhere('user.is_banned = false')
        .select(['user.id', 'user.username', 'user.nickname', 'user.avatar_url', 'user.bio'])
        .orderBy('RANDOM()')
        .take(10 - suggestedUsers.length)
        .getMany();

      suggestedUsers = [...suggestedUsers, ...discoveryUsers.map(u => ({ ...u, mutual_friends: 0 }))];
    }

    return suggestedUsers.sort((a, b) => b.mutual_friends - a.mutual_friends);
  }

  async getUserStats(nickname: string) {
    const user = await this.findOneByNickname(nickname);
    if (!user) {
      throw new NotFoundException('Kullanıcı bulunamadı.');
    }

    const result = await this.dataSource.query(`
      SELECT 
        COUNT(p.id) as total_posts, 
        COALESCE(SUM((SELECT COUNT(*) FROM likes l WHERE l.post_id = p.id)), 0) as total_likes 
      FROM posts p 
      WHERE p.author_id = $1 AND p.status = 'APPROVED'
    `, [user.id]);

    const friendsResult = await this.dataSource.query(`
      SELECT COUNT(*) as total_friends 
      FROM friendships 
      WHERE (user_id = $1 OR friend_id = $1) AND status = 'accepted'
    `, [user.id]);

    return {
      joined_date: user.created_at,
      total_posts: parseInt(result[0]?.total_posts || '0', 10),
      total_likes: parseInt(result[0]?.total_likes || '0', 10),
      total_friends: parseInt(friendsResult[0]?.total_friends || '0', 10)
    };
  }

  async getUserAdvancedAnalytics(userId: number, periodInDays: number, startDate?: string, endDate?: string) {
    let timeFilter = '';
    let timeFilterLikes = '';
    let queryParams: any[] = [userId];
    let days = 0;

    if (startDate && endDate && this.isValidDate(startDate) && this.isValidDate(endDate)) {
      timeFilter = `AND created_at BETWEEN $2 AND $3`;
      timeFilterLikes = `AND l.created_at BETWEEN $2 AND $3`;
      queryParams.push(`${startDate} 00:00:00`, `${endDate} 23:59:59`);
    }
    else {
      const validPeriods = [0, 7, 14, 30];
      days = validPeriods.includes(Number(periodInDays)) ? Number(periodInDays) : 0;
      if (days > 0) {
        timeFilter = `AND created_at >= NOW() - make_interval(days => $2)`;
        timeFilterLikes = `AND l.created_at >= NOW() - make_interval(days => $2)`;
        queryParams.push(days);
      }
    }

    const kpi = await this.dataSource.query(`SELECT (SELECT COUNT(*) FROM posts WHERE author_id = $1 ${timeFilter}) as new_posts, (SELECT COUNT(*) FROM likes l JOIN posts p ON l.post_id = p.id WHERE p.author_id = $1 ${timeFilterLikes}) as new_likes, (SELECT COUNT(*) FROM friendships WHERE (user_id = $1 OR friend_id = $1) AND status = 'accepted' ${timeFilter}) as new_friends`, queryParams);
    const engagementOverTime = await this.dataSource.query(`SELECT TO_CHAR(l.created_at, 'YYYY-MM-DD') as date, COUNT(*) as count FROM likes l JOIN posts p ON l.post_id = p.id WHERE p.author_id = $1 ${timeFilterLikes} GROUP BY TO_CHAR(l.created_at, 'YYYY-MM-DD') ORDER BY date ASC`, queryParams);
    const friendGrowth = await this.dataSource.query(`SELECT TO_CHAR(created_at, 'YYYY-MM-DD') as date, COUNT(*) as count FROM friendships WHERE (user_id = $1 OR friend_id = $1) AND status = 'accepted' ${timeFilter} GROUP BY TO_CHAR(created_at, 'YYYY-MM-DD') ORDER BY date ASC`, queryParams);
    const contentMix = await this.dataSource.query(`SELECT sentiment, COUNT(*) as count FROM posts WHERE author_id = $1 ${timeFilter} GROUP BY sentiment`, queryParams);
    const popularDays = await this.dataSource.query(`SELECT TRIM(TO_CHAR(created_at, 'Day')) as day, COUNT(*) as count FROM posts WHERE author_id = $1 ${timeFilter} GROUP BY TRIM(TO_CHAR(created_at, 'Day'))`, queryParams);

    return {
      period: (startDate && endDate && this.isValidDate(startDate)) ? `${startDate}_to_${endDate}` : Number(days),
      kpi: { new_posts: parseInt(kpi[0]?.new_posts || '0', 10), new_likes: parseInt(kpi[0]?.new_likes || '0', 10), new_friends: parseInt(kpi[0]?.new_friends || '0', 10) },
      charts: { engagement: engagementOverTime.map((e: any) => ({ date: e.date, likes: parseInt(e.count, 10) })), friend_growth: friendGrowth.map((f: any) => ({ date: f.date, count: parseInt(f.count, 10) })), content_mix: contentMix.map((c: any) => ({ type: c.sentiment || 'Neutral', value: parseInt(c.count, 10) })), popular_days: popularDays.map((p: any) => ({ day: p.day, count: parseInt(p.count, 10) })) }
    };
  }

  async getSystemAdminStats(adminId: number, periodInDays: number = 0, startDate?: string, endDate?: string) {
    const admin = await this.findOne(adminId);
    if (admin.role !== 'admin') {
      throw new UnauthorizedException('Yetkisiz erişim!');
    }

    let timeFilter = '';
    let andTimeFilter = '';
    let queryParams: any[] = [];

    if (startDate && endDate && this.isValidDate(startDate) && this.isValidDate(endDate)) {
      timeFilter = `WHERE created_at BETWEEN $1 AND $2`;
      andTimeFilter = `AND created_at BETWEEN $1 AND $2`;
      queryParams.push(`${startDate} 00:00:00`, `${endDate} 23:59:59`);
    }
    else {
      const days = [0, 7, 14, 30].includes(Number(periodInDays)) ? Number(periodInDays) : 0;
      if (days > 0) {
        timeFilter = `WHERE created_at >= NOW() - make_interval(days => $1)`;
        andTimeFilter = `AND created_at >= NOW() - make_interval(days => $1)`;
        queryParams.push(days);
      }
    }

    const kpi = await this.dataSource.query(`SELECT (SELECT COUNT(*) FROM users ${timeFilter}) as total_users, (SELECT COUNT(*) FROM users WHERE is_banned = true ${andTimeFilter}) as banned_users, (SELECT COUNT(*) FROM posts ${timeFilter}) as total_posts, (SELECT COUNT(*) FROM comments ${timeFilter}) as total_comments, (SELECT COUNT(*) FROM likes ${timeFilter}) as total_likes, (SELECT COUNT(*) FROM friendships WHERE status = 'accepted' ${andTimeFilter}) as total_friends`, queryParams);
    const emotionalState = await this.dataSource.query(`SELECT sentiment, COUNT(*) as count FROM posts WHERE sentiment IS NOT NULL ${andTimeFilter} GROUP BY sentiment`, queryParams);

    return {
      period: (startDate && endDate && this.isValidDate(startDate)) ? `${startDate}_to_${endDate}` : (periodInDays === 0 ? 'all_time' : `${periodInDays}_days`),
      kpi: { total_users: parseInt(kpi[0]?.total_users || '0', 10), banned_users: parseInt(kpi[0]?.banned_users || '0', 10), total_posts: parseInt(kpi[0]?.total_posts || '0', 10), total_comments: parseInt(kpi[0]?.total_comments || '0', 10), total_likes: parseInt(kpi[0]?.total_likes || '0', 10), total_friends: parseInt(kpi[0]?.total_friends || '0', 10) },
      emotional_map: emotionalState.map((e: any) => ({ sentiment: e.sentiment, count: parseInt(e.count, 10) }))
    };
  }

  async getPendingAppeals(adminId: number, page: number = 1, limit: number = 50) {
    const executor = await this.findOne(adminId);
    if (!['admin', 'moderator'].includes(executor.role)) {
      throw new UnauthorizedException('Yetkisiz erişim!');
    }
    const { skip, take } = this.getPagination(page, limit);
    return this.userRepository.find({ where: { ban_appeal_status: 'pending', is_banned: true }, select: ['id', 'username', 'nickname', 'avatar_url', 'ban_appeal_text', 'created_at'], skip, take, order: { created_at: 'ASC' } });
  }

  async submitBanAppeal(userId: number, appealText: string) {
    const user = await this.findOne(userId);
    if (!user.is_banned) {
      throw new BadRequestException('Hesabınız banlı değil.');
    }
    user.ban_appeal_text = appealText;
    user.ban_appeal_status = 'pending';
    await this.userRepository.save(user);
    return { message: 'İtiraz iletildi.' };
  }

  async getTargetUserAnalyticsAsAdmin(adminId: number, targetNickname: string, period: number) {
    const admin = await this.findOne(adminId);
    if (admin.role !== 'admin') {
      throw new UnauthorizedException('Yetkisiz erişim!');
    }
    const targetUser = await this.findOneByNickname(targetNickname);
    if (!targetUser) {
      throw new NotFoundException('Kullanıcı bulunamadı.');
    }
    const stats = await this.getUserAdvancedAnalytics(targetUser.id, period);
    return { message: `@${targetUser.nickname} analizi:`, target_user: { id: targetUser.id, username: targetUser.username, avatar_url: targetUser.avatar_url }, ...stats };
  }

  async setResetToken(userId: number, token: string, expires: Date) {
    const hashedToken = crypto.createHash('sha256').update(token).digest('hex');
    await this.userRepository.update(userId, { reset_password_token: hashedToken, reset_password_expires: expires });
  }

  async findByResetToken(token: string) {
    const hashedToken = crypto.createHash('sha256').update(token).digest('hex');
    return this.userRepository.findOne({ where: { reset_password_token: hashedToken } });
  }

  async updatePasswordAndClearToken(userId: number, newPassword: string) {
    const hashedPassword = await bcrypt.hash(newPassword, 10);
    const user = await this.findOne(userId);
    // 🚨 GÜVENLİK YAMASI: Şifre sıfırlandığı an eski token'ları öldür!
    await this.userRepository.update(userId, {
      password: hashedPassword,
      reset_password_token: null,
      reset_password_expires: null,
      token_version: user.token_version + 1
    });
  }

  async getAdminUserList(adminId: number, query: { page: number, limit: number, search?: string, role?: string, status?: string }) {
    const executor = await this.findOne(adminId);
    if (!['admin', 'moderator'].includes(executor.role)) {
      throw new UnauthorizedException('Yetkisiz erişim!');
    }
    const { page, limit, search, role, status } = query;
    const { skip, take } = this.getPagination(page, limit);
    const qb = this.userRepository.createQueryBuilder('user').select(['user.id', 'user.username', 'user.nickname', 'user.email', 'user.avatar_url', 'user.role', 'user.is_banned', 'user.created_at']);

    if (search) {
      qb.andWhere('(user.username ILIKE :search OR user.nickname ILIKE :search OR user.email ILIKE :search)', { search: `%${search}%` });
    }
    if (role) {
      qb.andWhere('user.role = :role', { role });
    }
    if (status === 'banned') {
      qb.andWhere('user.is_banned = true');
    }
    else if (status === 'active') {
      qb.andWhere('user.is_banned = false');
    }

    qb.orderBy('user.created_at', 'DESC').skip(skip).take(take);
    const [users, total] = await qb.getManyAndCount();
    return { users, total, page, totalPages: Math.ceil(total / limit) || 1 };
  }

  async toggleBanUser(adminId: number, targetNickname: string, reason?: string) {
    const executor = await this.findOne(adminId);
    if (!['admin', 'moderator'].includes(executor.role)) {
      throw new UnauthorizedException('Yetkisiz erişim!');
    }

    const targetUser = await this.findOneByNickname(targetNickname);
    if (!targetUser) {
      throw new UnauthorizedException('Kullanıcı bulunamadı!');
    }

    if (targetUser.id === executor.id) {
      throw new BadRequestException('Kendinize işlem yapamazsınız!');
    }

    if (executor.role === 'moderator' && ['admin', 'moderator'].includes(targetUser.role)) {
      throw new UnauthorizedException('Yetki Aşımı: Sistem yöneticilerine veya diğer moderatörlere işlem uygulayamazsınız!');
    }

    targetUser.is_banned = !targetUser.is_banned;
    targetUser.ban_reason = targetUser.is_banned ? (reason || 'Kural ihlali.') : null;
    targetUser.ban_appeal_status = 'none';
    targetUser.ban_appeal_text = null;
    await this.userRepository.save(targetUser);

    await this.adminLogRepository.save({
      admin_id: executor.id, admin_nickname: executor.nickname, action: targetUser.is_banned ? 'ban_user' : 'unban_user',
      target: `@${targetUser.nickname}`, details: `Sebep/Durum: ${targetUser.ban_reason || 'Ban açıldı'}`
    });

    this.eventsGateway.broadcast('systemAnalyticsUpdated', { action: 'ban_status_changed' });
    return { mesaj: targetUser.is_banned ? 'Banlandı' : 'Ban açıldı', is_banned: targetUser.is_banned };
  }

  async resolveBanAppeal(adminId: number, nickname: string, action: 'accept' | 'reject') {
    const executor = await this.findOne(adminId);
    if (!['admin', 'moderator'].includes(executor.role)) {
      throw new UnauthorizedException('Yetkisiz erişim!');
    }
    const user = await this.findOneByNickname(nickname);
    if (!user || !user.is_banned) {
      throw new NotFoundException('Geçerli banlı kullanıcı bulunamadı.');
    }

    if (action === 'accept') {
      user.is_banned = false;
      user.ban_appeal_status = 'none';
      user.ban_appeal_text = null;
    }
    else {
      user.ban_appeal_status = 'rejected';
    }
    await this.userRepository.save(user);

    await this.adminLogRepository.save({
      admin_id: executor.id, admin_nickname: executor.nickname, action: 'resolve_appeal',
      target: `@${user.nickname}`, details: `Sonuç: ${action}`
    });

    this.eventsGateway.broadcast('systemAnalyticsUpdated', { action: 'ban_appeal_resolved' });
    return { message: action === 'accept' ? 'Ban kaldırıldı.' : 'İtiraz reddedildi.' };
  }

  async changeUserRole(adminId: number, targetNickname: string, newRole: string) {
    const admin = await this.findOne(adminId);
    if (admin.role !== 'admin') {
      throw new UnauthorizedException('Sadece sistem yöneticileri (Admin) rütbe dağıtabilir!');
    }
    const targetUser = await this.findOneByNickname(targetNickname);
    if (!targetUser || targetUser.id === adminId) {
      throw new BadRequestException('Kullanıcı bulunamadı veya kendi rütbenizi değiştiremezsiniz!');
    }

    const validRoles = ['admin', 'moderator', 'user'];
    if (!validRoles.includes(newRole)) {
      throw new BadRequestException("Geçersiz rol! Geçerli roller: 'admin', 'moderator', 'user'");
    }

    targetUser.role = newRole;
    await this.userRepository.save(targetUser);

    await this.adminLogRepository.save({
      admin_id: admin.id, admin_nickname: admin.nickname, action: 'change_role',
      target: `@${targetUser.nickname}`, details: `Yeni Rütbe: ${newRole}`
    });

    this.eventsGateway.broadcast('systemAnalyticsUpdated', { action: 'user_role_changed' });
    return { message: 'Rütbe güncellendi!' };
  }

  async adminEditUserProfile(adminId: number, nickname: string, updates: Partial<UpdateUserDto>) {
    const admin = await this.findOne(adminId);
    if (admin.role !== 'admin') {
      throw new UnauthorizedException('Yetkisiz erişim!');
    }
    const target = await this.findOneByNickname(nickname);
    if (!target) {
      throw new NotFoundException('Kullanıcı bulunamadı.');
    }

    const allowedFields = ['username', 'bio', 'country', 'website_url', 'birth_date', 'show_birth_date', 'avatar_url', 'banner_url'];
    const safeUpdates: Record<string, any> = {};
    for (const key of allowedFields) {
      if (updates[key] !== undefined) {
        safeUpdates[key] = updates[key];
      }
    }
    Object.assign(target, safeUpdates);
    await this.userRepository.save(target);

    await this.adminLogRepository.save({
      admin_id: admin.id, admin_nickname: admin.nickname, action: 'edit_profile',
      target: `@${target.nickname}`, details: `Güncellenen alanlar: ${Object.keys(updates).join(', ')}`
    });

    this.eventsGateway.broadcast('systemAnalyticsUpdated', { action: 'user_profile_edited_by_admin' });
    return { message: 'Profil güncellendi.', user: target };
  }

  async adminDeleteUser(adminId: number, targetNickname: string) {
    const admin = await this.findOne(adminId);
    if (admin.role !== 'admin') {
      throw new UnauthorizedException('Yetkisiz erişim!');
    }
    const targetUser = await this.findOneByNickname(targetNickname);
    if (!targetUser || targetUser.role === 'admin' || targetUser.id === adminId) {
      throw new BadRequestException('Bu kullanıcı silinemez!');
    }

    await this.userRepository.remove(targetUser);

    await this.adminLogRepository.save({
      admin_id: admin.id, admin_nickname: admin.nickname, action: 'delete_user',
      target: `@${targetNickname}`, details: 'Hesap kalıcı olarak silindi.'
    });

    this.eventsGateway.broadcast('systemAnalyticsUpdated', { action: 'user_deleted_by_admin' });
    return { message: 'Kullanıcı silindi.' };
  }

  async getAdminLogs(adminId: number, page: number = 1, limit: number = 50) {
    const admin = await this.findOne(adminId);
    if (admin.role !== 'admin') {
      throw new UnauthorizedException('Yetkisiz erişim!');
    }

    const { skip, take } = this.getPagination(page, limit);
    const [logs, total] = await this.adminLogRepository.findAndCount({
      order: { created_at: 'DESC' }, skip, take
    });

    return { logs, total, page, totalPages: Math.ceil(total / limit) || 1 };
  }

  async sendBroadcast(adminId: number, title: string, messageText: string) {
    const admin = await this.findOne(adminId);
    if (admin.role !== 'admin') {
      throw new UnauthorizedException('Yetkisiz erişim!');
    }

    const activeUsers = await this.userRepository.find({ where: { is_banned: false }, select: ['id'] });
    const fullMessage = `[${title}] ${messageText}`;

    const notifications = activeUsers.map(user => this.notificationRepository.create({
      recipient_id: user.id,
      sender_id: admin.id,
      type: NotificationType.SYSTEM,
      message: fullMessage
    }));
    await this.notificationRepository.save(notifications, { chunk: 500 });

    this.eventsGateway.broadcast('newNotification', {
      type: 'SYSTEM',
      message: fullMessage,
      sender: { username: 'Sistem Yöneticisi', avatar_url: admin.avatar_url }
    });

    await this.adminLogRepository.save({
      admin_id: admin.id, admin_nickname: admin.nickname, action: 'broadcast',
      target: 'All Active Users', details: `Başlık: ${title}`
    });

    return { message: `Duyuru ${activeUsers.length} kullanıcıya başarıyla gönderildi.`, recipients: activeUsers.length };
  }

  async getTargetUserContentHistory(adminId: number, targetNickname: string, page: number = 1, limit: number = 20) {
    const executor = await this.findOne(adminId);
    if (!['admin', 'moderator'].includes(executor.role)) {
      throw new UnauthorizedException('Yetkisiz erişim!');
    }

    const targetUser = await this.findOneByNickname(targetNickname);
    if (!targetUser) {
      throw new NotFoundException('Kullanıcı bulunamadı.');
    }

    const { skip, take } = this.getPagination(page, limit);

    const posts = await this.dataSource.query(`
      SELECT id, content, created_at, sentiment, status FROM posts WHERE author_id = $1 ORDER BY created_at DESC LIMIT $2 OFFSET $3
    `, [targetUser.id, take, skip]);

    const totalPostsResult = await this.dataSource.query(`SELECT COUNT(*) as count FROM posts WHERE author_id = $1`, [targetUser.id]);

    const comments = await this.dataSource.query(`
      SELECT id, content, post_id, created_at FROM comments WHERE author_id = $1 ORDER BY created_at DESC LIMIT $2 OFFSET $3
    `, [targetUser.id, take, skip]);

    const totalCommentsResult = await this.dataSource.query(`SELECT COUNT(*) as count FROM comments WHERE author_id = $1`, [targetUser.id]);

    await this.adminLogRepository.save({
      admin_id: executor.id,
      admin_nickname: executor.nickname,
      action: 'view_content_history',
      target: `@${targetUser.nickname}`,
      details: `İçerik geçmişi incelendi (Sayfa: ${page})`
    });

    return {
      posts, comments,
      total_posts: parseInt(totalPostsResult[0].count, 10),
      total_comments: parseInt(totalCommentsResult[0].count, 10),
      page, limit
    };
  }

  async downloadAndSetAvatar(userId: number, externalUrl: string) {
    if (!externalUrl || !externalUrl.startsWith('http')) {
      return null;
    }

    const localPath = await downloadExternalImage(externalUrl, 'uploads/avatars');

    if (localPath) {
      await this.userRepository.update(userId, { avatar_url: localPath });
      return localPath;
    }
    return null;
  }

  async updateVerificationToken(userId: number, token: string) {
    const hashedToken = crypto.createHash('sha256').update(token).digest('hex');
    const expires = new Date();
    expires.setHours(expires.getHours() + 24);
    await this.userRepository.update(userId, { email_verification_token: hashedToken, email_verification_expires: expires });
  }

  async addExperience(userId: number, xpAmount: number) {
    const user = await this.userRepository.findOne({ where: { id: userId } });
    if (!user) {
      return;
    }

    user.xp += xpAmount;

    if (user.xp < 0) {
      user.xp = 0;
    }

    while (user.xp >= user.level * 420) {
      user.level += 1;
    }

    while (user.level > 1 && user.xp < (user.level - 1) * 420) {
      user.level -= 1;
    }

    await this.userRepository.save(user);
  }

  async generateApiKey(userId: number) {
    const user = await this.findOne(userId);

    if (!user) {
      throw new BadRequestException('Kullanıcı bulunamadı');
    }

    if (!user.is_email_verified) {
      throw new BadRequestException('API anahtarı oluşturabilmek için öncelikle e-posta adresinizi doğrulamanız gerekmektedir.');
    }

    const apiKey = crypto.randomBytes(32).toString('hex');
    await this.userRepository.update(userId, { api_key: apiKey });

    const backendUrl = this.configService.get<string>('BACKEND_URL') || 'http://localhost:3000';
    const docsUrl = `${backendUrl}/public-docs`;

    await this.mailerService.sendMail({
      to: user.email,
      subject: 'Micro Blog — Yeni API Anahtarınız Oluşturuldu 🔑',
      html: `
      <!DOCTYPE html>
      <html lang="tr">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
      </head>
      <body style="margin:0; padding:0; background:#f4f2ef; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;">
        <table width="100%" cellpadding="0" cellspacing="0" style="padding: 32px 16px;">
          <tr><td align="center">
            <table width="560" cellpadding="0" cellspacing="0" style="background:#ffffff; border-radius:12px; overflow:hidden; border:1px solid #e5e5e5;">

              <!-- Header -->
              <tr>
                <td style="background:#1a1a2e; padding:20px 32px;">
                  <span style="color:#AFA9EC; font-size:12px; letter-spacing:0.08em; font-family:monospace;">Micro Blog</span>
                </td>
              </tr>

              <!-- Greeting -->
              <tr>
                <td style="padding:32px 32px 0;">
                  <table cellpadding="0" cellspacing="0">
                    <tr>
                      <td style="width:44px; vertical-align:top; padding-right:12px;">
                        <div style="width:40px; height:40px; border-radius:50%; background:#EEEDFE; text-align:center; line-height:40px; font-size:18px;">🔑</div>
                      </td>
                      <td style="vertical-align:middle;">
                        <p style="margin:0; font-size:11px; color:#888; letter-spacing:0.06em; text-transform:uppercase;">Yeni API Anahtarı</p>
                        <p style="margin:4px 0 0; font-size:17px; font-weight:600; color:#1a1a2e;">Merhaba, ${user.username}</p>
                      </td>
                    </tr>
                  </table>
                </td>
              </tr>

              <!-- Description -->
              <tr>
                <td style="padding:20px 32px 0;">
                  <div style="border-left:3px solid #7F77DD; padding-left:14px;">
                    <p style="margin:0; font-size:14px; line-height:1.7; color:#555;">
                      Hesabınız için yeni bir <strong style="color:#1a1a2e;">API Anahtarı (Secret Key)</strong> üretildi.
                    </p>
                  </div>
                </td>
              </tr>

              <!-- Warning box -->
              <tr>
                <td style="padding:16px 32px 0;">
                  <table width="100%" cellpadding="0" cellspacing="0" style="background:#EEEDFE; border-radius:8px;">
                    <tr>
                      <td style="padding:14px 18px;">
                        <p style="margin:0; font-size:13px; line-height:1.6; color:#3C3489;">
                          ⚠️ &nbsp;Güvenliğiniz gereği bu anahtarı e-posta üzerinden <strong>paylaşmıyoruz</strong>.
                          Ekranda gördüğünüz anahtarı hemen güvenli bir yere kopyalayın —
                          <strong>bir daha gösterilmeyecektir.</strong>
                        </p>
                      </td>
                    </tr>
                  </table>
                </td>
              </tr>

              <!-- CTA -->
              <tr>
                <td style="padding:24px 32px 32px;">
                  <p style="margin:0 0 14px; font-size:13px; color:#888;">
                    API anahtarınızı nasıl kullanacağınızı öğrenmek için:
                  </p>
                  <a href="${docsUrl}"
                    style="display:inline-block; padding:12px 24px; background:#534AB7; color:#ffffff;
                            text-decoration:none; border-radius:8px; font-size:14px; font-weight:500; letter-spacing:0.01em;">
                    📄 &nbsp;API Dokümantasyonunu Oku
                  </a>
                </td>
              </tr>

              <!-- Footer -->
              <tr>
                <td style="border-top:1px solid #f0f0f0; padding:14px 32px;">
                  <table width="100%" cellpadding="0" cellspacing="0">
                    <tr>
                      <td style="font-size:11px; color:#aaa;">Micro Blog Platform</td>
                      <td align="right" style="font-size:11px; color:#aaa;">Bu e-postayı siz talep ettiniz.</td>
                    </tr>
                  </table>
                </td>
              </tr>

            </table>
          </td></tr>
        </table>
      </body>
      </html>
        `,
    });

    return {
      api_key: apiKey,
      message: 'API anahtarınız başarıyla üretildi ve dökümantasyon e-postanıza gönderildi! Lütfen bu ekrandan ayrılmadan anahtarı kopyalayın, bir daha gösterilmeyecektir!'
    };
  }

  async findByApiKey(apiKey: string) {
    return this.userRepository.findOne({ where: { api_key: apiKey } });
  }

  async incrementTokenVersion(userId: number): Promise<number> {
    const user = await this.findOne(userId);
    const newVersion = (user.token_version || 0) + 1;
    await this.userRepository.update(userId, { token_version: newVersion });
    return newVersion;
  }
}