import { Module } from '@nestjs/common';
import { PostsService } from './posts.service';
import { PostsController } from './posts.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Post } from './entities/post.entity';
import { Like } from './entities/like.entity';
import { Comment } from './entities/comment.entity';
import { UsersModule } from '../users/users.module'; 
import { AiModule } from '../ai/ai.module';
import { CommentLike } from './entities/comment-like.entity';
import { PublicApiController } from './public-api.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([Post, Like, Comment, CommentLike]), 
    UsersModule, 
    AiModule
  ],
  controllers: [PostsController, PublicApiController],
  providers: [PostsService],
})
export class PostsModule {}