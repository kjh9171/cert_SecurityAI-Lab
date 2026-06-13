import prisma from '@/lib/prisma';
import type { User, Prisma } from '@prisma/client';

export interface IUserRepository {
  findById(id: string): Promise<User | null>;
  findByEmail(email: string): Promise<User | null>;
  findMany(where?: Prisma.UserWhereInput): Promise<User[]>;
  count(where?: Prisma.UserWhereInput): Promise<number>;
  create(data: Prisma.UserCreateInput): Promise<User>;
  update(id: string, data: Prisma.UserUpdateInput): Promise<User | null>;
  delete(id: string): Promise<boolean>;
  findSuspended(): Promise<User[]>;
  findSecurityOfficers(): Promise<User[]>;
}

export class UserRepositoryImpl implements IUserRepository {
  async findById(id: string): Promise<User | null> {
    return prisma.user.findUnique({ where: { id } });
  }

  async findByEmail(email: string): Promise<User | null> {
    return prisma.user.findUnique({ where: { email } });
  }

  async findMany(where?: Prisma.UserWhereInput): Promise<User[]> {
    return prisma.user.findMany({ where });
  }

  async count(where?: Prisma.UserWhereInput): Promise<number> {
    return prisma.user.count({ where });
  }

  async create(data: Prisma.UserCreateInput): Promise<User> {
    return prisma.user.create({ data });
  }

  async update(id: string, data: Prisma.UserUpdateInput): Promise<User | null> {
    return prisma.user.update({ where: { id }, data });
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
