import { Client } from "@notionhq/client";

const notion = new Client({
  auth: process.env.NOTION_API_KEY,
});

const INGREDIENT_DATABASE_ID = process.env.NOTION_INGREDIENT_DATABASE_ID!;

export type MatchIngredientResult =
  | { isNew: false; pageId: string; name: string }
  | { isNew: true };

/**
 * 根據 Gemini 解析出的 standard_name 在 Notion 中匹配食材
 * 1. 先搜尋 Name 屬性
 * 2. 找不到則搜尋 Aliases 屬性
 * 3. 仍找不到則回傳 isNew: true
 */
export async function matchIngredient(
  standardName: string
): Promise<MatchIngredientResult> {
  if (!INGREDIENT_DATABASE_ID || !process.env.NOTION_API_KEY) {
    throw new Error("NOTION_INGREDIENT_DATABASE_ID 或 NOTION_API_KEY 未設定");
  }

  const trimmedName = standardName.trim();
  if (!trimmedName) {
    return { isNew: true };
  }

  // 1. 先搜尋 Name 屬性 (title 類型)
  try {
    const nameResult = await notion.databases.query({
      database_id: INGREDIENT_DATABASE_ID,
      filter: {
        property: "Name",
        title: {
          equals: trimmedName,
        },
      },
    });

    if (nameResult.results.length > 0) {
      const page = nameResult.results[0];
      if ("id" in page) {
        const name =
          "properties" in page &&
          page.properties?.Name &&
          "title" in page.properties.Name
            ? page.properties.Name.title
                .map((t: { plain_text: string }) => t.plain_text)
                .join("")
            : trimmedName;
        return { isNew: false, pageId: page.id, name };
      }
    }
  } catch {
    // 若 Name 屬性不存在或查詢失敗，繼續嘗試 Aliases
  }

  // 2. 搜尋 Aliases 屬性 (依序嘗試 multi_select、rich_text)
  for (const filter of [
    { property: "Aliases", multi_select: { contains: trimmedName } },
    { property: "Aliases", rich_text: { contains: trimmedName } },
  ]) {
    try {
      const aliasesResult = await notion.databases.query({
        database_id: INGREDIENT_DATABASE_ID,
        filter: filter as any,
      });

      if (aliasesResult.results.length > 0) {
        const page = aliasesResult.results[0];
        if ("id" in page) {
          const name =
            "properties" in page &&
            page.properties?.Name &&
            "title" in page.properties.Name
              ? (page.properties.Name as { title: { plain_text: string }[] }).title
                  .map((t) => t.plain_text)
                  .join("")
              : trimmedName;
          return { isNew: false, pageId: page.id, name };
        }
      }
    } catch {
      // 此 filter 類型不適用，嘗試下一個
    }
  }

  // 3. 都找不到，回傳 isNew
  return { isNew: true };
}

export async function listIngredientPages() {
  if (!INGREDIENT_DATABASE_ID || !process.env.NOTION_API_KEY) {
    throw new Error("NOTION_INGREDIENT_DATABASE_ID 或 NOTION_API_KEY 未設定");
  }

  const results = await notion.databases.query({
    database_id: INGREDIENT_DATABASE_ID,
    page_size: 100,
  });

  return results.results.map((page) => {
    if (!("id" in page) || !("properties" in page)) return null;
    const nameProp = page.properties?.Name;
    const name =
      nameProp && "title" in nameProp
        ? (nameProp as { title: { plain_text: string }[] }).title
            .map((t) => t.plain_text)
            .join("")
        : "未命名";
    return { pageId: page.id, name };
  }).filter(Boolean) as { pageId: string; name: string }[];
}

export { notion };
