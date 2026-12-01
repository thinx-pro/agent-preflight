# prompt-fill

Render a version-controlled text prompt offline and compare it with a saved rendering from before migration.

![offline](https://img.shields.io/badge/runs-offline-green)

```json
{"match":false,"renderedBytes":34,"archivedBytes":32,"firstDifferenceByte":23}
```

## Why

Moving a prompt into source control creates a reproducible baseline when you keep an old rendering and its original variables together. A renamed variable, changed instruction or extra newline can affect the model input. [OpenAI prompt migration guide](https://developers.openai.com/api/docs/guides/prompting/migrate-from-prompt-object)

## Quick start

With Node 18+ in this tool directory, run the synthetic example.

```sh
node bin/prompt-fill.js examples/template.txt examples/variables.json
node bin/prompt-fill.js examples/template.txt examples/variables.json --check examples/archived.txt
node bin/prompt-fill.js examples/template.txt examples/variables.json --check examples/changed.txt
```

The first command prints the complete prompt. The second exits 0 on a byte match. The third exits 1 and reports the zero-based offset of the first different byte. Invalid or missing inputs exit 2. Use check mode to keep prompt content out of standard output.

## Format and limits

Use a UTF-8 template and a JSON object mapping unique names to strings. Write placeholders as `{{name}}` with optional spaces or tabs inside the braces. Names begin with an ASCII letter or underscore and may include digits. Each key must occur in the template. Substitution is single-pass and preserves line endings and whitespace. Double braces are reserved in template text. Replacement values are literal.

Compare one text message at a time with independently saved bytes. A match covers the rendered text only. Role order, tool definitions, multimodal inputs and model behavior require separate checks. A future multi-message format would need role-aware fixtures. Run `npm test` for regression checks.

## License

MIT
