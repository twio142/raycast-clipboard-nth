# Clipboard Nth

A Raycast extension with one command, **Paste Clipboard Item**: get one specific item from your clipboard history and paste it into the current application.

It takes an index *n* and a kind, "Item" (the default) or "Pinned Item", and pastes the *n*th item or the *n*th pinned item. Text, image and file items are supported.

## Where items come from

|                                                    | Item                                           | Pinned Item                                                |
| -------------------------------------------------- | ---------------------------------------------- | ---------------------------------------------------------- |
| [Tinycast](https://github.com/abue-ammar/tinycast) | Tinycast's clipboard database, no limit on *n* | Tinycast's clipboard database                              |
| Raycast                                            | `Clipboard.read({ offset })`, *n* from 1 to 6  | Not supported: Raycast's API has no access to pinned items |

Numbering follows Tinycast's history list: pinned items oldest pin first, other items newest first (re-copying an item moves it to the top; pinned items never move).

## How it works

- Tinycast is detected via `process.versions.tinycast`.
- The database (`clipboard.sqlite3`) is found two levels up from `environment.supportPath`, so no bundle id or home path is hardcoded, and is read read-only through `executeSQL` from `@raycast/utils`.

## Development

```sh
npm install
npm run build   # builds into Raycast's extensions folder
```
