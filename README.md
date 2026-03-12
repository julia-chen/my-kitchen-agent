# my-kitchen-agent

A mobile-first Web Application designed to automate household inventory tracking. It leverages the power of **Google Gemini 1.5 Flash** vision capabilities to sync physical supermarket receipts or digital PDF invoices directly to a **Notion** database.

## ✨ Core Features

- **Intelligent OCR Parsing**: Utilizes Gemini 1.5 Flash to process multi-language receipts (Traditional Chinese, English, Japanese).
- **Mobile-First UI**: Optimized interface for capturing photos and quick confirmation on-the-go.
- **Semantic Matching**: Automatically aligns receipt items with existing Notion entries using AI-driven context.
- **Inventory Label Management**: Updates Notion properties including `High`, `Low`, `Have back up` tags, `Shopping Date`, and `In Stock` status.

## 🛠 Tech Stack

- **Frontend**: Next.js 14+ (App Router), Tailwind CSS, Shadcn/UI
- **Backend**: Next.js API Routes, Notion SDK, Google Generative AI SDK
- **Deployment**: Render (Web Service)
- **AI Model**: Gemini 1.5 Flash

## 🚀 Getting Started

### 1. Clone the Repository

```bash
git clone https://github.com/julia-chen/my-kitchen-agent.git
cd my-kitchen-agent
npm install
```

### 2. Environment Variables (.env.local)

Create a .env.local file in the root directory and fill in the following:

```bash
GEMINI_API_KEY=your_gemini_api_key
NOTION_TOKEN=your_notion_integration_token
NOTION_DB_ID=your_notion_database_id
```

### 3. Run Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

## 📋 Database Setup

Ensure your Notion database has the following properties:

- **Name** (Title)
- **Quantity** (Select): High, Low, Have back up
- **In Stock** (Checkbox)
- **Shopping Date** (Date)

## ⚖️ License

This project is licensed under the **MIT License**.

## 功能

- **左側**：圖片預覽（上傳食材照片）
- **右側**：可編輯表格（食材、數量、購買日期、庫存狀態）
- 從 JSON 載入資料，自動匹配 Notion 既有食材
- `isNew: true` 時顯示橘色「將建立新頁面」標籤，可手動選擇連結現有項目
- 底部「發送到 Notion」按鈕

## 設定

1. 複製 `.env.example` 為 `.env.local`
2. 填入 `NOTION_API_KEY` 與 `NOTION_INGREDIENT_DATABASE_ID`
3. Notion 食材資料庫需有：`Name` (title)、`Aliases`（multi_select 或 rich_text，選填）、`數量`、`購買日期`、`庫存狀態`

## API

- `POST /api/match-ingredient`：輸入 `standard_name`，回傳 `{ isNew, pageId?, name? }`
- `GET /api/notion-ingredients`：取得 Notion 食材清單供手動連結
- `POST /api/send-to-notion`：發送表格資料到 Notion

