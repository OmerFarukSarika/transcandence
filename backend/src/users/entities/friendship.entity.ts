import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, ManyToOne, JoinColumn, Unique } from 'typeorm';
import { User } from '../../users/entities/user.entity';

export enum FriendshipStatus {
  PENDING = 'pending',
  ACCEPTED = 'accepted',
  DECLINED = 'declined',
  BLOCKED = 'blocked',
}

@Entity('friendships')
@Unique(['user_id', 'friend_id'])
export class Friendship {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  user_id: number;

  @Column()
  friend_id: number;

  @Column({
    type: 'enum',
    enum: FriendshipStatus,
    default: FriendshipStatus.PENDING,
  })
  status: FriendshipStatus;

  @CreateDateColumn()
  created_at: Date;

  @UpdateDateColumn()
  updated_at: Date;

  @ManyToOne(() => User, (user) => user.sent_friend_requests, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  sender: User;

  @ManyToOne(() => User, (user) => user.received_friend_requests, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'friend_id' })
  receiver: User;
}