import { NextRequest, NextResponse } from 'next/server';
import { saveScoutHistory } from '@/lib/notion';

export async function POST(req: NextRequest) {
  try {
    const { media, jobType, count } = await req.json();

    if (!media || !jobType || count === undefined) {
      return NextResponse.json({ error: '必須項目が不足しています' }, { status: 400 });
    }

    await saveScoutHistory(media, jobType, count);
    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error(error);
    return NextResponse.json({ error: error.message || '保存中にエラーが発生しました' }, { status: 500 });
  }
}
