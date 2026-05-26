import { Client } from '@notionhq/client';

export const notion = new Client({ auth: process.env.NOTION_API_KEY });

const NOTION_PAGE_IDS: Record<string, Record<string, string>> = {
  Green: {
    EM: '3661dbd8-c10f-81dd-bfcb-fca05fd66959',
    PdM: '3661dbd8-c10f-81dd-bfcb-fca05fd66959',
  },
  OpenWork: {
    EM: '3661dbd8-c10f-818e-8760-cfa2eba05597',
    PdM: '3661dbd8-c10f-818e-8760-cfa2eba05597',
  },
};

export const SCOUT_HISTORY_PAGE_ID = '3671dbd8-c10f-81a0-aa46-e41afbb8ec19';

function extractRichText(richText: any[]): string {
  return richText?.map((t: any) => t.plain_text).join('') || '';
}

function blockToText(block: any): string {
  switch (block.type) {
    case 'paragraph':
      return extractRichText(block.paragraph.rich_text);
    case 'heading_1':
      return `# ${extractRichText(block.heading_1.rich_text)}`;
    case 'heading_2':
      return `## ${extractRichText(block.heading_2.rich_text)}`;
    case 'heading_3':
      return `### ${extractRichText(block.heading_3.rich_text)}`;
    case 'bulleted_list_item':
      return `・${extractRichText(block.bulleted_list_item.rich_text)}`;
    case 'numbered_list_item':
      return extractRichText(block.numbered_list_item.rich_text);
    case 'table_row':
      return block.table_row.cells
        .map((cell: any[]) => extractRichText(cell))
        .join(' | ');
    case 'code':
      return extractRichText(block.code.rich_text);
    case 'callout':
      return extractRichText(block.callout.rich_text);
    default:
      return '';
  }
}

export async function getJobConditions(media: string, jobType: string): Promise<string> {
  const pageId = NOTION_PAGE_IDS[media]?.[jobType];
  if (!pageId) throw new Error(`${media} × ${jobType} のNotionページが見つかりません`);

  const response = await notion.blocks.children.list({ block_id: pageId });
  const lines: string[] = [];

  for (const block of response.results as any[]) {
    const text = blockToText(block);
    if (text) lines.push(text);

    if (block.type === 'table' && block.has_children) {
      const children = await notion.blocks.children.list({ block_id: block.id });
      for (const child of children.results as any[]) {
        const childText = blockToText(child);
        if (childText) lines.push(childText);
      }
    }
  }

  return lines.join('\n');
}

export async function saveScoutHistory(
  media: string,
  jobType: string,
  count: number
): Promise<void> {
  const today = new Date()
    .toLocaleDateString('ja-JP', { year: 'numeric', month: '2-digit', day: '2-digit' })
    .replace(/\//g, '-');

  await notion.blocks.children.append({
    block_id: SCOUT_HISTORY_PAGE_ID,
    children: [
      {
        type: 'callout',
        callout: {
          rich_text: [
            {
              type: 'text',
              text: {
                content: `${today}｜${media}｜${jobType}｜スカウト送信予定 ${count}件`,
              },
            },
          ],
          icon: { type: 'emoji', emoji: '📬' },
          color: 'blue_background',
        },
      } as any,
    ],
  });
}
