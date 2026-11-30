# NetDetective Lab (with accounts and AI video lessons)

## Run it
Requires Node.js 18 or newer. There is nothing to install.

    node server.js

Then open http://localhost:3000. Opening index.html by double-click still works, but only as a guest (no accounts).

## What was added (your original style.css and script.js are unchanged)
- auth.js / auth.css: login, registration (name, email, password, confirm), show/hide password, clear errors, logout, password reset.
- lesson-data.js / lessons.js / lessons.css: "Video Lessons" with a learning path, animated lessons, narrated captions, pause/replay, "I don't understand" (Grade 12 re-explanation), more examples, checkpoint questions, streaks and badges.
- server.js: the backend. Passwords are hashed with scrypt (never stored in plain text), sessions use HttpOnly cookies, CSRF checks, rate limits, security headers.
- index.html: only additive lines (stylesheets, scripts, one nav link, one empty section).

## Settings (environment variables, all optional)
- PORT, HOST, DATA_DIR: where it listens and where accounts are stored (db.json).
- RESEND_API_KEY and MAIL_FROM: send real password-reset emails. Without them the reset link is printed in the server console.
- ANTHROPIC_API_KEY: turns on live AI answers to typed questions. Without it the tutor answers from the course material.
- DEV_SHOW_RESET_LINK=1: testing only, shows the reset link on screen.

## Honest limits
- Accounts live in a JSON file: fine for a class project, not for thousands of users.
- XP and progress are reported by the browser, so a determined student could edit them. Do not use them for real marks.
- Put the site behind HTTPS before real use (set BASE_URL and TRUST_PROXY).
- Remove the phone number in the footer before publishing.
