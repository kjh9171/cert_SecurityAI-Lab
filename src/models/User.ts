export interface User {
    id: string; // UUID
    email: string;
    passwordHash: string;
    planType: 'Basic' | 'Premium' | 'Enterprise';
    department: string; // 신규 추가된 속성
    isActive: boolean;
}

// 또는 ORM 스키마 파일의 경우:
// @Column({ type: 'varchar', nullable: true })
// department: string;