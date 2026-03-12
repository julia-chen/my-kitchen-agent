import { NextResponse } from "next/server";
import { listIngredientPages } from "@/lib/notion";

export async function GET() {
  try {
    const ingredients = await listIngredientPages();
    return NextResponse.json(ingredients);
  } catch (error) {
    console.error("listIngredientPages error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "取得清單失敗" },
      { status: 500 }
    );
  }
}
