---
'@openrouter/ai-sdk-provider': patch
---

fix(gemini-3): exclude reasoning parameter for Gemini 3 models when using tools

Gemini 3 models do not support the reasoning.effort parameter when tools are enabled. The provider now automatically excludes the reasoning config for Gemini 3 models when tools are present.
