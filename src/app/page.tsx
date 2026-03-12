"use client";

import { useState, useEffect } from "react";

type IngredientRow = {
  id: string;
  ingredient: string;
  quantity: string;
  purchaseDate: string;
  stockStatus: string;
  isNew?: boolean;
  linkedPageId?: string | null;
  matchedName?: string;
};

type NotionIngredient = { pageId: string; name: string };

// 範例 JSON 資料
const SAMPLE_JSON = [
  { ingredient: "高麗菜", quantity: "1 顆", purchaseDate: "2025-03-10", stockStatus: "充足" },
  { ingredient: "紅蘿蔔", quantity: "2 根", purchaseDate: "2025-03-08", stockStatus: "充足" },
  { ingredient: "雞蛋", quantity: "12 顆", purchaseDate: "2025-03-05", stockStatus: "不足" },
];

export default function Home() {
  const [previewImage, setPreviewImage] = useState<string | null>(null);
  const [rows, setRows] = useState<IngredientRow[]>([]);
  const [jsonInput, setJsonInput] = useState(JSON.stringify(SAMPLE_JSON, null, 2));
  const [notionIngredients, setNotionIngredients] = useState<NotionIngredient[]>([]);
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [manualSelectFor, setManualSelectFor] = useState<string | null>(null);

  const handleImageUpload = async (file: File) => {
    setPreviewImage(URL.createObjectURL(file));
    setMessage(null);

    const formData = new FormData();
    formData.append("image", file);

    try {
      const res = await fetch("/api/parse-ingredients", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "解析失敗");
      }

      const items = (data.items ?? []) as Array<{
        ingredient: string;
        quantity?: string;
        purchaseDate?: string;
        stockStatus?: string;
      }>;

      const jsonArray = items.map((item) => ({
        ingredient: item.ingredient || "",
        quantity: item.quantity ?? "",
        purchaseDate: item.purchaseDate ?? "",
        stockStatus: item.stockStatus ?? "",
      }));

      setJsonInput(JSON.stringify(jsonArray, null, 2));

      const newRows: IngredientRow[] = jsonArray.map((item, i) => ({
        id: `row-${Date.now()}-${i}`,
        ingredient: item.ingredient,
        quantity: item.quantity,
        purchaseDate: item.purchaseDate,
        stockStatus: item.stockStatus,
      }));

      setRows(newRows);
      if (newRows.length > 0) {
        await matchAllIngredients(newRows);
      }
    } catch (error) {
      console.error("handleImageUpload error:", error);
      setMessage({
        type: "error",
        text: error instanceof Error ? error.message : "解析失敗",
      });
    }
  };

  const loadFromJson = () => {
    try {
      const parsed = JSON.parse(jsonInput) as Array<{
        ingredient: string;
        quantity?: string;
        purchaseDate?: string;
        stockStatus?: string;
      }>;
      const newRows: IngredientRow[] = parsed.map((item, i) => ({
        id: `row-${Date.now()}-${i}`,
        ingredient: item.ingredient || "",
        quantity: item.quantity ?? "",
        purchaseDate: item.purchaseDate ?? "",
        stockStatus: item.stockStatus ?? "",
      }));
      setRows(newRows);
      matchAllIngredients(newRows);
    } catch {
      setMessage({ type: "error", text: "JSON 格式錯誤" });
    }
  };

  const matchAllIngredients = async (rowsToMatch: IngredientRow[]) => {
    setLoading(true);
    const updated: IngredientRow[] = [];
    for (const row of rowsToMatch) {
      try {
        const res = await fetch("/api/match-ingredient", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ standard_name: row.ingredient }),
        });
        const data = await res.json();
        if (data.isNew) {
          updated.push({ ...row, isNew: true, linkedPageId: null });
        } else {
          updated.push({
            ...row,
            isNew: false,
            linkedPageId: data.pageId,
            matchedName: data.name,
          });
        }
      } catch {
        updated.push({ ...row, isNew: true, linkedPageId: null });
      }
    }
    setRows(updated);
    setLoading(false);
  };

  const fetchNotionIngredients = async () => {
    try {
      const res = await fetch("/api/notion-ingredients");
      const data = await res.json();
      if (Array.isArray(data)) setNotionIngredients(data);
    } catch {
      setMessage({ type: "error", text: "無法載入 Notion 清單" });
    }
  };

  const handleSelectLinked = (rowId: string, pageId: string) => {
    setRows((prev) =>
      prev.map((r) =>
        r.id === rowId
          ? { ...r, linkedPageId: pageId, isNew: false, matchedName: notionIngredients.find((i) => i.pageId === pageId)?.name }
          : r
      )
    );
    setManualSelectFor(null);
  };

  const sendToNotion = async () => {
    setSending(true);
    setMessage(null);
    try {
      const res = await fetch("/api/send-to-notion", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          rows: rows.map((r) => ({
            ingredient: r.ingredient,
            quantity: r.quantity,
            purchaseDate: r.purchaseDate,
            stockStatus: r.stockStatus,
            isNew: r.isNew,
            linkedPageId: r.linkedPageId,
          })),
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setMessage({ type: "success", text: `已成功發送 ${data.results?.length ?? 0} 筆至 Notion` });
      } else {
        setMessage({ type: "error", text: data.error || "發送失敗" });
      }
    } catch {
      setMessage({ type: "error", text: "發送失敗" });
    }
    setSending(false);
  };

  useEffect(() => {
    loadFromJson();
  }, []);

  useEffect(() => {
    if (manualSelectFor) fetchNotionIngredients();
  }, [manualSelectFor]);

  return (
    <div className="min-h-screen bg-[#faf8f5] text-[#2c2c2c]">
      <header className="border-b border-[#e8e4de] bg-white/80 backdrop-blur-sm sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center gap-2">
          <span className="text-xl font-semibold tracking-tight text-[#2d5a3d]">
            廚房食材管理
          </span>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-6 flex flex-col lg:flex-row gap-6">
        {/* 左邊：預覽圖片 */}
        <section className="lg:w-2/5 shrink-0">
          <div className="rounded-xl overflow-hidden bg-white border border-[#e8e4de] shadow-sm aspect-square flex items-center justify-center">
            {previewImage ? (
              <img
                src={previewImage}
                alt="預覽"
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="text-center text-[#9a9590] p-8">
                <p className="text-sm">上傳或拖放圖片預覽</p>
                <input
                  type="file"
                  accept="image/*"
                  className="mt-4 block mx-auto text-sm text-[#6b6560] file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:bg-[#2d5a3d]/10 file:text-[#2d5a3d] file:font-medium hover:file:bg-[#2d5a3d]/20"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) {
                      void handleImageUpload(f);
                    }
                  }}
                />
              </div>
            )}
          </div>
        </section>

        {/* 右邊：可編輯表格 */}
        <section className="flex-1 min-w-0">
          <div className="rounded-xl overflow-hidden bg-white border border-[#e8e4de] shadow-sm">
            <div className="px-4 py-3 border-b border-[#e8e4de] flex items-center justify-between">
              <h2 className="font-medium text-[#2c2c2c]">食材清單</h2>
              <div className="flex gap-2">
                <textarea
                  placeholder="貼上 JSON"
                  className="hidden"
                  id="json-src"
                  value={jsonInput}
                  onChange={(e) => setJsonInput(e.target.value)}
                />
                <button
                  onClick={loadFromJson}
                  disabled={loading}
                  className="px-3 py-1.5 text-sm rounded-lg bg-[#2d5a3d]/10 text-[#2d5a3d] hover:bg-[#2d5a3d]/20 disabled:opacity-50"
                >
                  {loading ? "匹配中…" : "從 JSON 載入"}
                </button>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-[#e8e4de] bg-[#faf8f5]">
                    <th className="text-left py-3 px-4 text-xs font-medium text-[#6b6560]">食材</th>
                    <th className="text-left py-3 px-4 text-xs font-medium text-[#6b6560]">數量</th>
                    <th className="text-left py-3 px-4 text-xs font-medium text-[#6b6560]">購買日期</th>
                    <th className="text-left py-3 px-4 text-xs font-medium text-[#6b6560]">庫存狀態</th>
                    <th className="w-20" />
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => (
                    <tr key={row.id} className="border-b border-[#e8e4de]/60 hover:bg-[#faf8f5]/50">
                      <td className="py-2 px-4">
                        <div className="flex items-center gap-2">
                          <input
                            value={row.ingredient}
                            onChange={(e) =>
                              setRows((prev) =>
                                prev.map((r) =>
                                  r.id === row.id ? { ...r, ingredient: e.target.value } : r
                                )
                              )
                            }
                            className="w-full min-w-[120px] py-1.5 px-2 rounded border border-[#e8e4de] bg-transparent text-sm focus:outline-none focus:ring-1 focus:ring-[#2d5a3d] focus:border-transparent"
                          />
                          {row.isNew && (
                            <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-[#f59e0b]/20 text-[#b45309] whitespace-nowrap">
                              將建立新頁面
                            </span>
                          )}
                          {row.isNew && (
                            <div className="relative">
                              <button
                                onClick={() => setManualSelectFor(manualSelectFor === row.id ? null : row.id)}
                                className="text-xs text-[#2d5a3d] underline hover:no-underline"
                              >
                                選擇連結
                              </button>
                              {manualSelectFor === row.id && (
                                <div className="absolute left-0 top-full mt-1 z-20 w-56 max-h-48 overflow-y-auto rounded-lg border border-[#e8e4de] bg-white shadow-lg py-1">
                                  {notionIngredients.map((i) => (
                                    <button
                                      key={i.pageId}
                                      onClick={() => handleSelectLinked(row.id, i.pageId)}
                                      className="block w-full text-left px-3 py-2 text-sm hover:bg-[#2d5a3d]/10"
                                    >
                                      {i.name}
                                    </button>
                                  ))}
                                  {notionIngredients.length === 0 && (
                                    <p className="px-3 py-2 text-sm text-[#9a9590]">無可用項目</p>
                                  )}
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="py-2 px-4">
                        <input
                          value={row.quantity}
                          onChange={(e) =>
                            setRows((prev) =>
                              prev.map((r) =>
                                r.id === row.id ? { ...r, quantity: e.target.value } : r
                              )
                            )
                          }
                          className="w-full min-w-[80px] py-1.5 px-2 rounded border border-[#e8e4de] bg-transparent text-sm focus:outline-none focus:ring-1 focus:ring-[#2d5a3d] focus:border-transparent"
                        />
                      </td>
                      <td className="py-2 px-4">
                        <input
                          type="date"
                          value={row.purchaseDate}
                          onChange={(e) =>
                            setRows((prev) =>
                              prev.map((r) =>
                                r.id === row.id ? { ...r, purchaseDate: e.target.value } : r
                              )
                            )
                          }
                          className="w-full min-w-[120px] py-1.5 px-2 rounded border border-[#e8e4de] bg-transparent text-sm focus:outline-none focus:ring-1 focus:ring-[#2d5a3d] focus:border-transparent"
                        />
                      </td>
                      <td className="py-2 px-4">
                        <input
                          value={row.stockStatus}
                          onChange={(e) =>
                            setRows((prev) =>
                              prev.map((r) =>
                                r.id === row.id ? { ...r, stockStatus: e.target.value } : r
                              )
                            )
                          }
                          placeholder="如：充足、不足"
                          className="w-full min-w-[80px] py-1.5 px-2 rounded border border-[#e8e4de] bg-transparent text-sm focus:outline-none focus:ring-1 focus:ring-[#2d5a3d] focus:border-transparent"
                        />
                      </td>
                      <td />
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* 發送到 Notion 按鈕 */}
          <div className="mt-6 flex flex-col gap-3">
            <button
              onClick={sendToNotion}
              disabled={sending || rows.length === 0}
              className="w-full py-3 px-4 rounded-xl bg-[#2d5a3d] text-white font-medium hover:bg-[#244a32] disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {sending ? "發送中…" : "發送到 Notion"}
            </button>
            {message && (
              <p
                className={`text-sm ${
                  message.type === "success" ? "text-[#2d5a3d]" : "text-[#b45309]"
                }`}
              >
                {message.text}
              </p>
            )}
          </div>

          {/* JSON 輸入區 */}
          <details className="mt-4">
            <summary className="cursor-pointer text-sm text-[#6b6560]">編輯 JSON 資料</summary>
            <textarea
              value={jsonInput}
              onChange={(e) => setJsonInput(e.target.value)}
              className="mt-2 w-full h-32 p-3 rounded-lg border border-[#e8e4de] text-sm font-mono resize-y focus:outline-none focus:ring-1 focus:ring-[#2d5a3d]"
              placeholder='[{"ingredient":"高麗菜","quantity":"1 顆","purchaseDate":"2025-03-10","stockStatus":"充足"}]'
            />
          </details>
        </section>
      </main>
    </div>
  );
}
