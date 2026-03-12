import { NextRequest, NextResponse } from "next/server";
import { GoogleGenerativeAI } from "@google/generative-ai";

export const runtime = "nodejs";

const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const GEMINI_MODEL = process.env.GEMINI_MODEL ?? "gemini-1.5-flash";

type ParsedItem = {
  ingredient: string;
  quantity?: string;
  purchaseDate?: string;
  stockStatus?: string;
};

const systemPrompt = `
你是一個廚房食材助理。請從提供的收據或冰箱照片中辨識食材，並以 JSON 陣列輸出。

欄位說明（必須使用以下 exact 欄位名稱）：
- ingredient：標準化的食材名稱（繁體中文，適合當作 key / 用來對應 Notion）
- quantity：購買或目前的數量（盡量保留原文字，如「1 顆」「500g」）
- purchaseDate：購買日期，若圖片中可推斷，請用 YYYY-MM-DD；若無法判斷則留空字串
- stockStatus：庫存狀態，從「充足」「普通」「不足」中挑一個最接近的，若無法判斷請留空字串

請只回傳純 JSON，不要加上任何說明文字。範例：
[
  {
    "ingredient": "高麗菜",
    "quantity": "1 顆",
    "purchaseDate": "2025-03-10",
    "stockStatus": "充足"
  },
  {
    "ingredient": "紅蘿蔔",
    "quantity": "2 根",
    "purchaseDate": "2025-03-08",
    "stockStatus": "充足"
  }
]
`.trim();

function extractJson(text: string): ParsedItem[] {
  const trimmed = text.trim();
  try {
    return JSON.parse(trimmed);
  } catch {
    // 嘗試從 ```json 區塊中擷取
    const match = trimmed.match(/```json([\\s\\S]*?)```/i) || trimmed.match(/```([\\s\\S]*?)```/i);
    if (match) {
      return JSON.parse(match[1].trim());
    }
    throw new Error("無法解析 Gemini 回傳的 JSON");
  }
}

export async function POST(req: NextRequest) {
  try {
    if (!GEMINI_API_KEY) {
      return NextResponse.json(
        { error: "GEMINI_API_KEY 未設定" },
        { status: 500 }
      );
    }

    const formData = await req.formData();
    const file = formData.get("image");

    if (!file || !(file instanceof Blob)) {
      return NextResponse.json(
        { error: "請以上傳欄位名稱 image 傳入圖片檔案" },
        { status: 400 }
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const genAI = new GoogleGenerativeAI(GEMINI_API_KEY);
    const model = genAI.getGenerativeModel({ model: GEMINI_MODEL });

    const result = await model.generateContent([
      { text: systemPrompt },
      {
        inlineData: {
          data: buffer.toString("base64"),
          mimeType: file.type || "image/jpeg",
        },
      },
    ]);

    const text = result.response.text();
    const items = extractJson(text);

    if (!Array.isArray(items)) {
      throw new Error("Gemini 回傳格式非陣列");
    }

    const normalized: ParsedItem[] = items
      .map((item) => ({
        ingredient: String((item as { ingredient?: string; standard_name?: string }).ingredient ?? (item as { standard_name?: string }).standard_name ?? "").trim(),
        quantity: (item as { quantity?: string }).quantity ? String((item as { quantity?: string }).quantity) : "",
        purchaseDate: (item as { purchaseDate?: string; purchase_date?: string }).purchaseDate ?? (item as { purchase_date?: string }).purchase_date ?? "",
        stockStatus: (item as { stockStatus?: string; stock_status?: string }).stockStatus ?? (item as { stock_status?: string }).stock_status ?? "",
      }))
      .filter((i) => i.ingredient);

    return NextResponse.json({ items: normalized });
  } catch (error) {
    console.error("parse-ingredients error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "解析失敗" },
      { status: 500 }
    );
  }
}

