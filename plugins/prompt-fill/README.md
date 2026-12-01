# prompt-fill

Render a saved text prompt and check it against an archived rendering. [Usage, examples and limits](skills/prompt-fill/tool/README.md)

Install the skill in Claude Code and provide a UTF-8 template, a JSON file of string variables and the original rendered text for the same inputs. The check runs locally with Node 18 or later and reports the first differing byte. All examples use synthetic text.

```
/plugin install prompt-fill --marketplace thinx-pro/agent-preflight
```
