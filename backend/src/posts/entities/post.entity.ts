import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, ManyToOne, JoinColumn, OneToMany, UpdateDateColumn, Index } from 'typeorm';
import { User } from '../../users/entities/user.entity';
import { Like } from './like.entity';
import { Comment } from './comment.entity';

export enum PostStatus {
  PENDING = 'PENDING',   // Yapay zeka inceliyor
  APPROVED = 'APPROVED', // Onaylandı, herkes görebilir
  REJECTED = 'REJECTED', // Kalitesiz/Spam
}

@Entity('posts')
export class Post {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'varchar', length: 280, default: '' }) 
  content: string;

  @ManyToOne(() => Post, (post) => post.reposts, { onDelete: 'CASCADE', nullable: true })
  @JoinColumn({ name: 'original_post_id' })
  original_post: Post;

  @Index()
  @Column({ nullable: true })
  original_post_id: number;

  @OneToMany(() => Post, (post) => post.original_post)
  reposts: Post[];

  @Column({ type: 'varchar', default: 'neutral' }) 
  sentiment: string;

  @Column({ default: 0 })
  view_count: number;

  @Index()
  @Column({
    type: 'enum',
    enum: PostStatus,
    default: PostStatus.PENDING,
  })
  status: PostStatus;

  @ManyToOne(() => User, (user) => user.posts, { eager: true, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'author_id' }) 
  author: User;

  @Column('text', { array: true, default: [] })
  hashtags: string[];

  @Index()
  @Column()
  author_id: number;

  @OneToMany(() => Comment, (comment) => comment.post)
  comments: Comment[];

  @OneToMany(() => Like, (like) => like.post)
  likes: Like[];

  @Index()
  @CreateDateColumn()
  created_at: Date;

  @UpdateDateColumn()
  updated_at: Date;

}