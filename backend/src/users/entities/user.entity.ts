import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, Unique, OneToMany, Index }  from "typeorm";
import { Post } from '../../posts/entities/post.entity';
import { Like } from '../../posts/entities/like.entity';
import { Comment } from '../../posts/entities/comment.entity';
import { Friendship } from './friendship.entity';
import { Exclude, Expose } from 'class-transformer';

@Entity('users')
@Unique(['provider', 'provider_id'])
export class User{
   @PrimaryGeneratedColumn()
   id : number;
   
   @Index() 
   @Column()
   username : string;

   @Index() 
   @Column({unique : true})
   nickname : string;

   @Exclude()
   @Column({nullable: true})
   password?:string;

   @Index()
   @Column({ unique: true, nullable: true })
   email: string;

   @Column({ default: false })
   is_email_verified: boolean;

   @Exclude()
   @Column({ type: 'varchar', nullable: true })
   email_verification_token?: string | null;

   @Column({ type: 'timestamp', nullable: true })
   email_verification_expires?: Date | null;

   @Exclude()
   @Column({ type: 'varchar', nullable: true })
   reset_password_token?: string | null;

   @Column({ type: 'timestamp', nullable: true })
   reset_password_expires?: Date | null;

   @Column({ default: 'local'})
   provider: string;

   @Column({nullable : true})
   provider_id?: string; 

   @Column({ default: '/uploads/avatars/default.png' })
   avatar_url: string;

   @Column({ type: 'varchar', default: '/uploads/banners/default.png', nullable: true })
   banner_url?: string | null;

   @Exclude()
   @Column({ type: 'varchar', nullable: true })
   two_fa_secret?: string | null;

   @Column({ default: false })
   is_two_fa_enabled: boolean;

   @Column({ default : 'user'})
   role : string;

   @Exclude()
   @Column({ type: 'varchar', length: 64, nullable: true, unique: true })
   api_key: string | null;

   @Column({ default: false })
   is_banned: boolean;

   @Column({ default: 1 })
   token_version: number;

   @Column({ type: 'text', nullable: true })
   ban_appeal_text: string | null;

   @Column({ default: 'none' })
   ban_appeal_status: string;

   @Column({ type: 'varchar', nullable: true })
   ban_reason: string | null;

   @Column({ type: 'date', nullable: true })
   birth_date?: string;

   @Column({ default: false })
   show_birth_date: boolean;

   @Column({ nullable: true })
   country?: string;

   @Column({ type: 'text', nullable: true })
   bio?: string;

   @Column({ nullable: true })
   website_url?: string;

   @CreateDateColumn()
   created_at: Date;

   @UpdateDateColumn()
   updated_at : Date;

   @Exclude()
   @OneToMany(() => Post, (post) => post.author)
   posts: Post[];

   @Column({ default: 0 })
   profile_views: number;

   @Column({ type: 'int', default: 0 })
  xp: number;

  @Column({ type: 'int', default: 1 })
  level: number;

  @Exclude()
  @OneToMany(() => Comment, (comment) => comment.author)
  comments: Comment[];

  @Exclude()
  @OneToMany(() => Like, (like) => like.user)
  likes: Like[];

  @Exclude()
  @OneToMany(() => Friendship, (friendship) => friendship.sender)
  sent_friend_requests: Friendship[];

  @Exclude()
  @OneToMany(() => Friendship, (friendship) => friendship.receiver)
  received_friend_requests: Friendship[];

  @Expose()
  get hasPassword(): boolean {
    return !!this.password;
  }
}