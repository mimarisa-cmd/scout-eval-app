import { NextRequest, NextResponse } from 'next/server';
import Anthropic from '@anthropic-ai/sdk';
import { getJobConditions } from '@/lib/notion';

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

export async function POST(req: NextRequest) {
  try {
    const { media, jobType, candidateProfile } = await req.json();

    if (!media || !jobType || !candidateProfile) {
      return NextResponse.json({ error: '必須項目が不足しています' }, { status: 400 });
    }

    const jobConditions = await getJobConditions(media, jobType);

    const response = await anthropic.messages.create({
      model: 'claude-sonnet-4-6',
      max_tokens: 1024,
      system: `あなたはVANso株式会社の採用支援AIです。
候補者プロフィールを求人条件と照合し、スカウト送信の可否を判断します。
以下のJSON形式のみで回答してください（前後に説明文は不要）：
{
  "verdict": "OK" または "NG" または "要検討",
  "summary": "判断理由を1文で",
  "okItems": ["充足している条件を箇条書きで"],
  "ngItems": ["不足・不一致の条件を箇条書きで"],
  "considerationItems": ["判断が難しい点を箇条書きで"]
}

判断基準：
- OK：求人の必須条件をほぼ満たしている
- NG：必須条件に明確な不一致がある
- 要検討：情報が不足しているか、条件が微妙に合わない`,
      messages: [
        {
          role: 'user',
          content: `【求人条件（ADWAYS DEEE × ${media} × ${jobType}）】\n${jobConditions}\n\n【候補者プロフィール】\n${candidateProfile}\n\n上記の求人条件と候補者プロフィールを照合し、スカウト送信の可否を判断してください。`,
        },
      ],
    });

    const text = response.content[0].type === 'text' ? response.content[0].text : '';
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error('評価結果の解析に失敗しました');

    const evaluation = JSON.parse(jsonMatch[0]);
    return NextResponse.json(evaluation);
  } catch (error: any) {
    console.error(error);
    return NextResponse.json({ error: error.message || '評価中にエラーが発生しました' }, { status: 500 });
  }
}
