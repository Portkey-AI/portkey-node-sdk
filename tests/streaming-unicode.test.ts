import { Stream } from '../src/streaming';

test.each(['\u0085', '\u2028', '\u2029'])(
  'keeps Unicode separator %# inside the JSON string',
  async (separator) => {
    const value = { text: 'A' + separator + 'B' };
    const wire = 'data: ' + JSON.stringify(value) + '\n\n';
    const events = [];
    for await (const event of new Stream(new Response(wire))) {
      events.push(event);
    }
    expect(events).toEqual([value]);
  }
);
