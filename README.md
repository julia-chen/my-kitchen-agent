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
git clone [https://github.com/julia-chen/my-kitchen-agent.git](https://github.com/julia-chen/my-kitchen-agent.git)
cd my-kitchen-agent
npm install