import { runLoop } from '@/lib/loop-engine';
import type { LoopRequest, LoopSSEEvent } from '@/types/loop';

export const runtime = 'nodejs';
export const maxDuration = 300; // 5 minutes max

export async function POST(request: Request) {
  const body: LoopRequest = await request.json();

  // Validate
  if (body.mode === 'verify' && (!body.code || !body.code.trim())) {
    return new Response(
      JSON.stringify({ error: 'code is required in verify mode' }),
      { status: 400, headers: { 'Content-Type': 'application/json' } }
    );
  }
  if (body.mode === 'generate' && (!body.task || !body.task.trim())) {
    return new Response(
      JSON.stringify({ error: 'task is required in generate mode' }),
      { status: 400, headers: { 'Content-Type': 'application/json' } }
    );
  }
  if (!body.language) {
    body.language = 'typescript';
  }

  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      const emit = (event: LoopSSEEvent) => {
        const data = JSON.stringify(event);
        controller.enqueue(encoder.encode(`data: ${data}\n\n`));
      };

      try {
        await runLoop(body, { emit });
        controller.enqueue(encoder.encode('data: [DONE]\n\n'));
      } catch (error: unknown) {
        const message = error instanceof Error ? error.message : 'Loop failed';
        emit({ type: 'error', message });
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      Connection: 'keep-alive',
    },
  });
}
