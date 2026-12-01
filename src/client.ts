const endpoint = 'https://api.acedata.cloud/localization/translate';
const sizeLimit = 4096;
const messageSizeLimit = 1024;
const encoder = new TextEncoder();
const placeholders = /(?:%%|[$%]?\{[\w.-]+\}|\{\{\s*[\w.-]+\s*\}\}|%(?:\([\w.-]+\)|\d+\$)?[sdifoxXc])/g;
const sequential = /^%[sdifoxXc]$/;

export const locales = ['en', 'de', 'pt', 'es', 'fr', 'zh-CN', 'zh-TW', 'it', 'ko', 'ja', 'ru', 'pl', 'fi', 'sv', 'el', 'uk', 'ar', 'sr'] as const;
export type TranslationInput = { json: string; locale: typeof locales[number]; confirmed: boolean };
export type TranslationOutput = { translatedJson: string; locale: string; traceId: string };

type JsonObject = Record<string, unknown>;
type Container = JsonObject | unknown[];
type Message = { container: Container; key: string; path: string; value: string };

function isObject(value: unknown): value is JsonObject {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function tokenSignature(value: string) {
  const tokens = value.match(placeholders) ?? [];
  return JSON.stringify([tokens.filter(token => sequential.test(token)), tokens.filter(token => !sequential.test(token)).sort()]);
}

function collectMessages(input: JsonObject): Message[] {
  const messages: Message[] = [];
  const pending: [Container, string][] = [[input, '']];
  while (pending.length) {
    const [container, parent] = pending.pop()!;
    for (const [key, value] of Object.entries(container)) {
      const path = parent + '/' + key.replace(/~/g, '~0').replace(/\//g, '~1');
      if (typeof value === 'string' && value.trim()) messages.push({ container, key, path, value });
      if (Array.isArray(value) || isObject(value)) pending.push([value, path]);
    }
  }
  return messages;
}

export async function translate(input: TranslationInput, apiKey: string): Promise<TranslationOutput> {
  const key = apiKey.trim();
  if (!key || /^Bearer\s/i.test(key)) throw new Error('Enter the application API key without the Bearer prefix.');
  if (!input.confirmed) throw new Error('Confirm the billable translation before running this tool.');
  if (!input.json || encoder.encode(input.json).length > sizeLimit) throw new Error(`Use a JSON object up to ${sizeLimit} UTF-8 bytes.`);

  let source: unknown;
  try { source = JSON.parse(input.json); } catch { throw new Error('Enter a valid JSON object.'); }
  if (!isObject(source)) throw new Error('Enter a valid JSON object.');
  const messages = collectMessages(source);
  if (!messages.length) throw new Error('The JSON object has no strings to translate.');
  if (messages.some(({ path, value }) => encoder.encode(JSON.stringify([path, value])).length > messageSizeLimit)) {
    throw new Error(`Each text value and JSON path must fit within ${messageSizeLimit} UTF-8 bytes.`);
  }

  const content = Object.fromEntries(messages.map(({ path, value }) => [path, value]));
  let response: Response;
  try {
    response = await fetch(endpoint, {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
      body: JSON.stringify({ input: content, locale: input.locale, extension: 'json', model: 'gpt-3.5' }),
      redirect: 'error',
      signal: AbortSignal.timeout(45000)
    });
  } catch {
    throw new Error('Could not confirm the translation request. Check the original request record.');
  }
  if (!response.ok) throw new Error(`Ace Data Cloud HTTP ${response.status}. Check application access and request history.`);

  let result: unknown;
  try { result = await response.json(); } catch { throw new Error('Ace Data Cloud returned invalid JSON.'); }
  if (!isObject(result) || result.success === false || result.locale !== input.locale || !isObject(result.data)) {
    throw new Error('The translation response did not match the requested locale or JSON format.');
  }
  const localized = result.data;
  const valid = Object.keys(localized).length === messages.length && messages.every(({ path, value }) => {
    const translated = localized[path];
    return Object.hasOwn(localized, path) && typeof translated === 'string' && translated.trim() && tokenSignature(translated) === tokenSignature(value);
  });
  if (!valid) throw new Error('The translation changed JSON paths or placeholders. Check the original request.');
  for (const { container, key, path } of messages) Reflect.set(container, key, localized[path]);
  return { translatedJson: JSON.stringify(source, null, 2), locale: input.locale, traceId: typeof result.trace_id === 'string' ? result.trace_id : response.headers.get('x-trace-id') ?? '' };
}
