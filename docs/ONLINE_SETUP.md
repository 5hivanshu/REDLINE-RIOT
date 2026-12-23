# Optional accounts and friends

**Off by default.** Without the two settings below the game shows no sign-in and sends nothing. Guest play and rooms by code never need an account.

**Status: written, not run against a real project.** The code was tested with a pretend server; the SQL was read and checked, but no database has executed it yet.

![Friends page, filled with sample players](screens/p4-friends.jpg)

## What it adds

- Sign-in with a code by e-mail, or Google. No passwords, neither in the game nor in the database.
- The same progress on every device. The guest's progress is joined with the account, not lost.
- Friends: search, ask, accept, remove, block, who is online, invite and join, records among friends, and who may find you.
- Signing out and deleting the account.

## Setting it up

1. Make a project at supabase.com. The free plan is enough to try it. This step is yours: nothing was created for you.
2. Open the SQL editor, paste `supabase/migrations/0001_accounts.sql`, run it once.
3. Authentication, Emails: put `{{ .Token }}` into the "Magic link" and "Confirm signup" templates, so that the mail contains the code. For more than a few test mails an own mail server (SMTP) is needed.
4. Authentication, URL configuration: enter the address of the game, and http://localhost:5173 for trying it out.
5. Only for Google: Authentication, Providers, Google, with an OAuth client from the Google Cloud console.
6. Copy `.env.example` to `.env.local` and enter the project's address and its **anon** or **publishable** key. For the live game enter the same names at the hosting service.

```
VITE_SUPABASE_URL=https://yourproject.supabase.co
VITE_SUPABASE_ANON_KEY=...
VITE_SUPABASE_GOOGLE=1
```

**Never enter the service_role or secret key.** The game refuses to start accounts with one, but by then it would already be in the page.

## Who may see what

| Table | Read | Write |
|---|---|---|
| saves | only yourself | only yourself |
| profiles | by your choice everyone, friends or nobody; never blocked players | only yourself |
| friendships | the two of them | only through the functions friend_ask and friend_answer |
| presence, records | friends | only yourself |
| invites | sender and receiver | only to friends |
| blocks | only yourself | only yourself |

Visitors without an account can do nothing. Try these rules with two accounts of your own before making it public.

## Limits

- Levels and records come from each player's own game and can be faked. They are for fun among friends; there is no world ranking for that reason.
- Presence is asked for from time to time, not live.
- Before opening this to others you need a privacy notice: e-mail addresses are stored.

Code: `src/online.js`, `src/friends.js`.
