# Saves

Everything a guest does is kept in this browser. No account is needed.

| Copy | Where | When |
|---|---|---|
| main | IndexedDB | 0.7 s after a change, and when the page closes |
| prev | IndexedDB | The one before |
| day | IndexedDB | At most a day old |
| small copy | localStorage | With every save |

- Every copy carries a checksum and a number. On start the newest undamaged one is used. A damaged one is kept aside and the player is told.
- **Rule: nothing saved is replaced by less.** Two tabs, an imported file or an account are joined: the higher number, the better lap, all looks of both. Doing it twice changes nothing.
- Old saves are brought up to date on loading; what cannot be read is left out, never guessed. A save from a newer version of the game is not touched.
- Settings and the garage from before Phase 4 stay where they were.
- Profile, Save: download the progress as a file, or load one on another device.
- Private windows and full disks are reported in the profile.

The checksum notices damage. It does not stop anybody from editing their own progress, and the game does not claim so.

Browsers may delete data of pages that were not used for a long time (Safari after about seven days without a visit). Download the file or use an account to be safe.

Code: `src/save.js`, `src/progress.js`. Tests: `test/progress.test.js`.
