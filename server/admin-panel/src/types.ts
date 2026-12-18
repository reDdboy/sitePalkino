export interface NewsImage {
    src: string;
    alt: string;
}

export interface NewsItem {
    id: number;
    title: string;
    date: string; // ГГГГ-ММ-ДД
    publishedAt: string; // ISO
    excerpt: string;
    content: string;
    featuredImage: string | null;
    images: NewsImage[];
}

export interface NewsInput {
    title: string;
    date: string;
    excerpt: string;
    content: string;
    featuredImage: string | null;
    images: NewsImage[];
    publishedAt?: string;
}

export interface ActivityBlock {
    /** Служебный id для ключей React, сервер его сохраняет, но не требует */
    id?: string;
    title: string;
    text: string;
    image?: string;
}

export interface ServiceItem {
    time: string; // ЧЧ:ММ
    description: string;
}

export interface ScheduleEntry {
    id: string; // дата ГГГГ-ММ-ДД
    isoDate: string;
    day: string; // ПН, ВТ...
    date: string; // «8 октября 2026»
    saints: string;
    note: string;
    services: ServiceItem[];
}

export interface ScheduleInput {
    date: string;
    saints: string;
    note: string;
    services: ServiceItem[];
}

export interface ScheduleImportResult {
    created: number;
    updated: number;
    total: number;
}

export interface PageItem {
    slug: string;
    title: string;
    content: string;
    image: string | null;
    updatedAt: string | null;
    blocks?: ActivityBlock[];
}

export interface PageInput {
    title: string;
    content?: string;
    image: string | null;
    blocks?: ActivityBlock[];
}

export type RequestKind = 'health' | 'repose';
export type RequestStatus = 'new' | 'done';

export interface PrayerRequest {
    id: number;
    kind: RequestKind;
    names: string[];
    senderName: string;
    contact: string;
    status: RequestStatus;
    createdAt: string; // ISO
}

export interface AuditEntry {
    id: number;
    adminId: string;
    action: string;
    entity: string;
    entityId: string | null;
    payload: unknown;
    createdAt: string | null;
}

export type AdminRole = 'admin' | 'editor';

export interface AuthUser {
    username: string;
    role: AdminRole;
}

export interface UserItem {
    id: number;
    username: string;
    role: AdminRole;
    is_active: boolean;
    created_at: string | null;
}

export interface UserCreateInput {
    username: string;
    password: string;
    role: AdminRole;
}

export interface UserUpdateInput {
    role?: AdminRole;
    password?: string;
}
