# Ace Data Cloud Localization for FastGPT

![Localization](logo.png)

Translate a short JSON object in a FastGPT workflow. The plugin sends the string values to the [Localization API](https://docs.acedata.cloud/openapi/localization.json) and restores the original structure after checking the response.

## Quick start

1. Install the plugin in FastGPT. Set its secret to a key from [Ace Data Cloud Applications](https://platform.acedata.cloud/console/applications) that can call `/localization/translate`.
2. Add **Ace Data Cloud Localization** to a workflow. Paste your JSON object, choose a target locale and enable **Confirm billable translation**.
3. Run the node once and use **Translated JSON** downstream. It preserves keys, arrays, numbers, booleans, nulls and supported placeholders. Check the original request history if the result is uncertain.

The first release accepts up to 4096 UTF-8 bytes of JSON. Each string and its JSON path can use up to 1024 UTF-8 bytes. The plugin uses `gpt-3.5` and checks placeholders such as `{name}`, `{{name}}`, `${name}`, `%{name}`, `%s` and `%1$d`.

## Build and validate

Use Node.js 22+ and pnpm 10. Run `pnpm install --frozen-lockfile`, `pnpm test`, `pnpm run type-check`, `pnpm run build`, `pnpm run check`, and `pnpm run pack`. The tests use fixtures with zero paid API calls.

[Privacy](PRIVACY.md) · [Apache 2.0 license](LICENSE)
