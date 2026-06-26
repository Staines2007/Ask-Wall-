import { NextResponse } from "next/server";
import Groq from "groq-sdk";
import { CheckIn } from "@/lib/dbWrapper";

type ChatMessage = {
  role: "system" | "user" | "assistant";
  content: string;
};

export async function POST(request: Request) {
  const apiKey = process.env.GROQ_API_KEY;

  if (!apiKey) {
    return NextResponse.json(
      { error: "GROQ_API_KEY is not configured" },
      { status: 500 }
    );
  }

  const body = await request.json();
  const messages = body.messages as ChatMessage[] | undefined;
  const prompt = body.prompt as string | undefined;
  const groq = new Groq({ apiKey });

  // Read the last 7 check-ins from MongoDB (or in-memory mock)
  let checkins: any[] = [];
  try {
    checkins = await CheckIn.find().sort({ createdAt: -1 }).limit(7);
  } catch (err) {
    console.error("Error reading check-ins from MongoDB:", err);
  }

  // Format check-ins as a short list
  const checkinsListText = checkins.length > 0
    ? checkins.map((c: any) => {
        const date = c.createdAt ? new Date(c.createdAt).toLocaleDateString() : '';
        const author = c.username || c.authorName || 'Anonymous';
        const text = c.content || c.text || c.message || c.title || '';
        return date ? `- [${date}] ${author}: ${text}` : `- ${author}: ${text}`;
      }).join("\n")
    : "No recent check-ins found.";

  const insertionText = `\n\nRecent check-ins:\n${checkinsListText}`;

  // Insert check-ins into the user message
  let finalMessages: ChatMessage[] = [];
  if (messages && messages.length > 0) {
    finalMessages = messages.map(m => ({ ...m })); // Deep copy messages array
    let lastUserIdx = -1;
    for (let i = finalMessages.length - 1; i >= 0; i--) {
      if (finalMessages[i].role === "user") {
        lastUserIdx = i;
        break;
      }
    }
    if (lastUserIdx !== -1) {
      finalMessages[lastUserIdx].content = finalMessages[lastUserIdx].content + insertionText;
    } else {
      finalMessages.push({
        role: "user",
        content: insertionText.trim()
      });
    }
  } else {
    finalMessages = [
      {
        role: "user",
        content: (prompt ?? "") + insertionText,
      }
    ];
  }

  const completion = await groq.chat.completions.create({
    model: body.model ?? "llama-3.1-8b-instant",
    messages: finalMessages,
  });

  return NextResponse.json({
    text: completion.choices[0]?.message?.content ?? "",
  });
}
