import { NextRequest, NextResponse } from "next/server";
import { ZodError } from "zod";
import { getUserFromRequest } from "@/lib/auth";
import { mentorReplySchema } from "@/lib/validations";
import { addMentorReply, canAccessDoubt } from "@/services/doubt.service";
import { generateAIResponseForFollowUp } from "@/services/rag.service";

export async function POST(request: NextRequest) {
  try {
    const user = getUserFromRequest(request);

    if (!user) {
      return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    }

    const body = await request.json();
    const input = mentorReplySchema.parse(body);
    const hasAccess = await canAccessDoubt(input.doubtId, user.id, user.role);

    if (!hasAccess) {
      return NextResponse.json({ error: "Forbidden." }, { status: 403 });
    }

    let doubt;

    if (user.role === "student") {
      // 1. Save student follow-up question
      await addMentorReply({
        ...input,
        mentorId: user.id,
        mentorName: user.name,
        authorRole: "student",
      });

      // 2. Generate contextual AI response based on full history
      const { answer, recommendedResources } = await generateAIResponseForFollowUp(input.doubtId, input.message);

      // 3. Save AI's response to the thread
      doubt = await addMentorReply({
        doubtId: input.doubtId,
        message: answer,
        mentorId: "000000000000000000000000",
        mentorName: "Learning Assistant",
        authorRole: "mentor",
        recommendedResources,
      });
    } else {
      // Mentor manually replying
      doubt = await addMentorReply({
        ...input,
        mentorId: user.id,
        mentorName: user.name,
        authorRole: "mentor",
      });
    }

    return NextResponse.json({ data: doubt }, { status: 201 });
  } catch (error) {
    if (error instanceof ZodError) {
      return NextResponse.json(
        { error: "Invalid mentor reply.", details: error.flatten() },
        { status: 400 },
      );
    }

    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to send mentor reply." },
      { status: 400 },
    );
  }
}
