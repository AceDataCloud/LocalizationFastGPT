import { createToolHandler, defineTool, type InputSchemaMetaType, type OutputSchemaMetaType, type SecretSchemaMetaType } from '@fastgpt-plugin/sdk-factory';
import z from 'zod';
import { locales, translate } from './src/client.ts';

const handler = createToolHandler({
  secretSchema: z.object({
    apiKey: z.string().min(1).meta({ title: 'Ace Data Cloud API key', description: 'Application key without Bearer.', isSecret: true } satisfies SecretSchemaMetaType)
  }),
  inputSchema: z.object({
    json: z.string().min(1).meta({ title: 'Localization JSON', description: 'Paste a JSON object up to 4096 UTF-8 bytes.', isToolParam: true } satisfies InputSchemaMetaType),
    locale: z.enum(locales).meta({ title: 'Target locale', description: 'Select the target language.' } satisfies InputSchemaMetaType),
    confirmed: z.boolean().default(false).meta({ title: 'Confirm billable translation', description: 'Enable after confirming the request can use credits.' } satisfies InputSchemaMetaType)
  }),
  outputSchema: z.object({
    translatedJson: z.string().meta({ title: 'Translated JSON' } satisfies OutputSchemaMetaType),
    locale: z.string().meta({ title: 'Target locale' } satisfies OutputSchemaMetaType),
    traceId: z.string().meta({ title: 'Trace ID' } satisfies OutputSchemaMetaType)
  }),
  handler: async (input, ctx) => translate(input, ctx.secrets?.apiKey ?? '')
});

export default defineTool({
  manifest: {
    pluginId: 'acedataLocalization',
    version: '0.1.1',
    name: { en: 'Ace Data Cloud Localization', 'zh-CN': 'Ace Data Cloud 本地化翻译' },
    description: { en: 'Translate a short JSON locale file while preserving its keys, types and supported placeholders.', 'zh-CN': '翻译短 JSON 本地化内容并保留键、类型和受支持的占位符。' },
    versionDescription: { en: 'Update bundled Zod to 4.6.6', 'zh-CN': '升级包内 Zod 至 4.6.6' },
    author: 'Ace Data Cloud',
    repoUrl: 'https://github.com/AceDataCloud/LocalizationFastGPT',
    tutorialUrl: 'https://github.com/AceDataCloud/LocalizationFastGPT#quick-start',
    tags: ['productivity'],
    permission: []
  },
  handler
});
