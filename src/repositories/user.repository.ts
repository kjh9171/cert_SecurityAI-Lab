import prisma from '@/lib/prisma';
import type { User } from '@prisma/client';

export interface IUserRepository {
  findById(id: string): Promise<User | null>;
  findByEmail(email: string): Promise<User | null>;
  findMany(where?: unknown): Promise<User[]>;
  count(where?: unknown): Promise<number>;
  create(data: unknown): Promise<User>;
  update(id: string, data: unknown): Promise<User | null>;
  delete(id: string): Promise<boolean>;
  findSuspended(): Promise<User[]>;
  findSecurityOfficers(): Promise<User[]>;
}

export interface IUserRepositoryImpl extends IUserRepository {}

export class UserRepositoryImpl implements IUserRepository {
  async findById(id: string): Promise<User | null> {
    return prisma.user.findUnique({ where: { id } });
  }

  async findByEmail(email: string): Promise<User | null> {
    return prisma.user.findUnique({ where: { email } });
  }

  async findMany(where?: unknown): Promise<User[]> {
    return prisma.user.findMany({ where } as any);
  }

  async count(where?: unknown): Promise<number> {
    return prisma.user.count({ where } as any);
  }

  async create(data: unknown): Promise<User> {
    return prisma.user.create({ data } as any);
  }

  async update(id: string, data: unknown): Promise<User | null> {
    return prisma.user.update({ where: { id }, data } as any);
  }

  async delete(id: string): Promise<boolean> {
    const result = await prisma.user.delete({ where: { id } });
    return !!result.id;
  }

  async findSuspended(): Promise<User[]> {
    return prisma.user.findMany({ where: { status: 'SUSPENDED' } });
  }

  async findSecurityOfficers(): Promise<User[]> {
    return prisma.user.findMany({ where: { isSecurityOfficer: true } });
  }
}
