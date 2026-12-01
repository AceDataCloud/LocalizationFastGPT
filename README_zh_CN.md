# Ace Data Cloud 本地化翻译 FastGPT 插件

![本地化翻译](logo.png)

在工作流中翻译短 JSON。插件发送字符串值及其路径，验证返回值后还原原对象、数组、数值、布尔值、空值和受支持的占位符。 [接口文档](https://docs.acedata.cloud/openapi/localization.json)

1. 安装插件并保存可访问 `/localization/translate` 的 [Ace Data Cloud 应用密钥](https://platform.acedata.cloud/console/applications)。
2. 加入本地化翻译节点，粘贴 JSON，选择目标语言，然后确认计费。
3. 运行节点一次，将翻译后的 JSON 传给下游。请求结果不明确时先核对原请求。

首版使用 `gpt-3.5`。JSON 最多 4096 UTF-8 字节，每条文案及其路径合计最多 1024 UTF-8 字节。支持 `{name}`、`{{name}}`、`${name}`、`%{name}`、`%s` 和 `%1$d` 等占位符。

[隐私说明](PRIVACY.md) · [Apache 2.0 许可证](LICENSE)
