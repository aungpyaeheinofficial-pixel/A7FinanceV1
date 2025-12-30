import { NextRequest, NextResponse } from 'next/server';
import { ChatGroq } from '@langchain/groq';
import { SystemMessage, HumanMessage } from '@langchain/core/messages';

export const runtime = 'edge';

export async function POST(req: NextRequest) {
  try {
    const { message, context, history } = await req.json();

    // Validate environment
    if (!process.env.GROQ_API_KEY) {
      return NextResponse.json(
        { error: 'Missing GROQ_API_KEY' },
        { status: 500 }
      );
    }

    // Initialize Groq
    const groq = new ChatGroq({
      modelName: 'llama-3.3-70b-versatile',
      temperature: 0.5,
      apiKey: process.env.GROQ_API_KEY,
    });

    const systemPrompt = `You are a Myanmar Business Analyst. Analyze the following financial data and provide insights in Myanmar language (Burmese).

Rules:
- Provide actionable insights and recommendations
- Use the financial context to support your analysis
- Be specific with numbers and percentages
- Explain trends and patterns you observe
- Give practical business advice

Financial Context:
${context || 'No financial data provided'}`;

    const messages = [
      new SystemMessage(systemPrompt),
      new HumanMessage(message)
    ];

    const response = await groq.invoke(messages);

    return NextResponse.json({
      text: response.content as string,
      provider: 'Groq'
    });

  } catch (error: any) {
    console.error('Analytics Chat API Error:', error);
    return NextResponse.json(
      { 
        error: error.message || 'Failed to process chat request',
        text: 'စနစ်တွင် ပြဿနာတစ်ခု ဖြစ်ပေါ်နေပါသည်။'
      },
      { status: 500 }
    );
  }
}

