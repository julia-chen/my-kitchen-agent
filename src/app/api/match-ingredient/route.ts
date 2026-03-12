import { NextRequest, NextResponse } from "next/server";
import { matchIngredient } from "@/lib/notion";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { standard_name } = body;

    if (typeof standard_name !== "string") {
      return NextResponse.json(
        { error: "standard_name 為必填字串" },
        { status: 400 }
      );
    }

    const result = await matchIngredient(standard_name);
    return NextResponse.json(result);
  } catch (error) {
    console.error("matchIngredient error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "匹配失敗" },
      { status: 500 }
    );
  }
}
