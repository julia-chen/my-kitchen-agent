import { NextRequest, NextResponse } from "next/server";
import { notion } from "@/lib/notion";

const INGREDIENT_DATABASE_ID = process.env.NOTION_INGREDIENT_DATABASE_ID;

export type IngredientRow = {
  ingredient: string;
  quantity: string;
  purchaseDate: string;
  stockStatus: string;
  isNew?: boolean;
  linkedPageId?: string | null;
};

export async function POST(request: NextRequest) {
  try {
    if (!INGREDIENT_DATABASE_ID || !process.env.NOTION_API_KEY) {
      return NextResponse.json(
        { error: "Notion 環境變數未設定" },
        { status: 500 }
      );
    }

    const body = await request.json();
    const { rows } = body as { rows: IngredientRow[] };

    if (!Array.isArray(rows) || rows.length === 0) {
      return NextResponse.json(
        { error: "請提供至少一筆食材資料" },
        { status: 400 }
      );
    }

    const results = [];

    for (const row of rows) {
      const pageId = row.linkedPageId || null;

      if (pageId) {
        // 更新現有頁面（根據你的 Notion schema 調整屬性）
        await notion.pages.update({
          page_id: pageId,
          properties: {
            "數量": {
              rich_text: [{ type: "text", text: { content: row.quantity || "" } }],
            },
            "購買日期": {
              date: row.purchaseDate
                ? { start: row.purchaseDate }
                : null,
            },
            "庫存狀態": {
              select: row.stockStatus
                ? { name: row.stockStatus }
                : null,
            },
          } as any,
        });
        results.push({ pageId, action: "updated" });
      } else if (row.isNew) {
        // 建立新頁面
        const response = await notion.pages.create({
          parent: { database_id: INGREDIENT_DATABASE_ID },
          properties: {
            Name: {
              title: [{ type: "text", text: { content: row.ingredient } }],
            },
            "數量": {
              rich_text: [{ type: "text", text: { content: row.quantity || "" } }],
            },
            "購買日期": {
              date: row.purchaseDate
                ? { start: row.purchaseDate }
                : null,
            },
            "庫存狀態": {
              select: row.stockStatus
                ? { name: row.stockStatus }
                : null,
            },
          } as any,
        });
        results.push({ pageId: response.id, action: "created" });
      }
    }

    return NextResponse.json({ success: true, results });
  } catch (error) {
    console.error("send-to-notion error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "發送失敗" },
      { status: 500 }
    );
  }
}
