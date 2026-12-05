import { revalidatePath } from 'next/cache';
import { NextResponse } from 'next/server';

export async function POST(request: Request) {
    const secret = process.env.REVALIDATE_SECRET;

    if (!secret || request.headers.get('x-revalidate-secret') !== secret) {
        return NextResponse.json({ error: 'forbidden' }, { status: 403 });
    }

    // Сбрасываем кеш всех страниц сайта: контента мало, правки редкие
    revalidatePath('/', 'layout');

    return NextResponse.json({ revalidated: true, at: new Date().toISOString() });
}
