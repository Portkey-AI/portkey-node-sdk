import { Stream } from '../src/streaming';

async function readEvents(...chunks: string[]) {
  const body = new ReadableStream<Uint8Array>({
    start(controller) {
      for (const chunk of chunks) {
        controller.enqueue(new TextEncoder().encode(chunk));
      }
      controller.close();
    },
  });
  const events = [];
  for await (const event of new Stream<unknown>(new Response(body))) {
    events.push(event);
  }
  return events;
}

describe('SSE line boundaries', () => {
  test.each(['\n', '\r\n', '\r'])(
    'keeps consecutive data fields together with %j endings',
    async (eol) => {
      const wire = [
        'data: {"a":1,',
        'data: "b":2}',
        '',
        'data: 3',
        '',
        '',
      ].join(eol);
      for (let i = 1; i < wire.length; i++) {
        const events = await readEvents(wire.slice(0, i), wire.slice(i));
        expect(events).toEqual([{ a: 1, b: 2 }, 3]);
      }
    }
  );

  test('does not dispatch a data line without a blank line at EOF', async () => {
    expect(await readEvents('data: 1\n\ndata: 2\n')).toEqual([1]);
  });

  test('keeps an event name attached to the next data line', async () => {
    expect(await readEvents('event: ping\n', 'data: 1\n\n')).toEqual([]);
  });
});
