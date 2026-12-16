import { NextResponse } from "next/server";
import { suggestIssueClassification } from "@/features/issues/lifecycle";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { title?: string; description?: string };
    const title = body.title || "";
    const description = body.description || "";
    const suggestion = suggestIssueClassification(title, description);

    return NextResponse.json({
      suggestion,
      modelUsed: "rule-based-classifier",
    });
  } catch {
    return NextResponse.json({ suggestion: null });
  }
}
