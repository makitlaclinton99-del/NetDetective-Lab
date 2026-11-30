NetDetective Lab

Investigate. Experiment. Understand.

NetDetective Lab is an interactive computer networking learning platform designed to help students understand networking concepts through guided lessons, detective-style learning experiences and interactive educational activities.

The project aims to make networking education more engaging by combining structured learning materials, narrated lessons, practical examples and checkpoint questions.

Problem Statement

Computer networking is an important part of computing education, but understanding networking concepts can be challenging for students, particularly beginners.

Students may struggle with technical terminology, abstract concepts and traditional learning approaches that often require them to memorise information without fully understanding how it works.

There is a need for a more engaging learning experience that helps students move beyond memorisation towards actual understanding.

Our Solution

NetDetective Lab addresses this challenge through an interactive computer networking learning platform that combines structured lessons, narrated explanations, detective-style learning experiences and educational activities.

Instead of simply presenting information, the platform encourages students to investigate concepts, explore examples, test their understanding through checkpoint questions and receive additional explanations when they encounter difficulties.

By combining guided learning with AI-assisted support, NetDetective Lab aims to make computer networking more accessible, engaging and easier to understand, especially for students who are new to the subject.

Features

1. User Authentication

- User registration with name, email and password.
- Login and logout functionality.
- Show/hide password feature.
- Password reset functionality.
- Input validation and error handling.

2. Interactive Video Lessons

- Structured networking learning path.
- Animated educational lessons.
- Narrated captions.
- Pause and replay functionality.
- Grade 12-level explanations through the "I don't understand" feature.
- Additional examples to improve understanding.
- Checkpoint questions.
- Learning streaks and badges.

3. AI-Assisted Learning

- AI-powered answers to typed questions when an Anthropic API key is configured.
- Course-material-based answers when live AI functionality is unavailable.
- Additional explanations to help students understand difficult concepts.

Technologies Used

Technology| Purpose
HTML5| Application structure
CSS3| Styling and interface design
JavaScript| Frontend functionality
Node.js| Backend server
JSON| Account data storage
Anthropic API| Live AI answers (optional)
Resend API| Password-reset emails (optional)

Getting Started

Requirements

- Node.js version 18 or newer.
- A modern web browser.

There are no additional dependencies to install for the current project.

Running the Application

1. Clone the repository:
   
   git clone YOUR_REPOSITORY_URL

2. Open the project folder.

3. Start the server:
   
   node server.js

4. Open your browser and visit:
   
   http://localhost:3000

Note: Opening "index.html" directly also works in guest mode, but account functionality requires the Node.js server.

Configuration

The following environment variables are optional:

Variable| Purpose
"PORT"| Server port
"HOST"| Server host
"DATA_DIR"| Directory where account data is stored
"RESEND_API_KEY"| Enables real password-reset emails
"MAIL_FROM"| Sender email address
"ANTHROPIC_API_KEY"| Enables live AI answers
"DEV_SHOW_RESET_LINK=1"| Displays reset links for testing only

Without email configuration, password-reset links are printed in the server console.

Without an Anthropic API key, the tutor answers using the available course material.

Security Implementation

The backend includes several security measures:

- Password hashing using Node.js "scrypt".
- Passwords are never stored in plain text.
- HttpOnly session cookies.
- CSRF protection.
- Rate limiting.
- Security headers.

Current Limitations

NetDetective Lab is an educational project and has some limitations:

- User accounts are stored in a JSON file ("db.json"). This is suitable for a class project but is not designed for thousands of users.
- XP and learning progress are reported by the browser and can potentially be manipulated.
- XP and progress should not be used for official academic marks.
- HTTPS should be configured before real-world deployment.
- "BASE_URL" and "TRUST_PROXY" should be configured appropriately when deploying behind a trusted HTTPS proxy.
- The phone number in the footer should be removed before public release.

AI-Assisted Development

AI tools were used during the development of NetDetective Lab to support:

- Code development and implementation.
- Debugging and troubleshooting.
- Problem-solving.
- Understanding programming concepts.
- Exploring and improving application features.

Tools used:

- Claude
- ChatGPT

The development process involved personal learning, experimentation, implementation and AI-assisted guidance.

The developer remains responsible for understanding, testing and maintaining the application.

Project Purpose

NetDetective Lab was created from an interest in making computer networking easier and more engaging for students.

The goal is to turn networking concepts from something students simply memorise into something they can investigate, experiment with and understand.

This project is also part of my journey as a Computer Science student, where I am developing practical programming skills and learning how to turn ideas into working software.

Developer

Developed by a first-year Computer Science student.

---

NetDetective Lab — Investigate. Experiment. Understand.