import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm'

@Entity('users')
export class User {
  @PrimaryGeneratedColumn('uuid')
  id: string

  @Column({ unique: true, type: 'varchar', length: 254 })
  email: string

  @Column({ type: 'text' })
  password: string

  @Column({ nullable: true, type: 'varchar', length: 100 })
  name: string | null

  @Column({ default: false, type: 'boolean' })
  isEmailVerified: boolean

  @Column({ nullable: true, unique: true, type: 'text' })
  emailVerificationToken: string | null

  @Column({ nullable: true, type: 'timestamptz' })
  emailVerificationTokenExpires: Date | null

  @Column({ nullable: true, type: 'timestamptz' })
  lastLogin: Date | null

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date
}
