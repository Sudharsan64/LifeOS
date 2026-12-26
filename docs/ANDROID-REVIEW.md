# LifeOS Android review

The checked-in configuration runs a single local workspace. Anyone with device access can reopen the workspace unless app lock is enabled. Closing the workspace clears the active session and cancels scheduled reminders. It retains local records.

| Area | Changes | Remaining checks |
| --- | --- | --- |
| Home | Direct shortcuts, upcoming dates, motion-aware 3D crystal, weekly review | Check large text on small phones |
| Health | Numeric checks, distinct dose times, daily rollover, 90 archived days | Test Health Connect with a consenting user and verify reminders on hardware |
| Wealth | Monthly rollover, 24 archived months, search, pagination, transaction reversal | Historical snapshots capture totals at rollover. Later reversals adjust current balances |
| People | One-time and yearly events, check-in history, gallery and slideshow | Photo references may expire if the system clears cached files. Keep original photos |
| Guide | Local replies, chat clearing, private totals and daily dose counts | Replies use saved records and keyword matching |
| Profile | Encrypted records and local snapshot, restore confirmation, private mode, app lock, motion control | Verify enrolled biometric and device credentials, TalkBack flow and restore on a disposable workspace |
| Premium | Free local preview of seven-day totals and expense breakdown | No billing, purchase verification or paid entitlement |

## Before distributing

- Configure a private release signing key. The release variant no longer uses the debug key.
- Keep cloud mode disabled until separate per-account storage, backend authorization, data sync, and provider flows have been implemented and tested. The existing provider placeholders are incomplete.
- Lock requires Android device credentials on supported versions or an enrolled biometric. Enabling the lock protects the interface. The Android vault encrypts stored records separately. A local backup on the same phone cannot recover data after uninstall or device loss.
- New installations start with reminders off. Once enabled, notifications use generic text and scheduling depends on device permissions and Android background policies.
- This checkout has no iOS native project. The vault implementation is Android-specific.

## Repeatable checks

Run `npm run lint`, `npm test -- --runInBand --watchman=false` and `cd android && ./gradlew :app:assembleDebug`. Run Metro with `npm start` and launch with `npm run android`.

For a disposable test workspace, create an expense, a health entry and a repeating event. Save a backup in Profile, add a second transaction and restore. Verify that the first transaction remains, the second disappears, and the totals match after a cold restart. Enable app lock on an enrolled device, leave the app while editing, cancel authentication, then retry and confirm that the form reappears only after successful authentication.
