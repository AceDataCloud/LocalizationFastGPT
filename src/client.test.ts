import { afterEach, expect, test, vi } from 'vitest';
import { translate, type TranslationInput } from './client.js';

const source = { page: { title: 'Welcome, {{name}}. Keep %s and {id}.', enabled: true }, 'a/b~': ['Name', null, 2], empty: '' };
const input: TranslationInput = { json: JSON.stringify(source), locale: 'zh-CN', confirmed: true };
afterEach(() => vi.unstubAllGlobals());

test('translates string values and restores the original keys, arrays and non-string values', async () => {
  const mock = vi.fn().mockResolvedValue(Response.json({
    locale: 'zh-CN', data: { '/page/title': '欢迎 {{name}}。保留 {id} 和 %s。', '/a~1b~0/0': '姓名' }
  }));
  vi.stubGlobal('fetch', mock);
  const result = await translate(input, 'fixture-key');
  expect(JSON.parse(result.translatedJson)).toEqual({ ...source, page: { ...source.page, title: '欢迎 {{name}}。保留 {id} 和 %s。' }, 'a/b~': ['姓名', null, 2] });
  expect(mock).toHaveBeenCalledTimes(1);
  const [url, options] = mock.mock.calls[0]!;
  expect(url).toBe('https://api.acedata.cloud/localization/translate');
  expect(options.redirect).toBe('error');
  expect(options.headers.Authorization).toBe('Bearer fixture-key');
  expect(JSON.parse(options.body)).toEqual({
    input: { '/page/title': source.page.title, '/a~1b~0/0': 'Name' }, locale: 'zh-CN', extension: 'json', model: 'gpt-3.5'
  });
});

test('requires confirmation, valid JSON and bounded text before any request', async () => {
  const mock = vi.fn();
  vi.stubGlobal('fetch', mock);
  await expect(translate({ ...input, confirmed: false }, 'fixture-key')).rejects.toThrow('Confirm');
  await expect(translate({ ...input, json: '["text"]' }, 'fixture-key')).rejects.toThrow('JSON object');
  await expect(translate({ ...input, json: '{"count":1}' }, 'fixture-key')).rejects.toThrow('no strings');
  await expect(translate({ ...input, json: JSON.stringify({ msg: '字'.repeat(342) }) }, 'fixture-key')).rejects.toThrow('1024');
  await expect(translate({ ...input, json: '字'.repeat(1366) }, 'fixture-key')).rejects.toThrow('4096');
  expect(mock).not.toHaveBeenCalled();
});

test('rejects missing placeholders, changed paths, wrong locales and access failure', async () => {
  const accepted = { '/page/title': '欢迎 {{name}}。保留 {id} 和 %s。', '/a~1b~0/0': '姓名' };
  const mock = vi.fn().mockResolvedValueOnce(Response.json({ locale: 'zh-CN', data: { ...accepted, '/page/title': '欢迎。' } }))
    .mockResolvedValueOnce(Response.json({ locale: 'zh-CN', data: { ...accepted, '/extra': '消息' } }))
    .mockResolvedValueOnce(Response.json({ locale: 'ja', data: accepted }))
    .mockResolvedValueOnce(Response.json({ error: 'private diagnostics' }, { status: 403 }));
  vi.stubGlobal('fetch', mock);
  await expect(translate(input, 'fixture-key')).rejects.toThrow('changed JSON paths or placeholders');
  await expect(translate(input, 'fixture-key')).rejects.toThrow('changed JSON paths or placeholders');
  await expect(translate(input, 'fixture-key')).rejects.toThrow('requested locale');
  await expect(translate(input, 'fixture-key')).rejects.toThrow('HTTP 403');
  expect(mock).toHaveBeenCalledTimes(4);
});
