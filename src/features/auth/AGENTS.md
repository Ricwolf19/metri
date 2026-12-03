# Sign-in and sign-up (`src/features/auth/`)

Read with the root `AGENTS.md`. The server is metrifitness.com's Better Auth (`lib/auth/server.ts`
there); these rules mirror it, so change both sides together.

- **The app checks what the server enforces, first.** Name: `display-name.ts`, a copy of
  metrifitness.com's `lib/auth/display-name.ts` (1–100 characters; no links, addresses, markup,
  invisible characters or a leading `= + - @`; the address's own local part is allowed, since an
  empty name falls back to it). Password: `PASSWORD_MIN`/`PASSWORD_MAX` in `credentials.ts`
  (8–128), metrifitness.com's `PASSWORD_LENGTH`. Each copy keeps the server's test cases.
- **Every refusal maps to a field and a translated message** (`authErrorProblem` in
  `auth-errors.ts`): the server's codes (`INVALID_NAME`, `NAME_TOO_LONG`, `PASSWORD_TOO_SHORT`,
  `PASSWORD_TOO_LONG`, `EMAIL_NOT_VERIFIED`, …), offline, and 429. Never show the server's
  message: it is English.
- **A 429 says how long to wait.** Better Auth sends the wait in seconds in `X-Retry-After`
  (`readRetryAfter` also reads `Retry-After`). The limits are per IP: 1 app sign-up an hour,
  3 verification or reset emails per hour.
- **Only 5xx and unexpected failures reach `captureError`** (`isExpectedRefusal`): a 4xx is the
  person's input, not a bug.
- **No copy says whether an account exists.** The server answers sign-up, resend and reset the
  same either way, and the screens say "if…" (`email-links.ts`).
- **Resending waits** `RESEND_COOLDOWN_S` (60 s), or the server's wait after a 429, per email kind
  (`cooldown.ts`, kept when the screen reopens).
- **Signing in to an unconfirmed account sends nothing** (the server's `sendOnSignIn` is off), so
  the sign-in screen offers a new link (`VerifyEmailNotice`).
- **A reset is finished on metrifitness.com**: the request names `/reset-password` or
  `/es/restablecer-contrasena` (`resetPasswordPath`) as its `redirectTo`. Those web paths stay or
  redirect.
- **Addresses are trimmed and lowercased** (`normalizeEmail`) everywhere one is sent.
