export interface User {
    id: string; // UUID
    email: string;
    password: string | null;
    plan: 'FREE' | 'PRO' | 'ENTERPRISE';
    department: string;
    phone: string | null;
}

// 또는 ORM 스키마 파일의 경우:
// @Column({ type: 'varchar', nullable: true })
// department: string;