import { Injectable, ForbiddenException, NotFoundException, BadRequestException, Logger } from '@nestjs/common';
import { CreatePostDto } from './dto/create-post.dto';
import { UpdatePostDto } from './dto/update-post.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import { Comment } from './entities/comment.entity'; 
import { Like } from './entities/like.entity';
import { Post, PostStatus } from './entities/post.entity';
import { CommentLike } from './entities/comment-like.entity';
import { NotificationsService } from '../notifications/notifications.service';
import { NotificationType } from '../notifications/entities/notification.entity';
import { EventsGateway } from '../events/events.gateway';
import { UsersService } from '../users/users.service';

@Injectable()
export class PostsService {
  private readonly logger = new Logger(PostsService.name);

  constructor(
    @InjectRepository(Post)
    private postsRepository: Repository<Post>,

    @InjectRepository(Like)
    private likesRepository: Repository<Like>,

    @InjectRepository(Comment) private commentsRepository: Repository<Comment>,
    @InjectRepository(CommentLike) private commentLikesRepository: Repository<CommentLike>,

    private readonly notificationsService: NotificationsService,
    private readonly eventsGateway: EventsGateway,
    
    private readonly usersService: UsersService,
    private readonly dataSource: DataSource,
  ) {}

  private getPagination(page: number, limit: number) {
    const safePage = Math.max(1, Number(page) || 1);
    const safeLimit = Math.min(50, Math.max(1, Number(limit) || 20));
    return { skip: (safePage - 1) * safeLimit, take: safeLimit };
  }

  async create(createPostDto: CreatePostDto, authorId: number, sentiment: string) {
    const extractedTags = createPostDto.content.match(/#[a-zA-Z0-9_çğıöşüÇĞİÖŞÜ]+/g) || [];
    
    const cleanTags = [...new Set(extractedTags.map(tag => tag.slice(1).toLowerCase()))];

    const newPost = this.postsRepository.create({
      ...createPostDto,
      author_id: authorId,
      sentiment: sentiment, 
      status: PostStatus.APPROVED, 
      hashtags: cleanTags, 
    });

    const savedPost = await this.postsRepository.save(newPost);

    await this.usersService.addExperience(authorId, 42);

    this.eventsGateway.broadcast('postCreated', savedPost);
    
    this.eventsGateway.broadcast('analyticsUpdated', { userId: authorId });
    
    this.eventsGateway.broadcast('systemAnalyticsUpdated', { action: 'new_post' });
    
    return savedPost;
  }

  async findAll(currentUserId?: number, page: number = 1, limit: number = 20) {
    const { skip, take } = this.getPagination(page, limit); 

    const qb = this.postsRepository.createQueryBuilder('post')
      .leftJoinAndSelect('post.author', 'author')
      .leftJoinAndSelect('post.original_post', 'original_post')
      .leftJoinAndSelect('original_post.author', 'original_author')
      .loadRelationCountAndMap('post.likeCount', 'post.likes')
      .loadRelationCountAndMap('post.commentCount', 'post.comments')
      .loadRelationCountAndMap('post.repostCount', 'post.reposts')
      .loadRelationCountAndMap('original_post.likeCount', 'original_post.likes')
      .loadRelationCountAndMap('original_post.commentCount', 'original_post.comments')
      .loadRelationCountAndMap('original_post.repostCount', 'original_post.reposts')
      .where('post.status = :status', { status: PostStatus.APPROVED })
      .orderBy('post.created_at', 'DESC'); 

    if (currentUserId) {
      qb.leftJoinAndMapOne('post.currentUserLike', 'post.likes', 'currentUserLike', 'currentUserLike.user_id = :userId', { userId: currentUserId });
      qb.leftJoinAndMapOne('post.currentUserRepost', 'post.reposts', 'currentUserRepost', 'currentUserRepost.author_id = :userId', { userId: currentUserId });
      qb.leftJoinAndMapOne('original_post.currentUserLike', 'original_post.likes', 'origUserLike', 'origUserLike.user_id = :userId', { userId: currentUserId });
      qb.leftJoinAndMapOne('original_post.currentUserRepost', 'original_post.reposts', 'origUserRepost', 'origUserRepost.author_id = :userId', { userId: currentUserId });
    }

    qb.skip(skip).take(take);
    const posts = await qb.getMany();

    posts.forEach(post => {
      (post as any).isLiked = currentUserId ? !!(post as any).currentUserLike : false;
      (post as any).isReposted = currentUserId ? !!(post as any).currentUserRepost : false;
      delete (post as any).currentUserLike; delete (post as any).currentUserRepost;

      if (post.original_post) {
        (post.original_post as any).isLiked = currentUserId ? !!(post.original_post as any).currentUserLike : false;
        (post.original_post as any).isReposted = currentUserId ? !!(post.original_post as any).currentUserRepost : false;
        delete (post.original_post as any).currentUserLike; delete (post.original_post as any).currentUserRepost;
      }
    });

    return posts;
  }

  async findAllByUserNickname(nickname: string, currentUserId?: number, page: number = 1, limit: number = 20) {
    const { skip, take } = this.getPagination(page, limit);

    const qb = this.postsRepository.createQueryBuilder('post')
      .leftJoinAndSelect('post.author', 'author')
      .leftJoinAndSelect('post.original_post', 'original_post')
      .leftJoinAndSelect('original_post.author', 'original_author')
      .loadRelationCountAndMap('post.likeCount', 'post.likes')
      .loadRelationCountAndMap('post.commentCount', 'post.comments')
      .loadRelationCountAndMap('post.repostCount', 'post.reposts')
      .loadRelationCountAndMap('original_post.likeCount', 'original_post.likes')
      .loadRelationCountAndMap('original_post.commentCount', 'original_post.comments')
      .loadRelationCountAndMap('original_post.repostCount', 'original_post.reposts')
      .where('author.nickname = :nickname', { nickname: nickname.toLowerCase() })
      .andWhere('post.status = :status', { status: PostStatus.APPROVED })
      .orderBy('post.created_at', 'DESC');

    if (currentUserId) {
      qb.leftJoinAndMapOne('post.currentUserLike', 'post.likes', 'currentUserLike', 'currentUserLike.user_id = :userId', { userId: currentUserId });
      qb.leftJoinAndMapOne('post.currentUserRepost', 'post.reposts', 'currentUserRepost', 'currentUserRepost.author_id = :userId', { userId: currentUserId });
      qb.leftJoinAndMapOne('original_post.currentUserLike', 'original_post.likes', 'origUserLike', 'origUserLike.user_id = :userId', { userId: currentUserId });
      qb.leftJoinAndMapOne('original_post.currentUserRepost', 'original_post.reposts', 'origUserRepost', 'origUserRepost.author_id = :userId', { userId: currentUserId });
    }

    qb.skip(skip).take(take);
    const posts = await qb.getMany();

    posts.forEach(post => {
      (post as any).isLiked = currentUserId ? !!(post as any).currentUserLike : false;
      (post as any).isReposted = currentUserId ? !!(post as any).currentUserRepost : false;
      delete (post as any).currentUserLike; delete (post as any).currentUserRepost;
      if (post.original_post) {
        (post.original_post as any).isLiked = currentUserId ? !!(post.original_post as any).currentUserLike : false;
        (post.original_post as any).isReposted = currentUserId ? !!(post.original_post as any).currentUserRepost : false;
        delete (post.original_post as any).currentUserLike; delete (post.original_post as any).currentUserRepost;
      }
    });

    return posts;
  }

  async findLikedByUserNickname(nickname: string, currentUserId?: number, page: number = 1, limit: number = 20) {
    const { skip, take } = this.getPagination(page, limit);

    const qb = this.postsRepository.createQueryBuilder('post')
      .innerJoin('post.likes', 'targetLike')
      .innerJoin('targetLike.user', 'targetUser', 'targetUser.nickname = :nickname', { nickname: nickname.toLowerCase() })
      .addSelect('targetLike.created_at')
      .leftJoinAndSelect('post.author', 'author')
      .leftJoinAndSelect('post.original_post', 'original_post')
      .leftJoinAndSelect('original_post.author', 'original_author')
      .loadRelationCountAndMap('post.likeCount', 'post.likes')
      .loadRelationCountAndMap('post.commentCount', 'post.comments')
      .loadRelationCountAndMap('post.repostCount', 'post.reposts')
      .loadRelationCountAndMap('original_post.likeCount', 'original_post.likes')
      .loadRelationCountAndMap('original_post.commentCount', 'original_post.comments')
      .loadRelationCountAndMap('original_post.repostCount', 'original_post.reposts')
      .where('post.status = :status', { status: PostStatus.APPROVED })
      .orderBy('targetLike.created_at', 'DESC'); 

    if (currentUserId) {
      qb.leftJoinAndMapOne('post.currentUserLike', 'post.likes', 'currentUserLikeJoin', 'currentUserLikeJoin.user_id = :userId', { userId: currentUserId });
      qb.leftJoinAndMapOne('post.currentUserRepost', 'post.reposts', 'currentUserRepostJoin', 'currentUserRepostJoin.author_id = :userId', { userId: currentUserId });
      qb.leftJoinAndMapOne('original_post.currentUserLike', 'original_post.likes', 'origUserLike', 'origUserLike.user_id = :userId', { userId: currentUserId });
      qb.leftJoinAndMapOne('original_post.currentUserRepost', 'original_post.reposts', 'origUserRepost', 'origUserRepost.author_id = :userId', { userId: currentUserId });
    }

    qb.skip(skip).take(take);
    const posts = await qb.getMany();

    posts.forEach(post => {
      (post as any).isLiked = currentUserId ? !!(post as any).currentUserLike : false;
      (post as any).isReposted = currentUserId ? !!(post as any).currentUserRepost : false;
      delete (post as any).currentUserLike; delete (post as any).currentUserRepost;
      if (post.original_post) {
        (post.original_post as any).isLiked = currentUserId ? !!(post.original_post as any).currentUserLike : false;
        (post.original_post as any).isReposted = currentUserId ? !!(post.original_post as any).currentUserRepost : false;
        delete (post.original_post as any).currentUserLike; delete (post.original_post as any).currentUserRepost;
      }
    });

    return posts;
  }

  async findOne(id: number, currentUserId?: number) {
    const qb = this.postsRepository.createQueryBuilder('post')
      .leftJoinAndSelect('post.author', 'author')
      .leftJoinAndSelect('post.original_post', 'original_post')
      .leftJoinAndSelect('original_post.author', 'original_author')
      .loadRelationCountAndMap('post.likeCount', 'post.likes')
      .loadRelationCountAndMap('post.commentCount', 'post.comments')
      .loadRelationCountAndMap('post.repostCount', 'post.reposts')
      .loadRelationCountAndMap('original_post.likeCount', 'original_post.likes')
      .loadRelationCountAndMap('original_post.commentCount', 'original_post.comments')
      .loadRelationCountAndMap('original_post.repostCount', 'original_post.reposts')
      .where('post.id = :id', { id });

    if (currentUserId) {
      qb.leftJoinAndMapOne('post.currentUserLike', 'post.likes', 'currentUserLike', 'currentUserLike.user_id = :userId', { userId: currentUserId });
      qb.leftJoinAndMapOne('post.currentUserRepost', 'post.reposts', 'currentUserRepost', 'currentUserRepost.author_id = :userId', { userId: currentUserId });
      qb.leftJoinAndMapOne('original_post.currentUserLike', 'original_post.likes', 'origUserLike', 'origUserLike.user_id = :userId', { userId: currentUserId });
      qb.leftJoinAndMapOne('original_post.currentUserRepost', 'original_post.reposts', 'origUserRepost', 'origUserRepost.author_id = :userId', { userId: currentUserId });
    }

    const post = await qb.getOne();

    if (!post) throw new NotFoundException('Bu gönderi bulunamadı veya silinmiş.');

    (post as any).isLiked = currentUserId ? !!(post as any).currentUserLike : false;
    (post as any).isReposted = currentUserId ? !!(post as any).currentUserRepost : false;
    delete (post as any).currentUserLike; delete (post as any).currentUserRepost;

    if (post.original_post) {
      (post.original_post as any).isLiked = currentUserId ? !!(post.original_post as any).currentUserLike : false;
      (post.original_post as any).isReposted = currentUserId ? !!(post.original_post as any).currentUserRepost : false;
      delete (post.original_post as any).currentUserLike; delete (post.original_post as any).currentUserRepost;
    }

    return post;
  }

  async update(id: number, userId: number, updatePostDto: UpdatePostDto) {
    const post = await this.findOne(id);
    if (post.author_id !== userId){
      throw new ForbiddenException('Sadece kendi gönderilerinizi düzenleyebilirsiniz!');
    }
    await this.postsRepository.update(id, updatePostDto);
    return this.findOne(id);
  }

  async remove(id: number, userId: number) {
    const post = await this.findOne(id);
    if (post.author_id !== userId){
      throw new ForbiddenException('Sadece kendi gönderilerinizi silebilirsiniz!');
    }
    await this.postsRepository.delete(id);
    
    this.eventsGateway.broadcast('systemAnalyticsUpdated', { action: 'post_deleted' });
    
    return { success: true, message: `Gönderi başarıyla silindi.` };
  }

  async incrementViewCount(id: number) {
    return await this.postsRepository.increment({ id }, 'view_count', 1);
  }

  async toggleLike(postId: number, userId: number) {
    return await this.dataSource.transaction(async (manager) => {
      let postToLike = await this.findOne(postId); 

      if (postToLike.original_post_id) {
        postToLike = await this.findOne(postToLike.original_post_id);
      }

      const existingLike = await manager.findOne(Like, { 
        where: { post_id: postToLike.id, user_id: userId },
      });

      if (existingLike) { 
        await manager.remove(Like, existingLike);
        
        this.eventsGateway.broadcast('analyticsUpdated', { userId: postToLike.author_id });
        this.eventsGateway.broadcast('systemAnalyticsUpdated', { action: 'like_removed' });
        
        await this.usersService.addExperience(postToLike.author_id, -10);
        return { message: 'Beğeni geri çekildi.', isLiked: false };
      } 
      else { 
        const newLike = manager.create(Like, { post_id: postToLike.id, user_id: userId });
        await manager.save(Like, newLike);

        await this.notificationsService.createNotification(postToLike.author_id, userId, NotificationType.LIKE, postToLike.id);

        this.eventsGateway.broadcast('analyticsUpdated', { userId: postToLike.author_id });
        this.eventsGateway.broadcast('systemAnalyticsUpdated', { action: 'new_like' });
        await this.usersService.addExperience(postToLike.author_id, 10);
        
        return { message: 'Gönderi beğenildi.', isLiked: true };
      }
    });
  }

  async addComment(postId: number, userId: number, content: string, parentId?: number) {
    let post = await this.findOne(postId);

    if (post.original_post_id) {
      post = await this.findOne(post.original_post_id);
    }

    if (parentId) {
      const parentComment = await this.commentsRepository.findOne({ where: { id: parentId, post_id: post.id } });
      if (!parentComment){
        throw new NotFoundException('Yanıt vermeye çalıştığınız yorum bulunamadı.');
      }
    }

    const newComment = this.commentsRepository.create({
      content,
      post_id: post.id,
      author_id: userId,
      parent_id: parentId || undefined,
    });

    const savedComment = await this.commentsRepository.save(newComment);

    await this.notificationsService.createNotification(
      post.author_id, 
      userId, 
      NotificationType.COMMENT, 
      post.id
    );

    this.eventsGateway.broadcast('systemAnalyticsUpdated', { action: 'new_comment' });

    return savedComment;
  }

  async getComments(postId: number, currentUserId?: number, page: number = 1, limit: number = 20) { 
    const { skip, take } = this.getPagination(page, limit);

    const post = await this.findOne(postId);
    const targetPostId = post.original_post_id ? post.original_post_id : post.id;

    const qb = this.commentsRepository.createQueryBuilder('comment')
      .leftJoinAndSelect('comment.author', 'author')
      .loadRelationCountAndMap('comment.likeCount', 'comment.likes') 
      .where('comment.post_id = :postId', { postId: targetPostId })
      .orderBy('comment.created_at', 'ASC')
      .select([
        'comment.id', 'comment.content', 'comment.created_at', 'comment.post_id', 
        'comment.author_id', 'comment.parent_id',
        'author.id', 'author.username', 'author.nickname', 'author.avatar_url'
      ]);

    if (currentUserId) {
      qb.leftJoinAndMapOne('comment.currentUserLike', 'comment.likes', 'currentUserLike', 'currentUserLike.user_id = :userId', { userId: currentUserId });
    }

    qb.skip(skip).take(take);
    const comments = await qb.getMany();

    comments.forEach(comment => {
      (comment as any).isLiked = currentUserId ? !!(comment as any).currentUserLike : false;
      delete (comment as any).currentUserLike;
    });

    return comments;
  }

  async removeComment(commentId: number, userId: number) {
    const comment = await this.commentsRepository.findOne({ where: { id: commentId } });
    if (!comment){
      throw new NotFoundException('Yorum bulunamadı.');
    }
    if (comment.author_id !== userId){
      throw new ForbiddenException('Sadece kendi yorumlarınızı silebilirsiniz!');
    }

    await this.commentsRepository.remove(comment);

    this.eventsGateway.broadcast('systemAnalyticsUpdated', { action: 'comment_deleted' });
    
    return { success: true, message: 'Yorum başarıyla silindi.' };
  }

  async toggleCommentLike(commentId: number, userId: number) {
    return await this.dataSource.transaction(async (manager) => {
      const comment = await manager.findOne(Comment, { where: { id: commentId } });
      if (!comment) throw new NotFoundException('Yorum bulunamadı.');

      const existingLike = await manager.findOne(CommentLike, { where: { comment_id: comment.id, user_id: userId } });

      if (existingLike) {
        await manager.remove(CommentLike, existingLike);
        return { message: 'Yorum beğenisi geri çekildi.', isLiked: false };
      }
      else {
        const newLike = manager.create(CommentLike, { comment_id: comment.id, user_id: userId });
        await manager.save(CommentLike, newLike);

        await this.notificationsService.createNotification(comment.author_id, userId, NotificationType.LIKE, comment.post_id);

        return { message: 'Yorum beğenildi.', isLiked: true };
      }
    });
  }

  async getLikes(postId: number, page: number = 1, limit: number = 20) {
    const { skip, take } = this.getPagination(page, limit);

    let post = await this.findOne(postId);
    if (!post) throw new NotFoundException('Gönderi bulunamadı.');

    if (post.original_post_id) {
      post = await this.findOne(post.original_post_id);
    }

    return await this.likesRepository.createQueryBuilder('like')
      .leftJoin('like.user', 'user')
      .select(['like.id', 'like.created_at', 'user.id', 'user.username', 'user.nickname', 'user.avatar_url'])
      .where('like.post_id = :postId', { postId: post.id })
      .orderBy('like.created_at', 'DESC')
      .skip(skip).take(take)
      .getMany();
  }

  async getCommentLikes(commentId: number) {
    const comment = await this.commentsRepository.findOne({ where: { id: commentId } });
    if (!comment) throw new NotFoundException('Yorum bulunamadı.');

    return await this.commentLikesRepository.createQueryBuilder('commentLike')
      .leftJoin('commentLike.user', 'user')
      .select(['commentLike.id', 'commentLike.created_at', 'user.id', 'user.username', 'user.nickname', 'user.avatar_url'])
      .where('commentLike.comment_id = :commentId', { commentId })
      .orderBy('RANDOM()') 
      .getMany();
  }

  async toggleRepost(postId: number, userId: number) {
    return await this.dataSource.transaction(async (manager) => {
      let postToRepost = await this.findOne(postId);
      if (postToRepost.original_post_id){
        postToRepost = await this.findOne(postToRepost.original_post_id);
      }

      const existingRepost = await manager.findOne(Post, { where: { original_post_id: postToRepost.id, author_id: userId } });

      if (existingRepost) {
        await manager.remove(Post, existingRepost);
        
        this.eventsGateway.broadcast('systemAnalyticsUpdated', { action: 'repost_deleted' });
        
        return { message: 'Repost geri çekildi.', isReposted: false };
      }
      else {
        const newRepost = manager.create(Post, {
          content: '',
          author_id: userId,
          original_post_id: postToRepost.id,
          sentiment: 'neutral',
          status: PostStatus.APPROVED,
        });
        await manager.save(Post, newRepost);

        await this.notificationsService.createNotification(postToRepost.author_id, userId, NotificationType.REPOST, postToRepost.id);
        
        this.eventsGateway.broadcast('systemAnalyticsUpdated', { action: 'new_repost' });
        
        return { message: 'Gönderi repost edildi.', isReposted: true };
      }
    });
  }

  async findAllByHashtag(tag: string, currentUserId?: number, page: number = 1, limit: number = 20) {
    const { skip, take } = this.getPagination(page, limit); 
    const cleanTag = tag.startsWith('#') ? tag.slice(1).toLowerCase() : tag.toLowerCase();

    const qb = this.postsRepository.createQueryBuilder('post')
      .leftJoinAndSelect('post.author', 'author')
      .leftJoinAndSelect('post.original_post', 'original_post')
      .leftJoinAndSelect('original_post.author', 'original_author')
      .loadRelationCountAndMap('post.likeCount', 'post.likes')
      .loadRelationCountAndMap('post.commentCount', 'post.comments')
      .loadRelationCountAndMap('post.repostCount', 'post.reposts')
      .where(':tag = ANY(post.hashtags)', { tag: cleanTag })
      .andWhere('post.status = :status', { status: PostStatus.APPROVED })
      .orderBy('post.created_at', 'DESC');

    if (currentUserId) {
      qb.leftJoinAndMapOne('post.currentUserLike', 'post.likes', 'currentUserLike', 'currentUserLike.user_id = :userId', { userId: currentUserId });
      qb.leftJoinAndMapOne('post.currentUserRepost', 'post.reposts', 'currentUserRepost', 'currentUserRepost.author_id = :userId', { userId: currentUserId });
      qb.leftJoinAndMapOne('original_post.currentUserLike', 'original_post.likes', 'origUserLike', 'origUserLike.user_id = :userId', { userId: currentUserId });
      qb.leftJoinAndMapOne('original_post.currentUserRepost', 'original_post.reposts', 'origUserRepost', 'origUserRepost.author_id = :userId', { userId: currentUserId });
    }

    qb.skip(skip).take(take);
    const [posts, count] = await qb.getManyAndCount();

    posts.forEach(post => {
      (post as any).isLiked = currentUserId ? !!(post as any).currentUserLike : false;
      (post as any).isReposted = currentUserId ? !!(post as any).currentUserRepost : false;
      delete (post as any).currentUserLike; delete (post as any).currentUserRepost;
    });

    return { results: posts, total: count };
  }

  async getTrendingTags(periodInDays: number = 1) {
    const validPeriods = [0, 1, 7, 14, 30]; 
    const days = validPeriods.includes(Number(periodInDays)) ? Number(periodInDays) : 1;
    
    try {
      const queryParams: any[] = [];
      let timeFilter = '';
      
      if (days > 0) {
        timeFilter = `AND created_at >= NOW() - make_interval(days => $1)`;
        queryParams.push(days);
      }

      const result = await this.postsRepository.query(`
          SELECT tag, COUNT(*) as count
          FROM (
              SELECT unnest(hashtags) as tag
              FROM posts
              WHERE status = 'APPROVED'
                AND hashtags IS NOT NULL
                ${timeFilter}
          ) as sub
          GROUP BY tag
          ORDER BY count DESC
          LIMIT 10
      `, queryParams);
      
      return result.map(r => ({
          tag: r.tag,
          count: parseInt(r.count, 10)
      }));
    } catch (error) {
       this.logger.error('Trendler getirilirken hata oluştu:', error);
       throw error;
    }
  }

  async search(
    query: string, 
    type: string, 
    currentUserId?: number, 
    page: number = 1, 
    limit: number = 20,
    sortBy: string = 'newest',
    dateRange: string = 'all',
    sentiment: string = 'all'
  ) {
    const { skip, take } = this.getPagination(page, limit); 

    if (!query && type !== 'users'){
      return { results: [], total: 0 };
    }
    const searchTerm = query ? query.toLowerCase() : '';

    if (type === 'users') {
        let orderBy = 'u.id ASC';
        if (sortBy === 'nickname') orderBy = 'u.nickname ASC';
        else if (sortBy === 'level') orderBy = 'u.xp DESC';
        else if (sortBy === 'newest') orderBy = 'u.id DESC';

        const results = await this.postsRepository.manager.query(`
            SELECT 
                u.id, u.username, u.nickname, u.avatar_url, u.bio, u.xp, u.level,
                f.status as "friendshipStatus",
                f.user_id as "friendshipSenderId"
            FROM users u
            LEFT JOIN friendships f ON (
                (f.user_id = $1 AND f.friend_id = u.id) OR 
                (f.friend_id = $1 AND f.user_id = u.id)
            )
            WHERE (LOWER(u.nickname) LIKE $2 OR LOWER(u.username) LIKE $2)
            ORDER BY ${orderBy}
            OFFSET $3 LIMIT $4
        `, [currentUserId || 0, `%${searchTerm}%`, skip, take]);

        const countResult = await this.postsRepository.manager.query(`
            SELECT COUNT(*)::int as total
            FROM users u
            WHERE (LOWER(u.nickname) LIKE $1 OR LOWER(u.username) LIKE $1)
        `, [`%${searchTerm}%`]);

        const total = countResult[0]?.total || countResult[0]?.count || 0;

        const mappedResults = results.map(r => ({
            ...r,
            friendship: r.friendshipStatus ? {
                status: r.friendshipStatus,
                isSender: r.friendshipSenderId === currentUserId,
            } : null
        }));

        return { results: mappedResults, total: Number(total) };
    } 
    else if (type === 'tags') {
        return this.findAllByHashtag(searchTerm, currentUserId, page, limit);
    } 
    else {
        const qb = this.postsRepository.createQueryBuilder('post')
            .leftJoinAndSelect('post.author', 'author')
            .leftJoinAndSelect('post.original_post', 'original_post')
            .leftJoinAndSelect('original_post.author', 'original_author')
            .loadRelationCountAndMap('post.likeCount', 'post.likes')
            .loadRelationCountAndMap('post.commentCount', 'post.comments')
            .loadRelationCountAndMap('post.repostCount', 'post.reposts')
            .where('post.status = :status', { status: PostStatus.APPROVED });

        if (searchTerm) {
            qb.andWhere('LOWER(post.content) LIKE :q', { q: `%${searchTerm}%` });
        }

        // 1. Date Range Filter
        if (dateRange === 'today') {
            qb.andWhere("post.created_at >= NOW() - INTERVAL '1 day'");
        } else if (dateRange === 'this_week') {
            qb.andWhere("post.created_at >= NOW() - INTERVAL '7 days'");
        } else if (dateRange === 'this_month') {
            qb.andWhere("post.created_at >= NOW() - INTERVAL '30 days'");
        }

        // 2. Sentiment Filter
        if (sentiment !== 'all' && sentiment) {
            qb.andWhere('post.sentiment = :sentiment', { sentiment });
        }

        // 3. Sorting
        if (sortBy === 'popular') {
            // Formula: likes + comments * 2 + reposts * 1.5 (as a suggestion, using plan's base)
            qb.addSelect('(SELECT COUNT(*) FROM likes WHERE likes.post_id = post.id) + (SELECT COUNT(*) FROM comments WHERE comments.post_id = post.id) * 2', 'post_score');
            qb.orderBy('post_score', 'DESC');
        } else if (sortBy === 'views') {
            qb.orderBy('post.view_count', 'DESC');
        } else if (sortBy === 'oldest') {
            qb.orderBy('post.created_at', 'ASC');
        } else {
            qb.orderBy('post.created_at', 'DESC'); // newest
        }

        if (currentUserId) {
            qb.leftJoinAndMapOne('post.currentUserLike', 'post.likes', 'currentUserLike', 'currentUserLike.user_id = :userId', { userId: currentUserId });
            qb.leftJoinAndMapOne('post.currentUserRepost', 'post.reposts', 'currentUserRepost', 'currentUserRepost.author_id = :userId', { userId: currentUserId });
        }

        qb.skip(skip).take(take);
        const [posts, count] = await qb.getManyAndCount();

        posts.forEach(post => {
            (post as any).isLiked = currentUserId ? !!(post as any).currentUserLike : false;
            (post as any).isReposted = currentUserId ? !!(post as any).currentUserRepost : false;
            delete (post as any).currentUserLike; delete (post as any).currentUserRepost;
        });
        return { results: posts, total: count };
    }
  }

  async adminDeletePost(adminId: number, postId: number) {
    const post = await this.postsRepository.findOne({ where: { id: postId } });
    if (!post){
      throw new NotFoundException('Post bulunamadı.');
    }

    await this.postsRepository.remove(post);
    
    this.eventsGateway.broadcast('systemAnalyticsUpdated', { action: 'post_deleted_by_admin' });
    
    return { message: `Sistem Yöneticisi tarafından Kural İhlali sebebiyle #${postId} ID'li post silinmiştir! 🗑️` };
  }

  async adminDeleteComment(adminId: number, commentId: number) {
    const comment = await this.commentsRepository.findOne({ where: { id: commentId } });
    if (!comment){
      throw new NotFoundException('Yorum bulunamadı.');
    }

    await this.commentsRepository.remove(comment);
    
    this.eventsGateway.broadcast('systemAnalyticsUpdated', { action: 'comment_deleted_by_admin' });
    
    return { message: `Sistem Yöneticisi tarafından Kural İhlali sebebiyle #${commentId} ID'li yorum silinmiştir! 🗑️` };
  }
}