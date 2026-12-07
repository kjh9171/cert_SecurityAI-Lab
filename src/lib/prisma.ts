import { PrismaClient } from '@prisma/client';

/**
 * Neon PgBouncer(pooled) 엔드포인트를 사용할 때 Prisma에 필요한 파라미터를 보완한다.
 * - pgbouncer=true: 트랜잭션 풀링 모드에서 prepared statement 비활성화
 * - connection_limit=1: 서버리스 인스턴스마다 연결 1개로 제한 (Neon 연결 고갈 방지)
 * - connect_timeout: 콜드 스타트/네트워크 지연 대비
 *
 * URL에 이미 명시된 값은 덮어쓰지 않는다.
 */
function resolveDatasourceUrl(): string | undefined {
  const raw = process.env.DATABASE_URL;
  if (!raw) return undefined;

  try {
    const url = new URL(raw);
    if (url.hostname.includes('pooler')) {
      if (!url.searchParams.has('pgbouncer')) url.searchParams.set('pgbouncer', 'true');
      if (!url.searchParams.has('connection_limit')) url.searchParams.set('connection_limit', '1');
      if (!url.searchParams.has('connect_timeout')) url.searchParams.set('connect_timeout', '15');
    }
    return url.toString();
  } catch {
    // URL 파싱 실패 시 원본을 그대로 사용한다 (Prisma가 오류를 보고한다).
    return raw;
  }
}

const prismaClientSingleton = () => {
  const datasourceUrl = resolveDatasourceUrl();

  const client = new PrismaClient({
    ...(datasourceUrl ? { datasourceUrl } : {}),
    log: process.env.NODE_ENV === 'development'
      ? ['query', 'warn', 'error']
      : ['warn', 'error'],
  });

  return client;
};

declare const globalThis: {
  prismaGlobal: ReturnType<typeof prismaClientSingleton>;
} & typeof global;

const prisma = globalThis.prismaGlobal ?? prismaClientSingleton();

export default prisma;

if (process.env.NODE_ENV !== 'production') globalThis.prismaGlobal = prisma;
