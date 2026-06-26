import { NextResponse } from "next/server";
import Groq from "groq-sdk";
import { connectDB as dbConnect } from "@/lib/mongodb";

export async function POST(req: Request) {
  try {
    // 1. Call dbConnect()
    await dbConnect();

    // 2. Read the pitch text from request body
    const body = await req.json();
    const pitch = body.pitch || body.text || body.pitchText || "";

    if (!pitch || !pitch.trim()) {
      return NextResponse.json(
        { error: "Pitch text is required" },
        { status: 400 }
      );
    }

    const apiKey = process.env.GROQ_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: "GROQ_API_KEY is not configured" },
        { status: 500 }
      );
    }

    // 3. Build system+user messages with the copywriter prompt
    const messages = [
      {
        role: "system" as const,
        content: "You are a professional copywriter. Polish and improve the user's pitch text to make it compelling, clear, and professional while preserving its original intent.",
      },
      {
        role: "user" as const,
        content: pitch.trim(),
      },
    ];

    // 4. Call Groq with process.env.GROQ_API_KEY
    const groq = new Groq({ apiKey });
    const res = await groq.chat.completions.create({
      model: body.model ?? "llama-3.1-8b-instant",
      messages,
    });

    // 5. Return res.choices[0].message.content
    const content = res.choices[0]?.message?.content ?? "";
    return NextResponse.json({ text: content });
  } catch (error: any) {
    console.error("Polish pitch error:", error);
    return NextResponse.json(
      { error: "An internal server error occurred" },
      { status: 500 }
    );
  }
}
