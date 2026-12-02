# 🔐 NetDetective Lab

**Investigate. Experiment. Understand.**

An interactive computer networking learning platform that turns memorisation into investigation. Students learn through animated lecture-style lessons, simple "Grade 12" re-explanations, checkpoint questions, and detective-style cases.

<p align="center">
  <img src="screenshots/04-dashboard.png" alt="NetDetective Lab dashboard: Stop memorizing. Start investigating." width="900">
</p>

Built by **Clinton T. Makitla**, Computer Science student at Tshwane University of Technology (TUT), to support the module *CFB115D Computing Fundamentals B*.

---

## Why this exists

Networking is hard for beginners. The terminology is dense, the concepts are abstract, and traditional teaching often asks students to memorise how things work without ever seeing it.

NetDetective Lab flips that. Students investigate a concept, see it animated, hear it narrated, get it re-explained in plain language when they're lost, and then prove they understood it with a checkpoint question.

## Features

### 🎬 AI Video Lessons
Each lesson is split into short parts and follows the same loop: a friendly hook, then a university-level lecture, then a check for understanding.

- **Animated diagrams** that highlight the concept as it's explained (for example, the seven OSI layers)
- **Narration and live captions**, with a playback speed control and a CC toggle
- **Pause, replay, skip** and per-part progress
- **"I don't understand: explain it simply"**: one tap re-explains the idea in simple Grade 12 language
- **"Give me another example"**: everyday analogies (the OSI model explained as sending a letter, for instance)
- **Ask the lecturer**: type your own question. With an Anthropic API key you get live AI answers; without one, the tutor answers from the course material
- **Checkpoint questions** with instant feedback, XP rewards, and a re-teach when you get it wrong

### 🗺️ Game-style learning path
Lessons are laid out as a path of levels with XP, streaks and progress per lesson:

- The OSI Model and Encapsulation
- IPv4 Addressing and Subnet Masks
- The Domain Name System (DNS)
- DHCP: Automatic Network Configuration
- TCP: Reliable Delivery and Attacks

### 🕵️ Investigation Center
A dashboard with XP and levels, cases solved, exam best score, badges, daily missions and a revision radar that points to weak spots. Alongside the video lessons you'll find:

| Module | What it is |
|---|---|
| **Case Files** | Detective-style networking cases to solve |
| **Network Lab** | Hands-on experimenting with network concepts |
| **Subnetting** | Subnetting practice arena |
| **Protocols** | Protocol lab covering DNS, DHCP, TCP and SMTP |
| **Exam** | Timed and untimed exam challenges |
| **Badges** | Achievements to collect as you progress |

### 🔒 Accounts that follow you
- Register with name, email and password, with a **live password-strength meter** and rule checklist
- Log in, log out, show/hide password, and **password reset**
- Confirm-password matching and clear validation errors
- Progress (XP, badges, quiz results, lesson progress) is saved to your account
- Prefer not to sign up? **Continue as guest**. Progress then stays on that device only

---

## Screenshots

<table>
  <tr>
    <td><img src="screenshots/02-login.png" alt="Login screen"><br><sub><b>Log in</b>, or continue as guest</sub></td>
    <td><img src="screenshots/03-create-account.png" alt="Create account with live password strength"><br><sub><b>Create account</b> with live password rules</sub></td>
  </tr>
  <tr>
    <td><img src="screenshots/05-learning-path.png" alt="Game-style learning path"><br><sub><b>Learning path</b> with levels, streaks and XP</sub></td>
    <td><img src="screenshots/06-lecture.png" alt="Animated OSI lecture with captions"><br><sub><b>Lecture mode</b>: animated diagram, narration, captions</sub></td>
  </tr>
  <tr>
    <td><img src="screenshots/07-simple-explanation.png" alt="Simple Grade 12 explanation"><br><sub><b>"I don't understand"</b> re-explains it simply</sub></td>
    <td><img src="screenshots/08-another-example.png" alt="Another everyday example"><br><sub><b>Another example</b> using everyday analogies</sub></td>
  </tr>
  <tr>
    <td><img src="screenshots/09-checkpoint.png" alt="Checkpoint question with feedback"><br><sub><b>Checkpoint</b>: answer, get feedback, earn XP</sub></td>
    <td><img src="screenshots/10-progress-saved.png" alt="Progress saved to account"><br><sub><b>Progress saved</b> to your account</sub></td>
  </tr>
</table>

---

## Getting started

### Requirements
- [Node.js](https://nodejs.org/) 18 or newer
- A modern web browser

There are **no dependencies to install**.

### Run it

```bash
git clone https://github.com/YOUR-USERNAME/netdetective-lab.git
cd netdetective-lab
node server.js
```

Then open **http://localhost:3000** in your browser.

> **Note:** opening `index.html` directly works in guest mode, but accounts need the Node.js server.

### Configuration (all optional)

| Variable | Purpose |
|---|---|
| `PORT` | Server port (default `3000`) |
| `HOST` | Server host |
| `DATA_DIR` | Where account data is stored |
| `ANTHROPIC_API_KEY` | Enables live AI answers in "Ask the lecturer" |
| `RESEND_API_KEY` | Enables real password-reset emails |
| `MAIL_FROM` | Sender address for reset emails |
| `DEV_SHOW_RESET_LINK=1` | Shows reset links on screen (testing only) |
| `BASE_URL`, `TRUST_PROXY` | Set these when deploying behind an HTTPS proxy |

**Without an Anthropic key**, the tutor answers from the course material. **Without email set up**, password-reset links are printed in the server console.

---

## Tech stack

| Technology | Used for |
|---|---|
| HTML5, CSS3, JavaScript | Frontend and interface |
| Node.js (no frameworks) | Backend server |
| JSON file | Account data storage |
| Anthropic API *(optional)* | Live AI answers |
| Resend API *(optional)* | Password-reset emails |

## Security

- Passwords hashed with Node.js `scrypt` and never stored in plain text
- `HttpOnly` session cookies
- CSRF protection
- Rate limiting
- Security headers

## Known limitations

This is an educational project, and I want to be upfront about where it stops:

- **Storage:** accounts live in a JSON file (`db.json`). That's fine for a class project, not for thousands of users. *Next step: move to SQLite or PostgreSQL.*
- **XP can be manipulated:** progress is reported by the browser. *Fix: validate XP and answers on the server.* For that reason, don't use XP for official marks.
- **HTTPS:** configure it before any real deployment.

## Roadmap

- [ ] Server-side validation of answers and XP
- [ ] Database instead of a JSON file
- [ ] More lessons and cases
- [ ] Hosted live demo

## How it was built

AI tools (Claude and ChatGPT) helped with implementation, debugging and explaining programming concepts. The design, the learning approach and the testing are mine, and I'm responsible for understanding and maintaining the code.

## About the developer

**Clinton T. Makitla**: Diploma in Computer Science student at Tshwane University of Technology (TUT). NetDetective Lab is my first GitHub project, and part of how I'm learning to turn ideas into working software.

---

<p align="center"><b>NetDetective Lab</b>: Investigate. Experiment. Understand.</p>
