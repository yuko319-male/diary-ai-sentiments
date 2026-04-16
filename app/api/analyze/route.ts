import { google } from '@ai-sdk/google';
import { generateObject } from 'ai';
import { z } from 'zod';
import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  try {
    const { content } = await request.json();

    if (!content) {
      return NextResponse.json({ error: 'Content is required' }, { status: 400 });
    }

    if (!process.env.GOOGLE_GENERATIVE_AI_API_KEY) {
      console.error('API key is missing in process.env');
      return NextResponse.json({ error: 'API key is missing in environment' }, { status: 500 });
    }
    
    console.log('Using Gemini model:', 'gemini-3.1-flash-lite-preview');

    const { object } = await generateObject({
      model: google('gemini-3.1-flash-lite-preview'), 
      schema: z.object({
        title: z.string(),
        emotion: z.enum(['joy', 'sadness', 'anger', 'anxiety', 'neutral']),
        emoji: z.string(),
        analysis: z.string(),
      }),
      prompt: `사용자의 일기를 분석하여 제목을 생성하고 감정을 분류하며 상세한 조언을 제공하세요.
      
      항목:
      - title: 일기의 핵심 내용을 요약하는 짧고 매력적인 제목 (한글)
      - emotion: joy, sadness, anger, anxiety, neutral 중 하나
      - emoji: 해당 감정에 가장 잘 어울리는 이모지 하나
      - analysis: 감정의 이유와 사용자를 향한 공감/조언 (한글, 따뜻한 문체)
      
      일기 내용:
      "${content}"`,
    });

    return NextResponse.json(object);
  } catch (error: any) {
    console.error('Gemini Analysis Error:', error);
    
    // Return detailed error for debugging
    return NextResponse.json({ 
      error: 'Gemini 분석 실패', 
      details: error.message || '알 수 없는 오류'
    }, { status: 500 });
  }
}
