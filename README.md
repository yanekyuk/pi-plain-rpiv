# pi-plain-rpiv

A small [Pi](https://pi.dev) extension that keeps installed `@juicesharp/rpiv-*` utility tools out of the active tool set until the model needs them.

Instead of exposing several large schemas and their prompt guidance on every turn, the extension exposes one compact `rpiv_load` tool. A single call can enable any combination of:

| Capability | Tools loaded | Use case |
| --- | --- | --- |
| `clarify` | `ask_user_question` | Material user decisions that are unsafe to guess |
| `plan` | `todo` | Several dependent steps that benefit from visible tracking |
| `web` | `web_search`, `web_fetch` | Current information and specific web pages |

Loading is additive, so Pi can use native deferred tool loading where the selected model supports it. Once loaded, a utility stays active for the rest of the session.

## Requirements

`pi-plain-rpiv` is an integration package, not an umbrella bundle. Install these Pi packages separately so Pi can load their skills and extensions as top-level resources:

```sh
pi install git:github.com/yanekyuk/pi-plain-workflow
pi install npm:@juicesharp/rpiv-ask-user-question
pi install npm:@juicesharp/rpiv-todo
pi install npm:@juicesharp/rpiv-web-tools
```

At startup the extension verifies that `using-plain-pi` and all four managed RPIV tools came from those packages. If a requirement is missing, `rpiv_load` stays disabled and Pi shows the exact install commands.

The other RPIV utilities are compatible companions but are not direct runtime dependencies:

```sh
pi install npm:@juicesharp/rpiv-advisor
pi install npm:@juicesharp/rpiv-args
pi install npm:@juicesharp/rpiv-btw
```

`rpiv-advisor` already manages its own conditional tool activation. `rpiv-args` and `rpiv-btw` do not add always-active tool schemas, so this extension leaves them alone.

## Install

Install the requirements above, then install this unpinned Git source:

```sh
pi install git:github.com/yanekyuk/pi-plain-rpiv
```

Restart Pi after installation. To pull future changes in any workspace:

```sh
pi update git:github.com/yanekyuk/pi-plain-rpiv
```

Or update every unpinned Pi package at once:

```sh
pi update --extensions
```

For local development, use `pi install /absolute/path/to/pi-plain-rpiv` instead.

## Behavior

- Only active tools with matching RPIV package provenance are deferred. A different extension that happens to register `todo` is not touched.
- Explicit tool exclusions are respected: tools that are already inactive are never offered through `rpiv_load`.
- Missing required packages disable `rpiv_load` rather than leaving a partially working integration.
- RPIV command-only extensions such as `rpiv-args` and `rpiv-btw` are unaffected.
- `rpiv-advisor` is intentionally unaffected because it already manages its own conditional activation based on reviewer configuration, executor model, and reasoning level.
- On reload or session replacement, available utilities are discovered again after every extension's `session_start` handling has settled.

## Development

```sh
npm install --ignore-scripts
npm test
npm run typecheck
```

## License

MIT
