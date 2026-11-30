# Best-Food

A full-stack food ordering web app: browse the menu, build a cart, check out, track your order, and manage the restaurant from an admin panel.

> **Work in progress.** This is the upgrade of my first-ever project, a static HTML/CSS/JavaScript site. The final README (screenshots, live demo, deployment guide) arrives with the last phase.

## Status

| Phase | | Status |
|-------|--|--------|
| 0 | Foundation: images optimized (52 MB → 2.6 MB), seed data | Done |
| 1 | Backend API: auth, menu, orders, inquiries, admin, security, 87 tests | Done |
| 2 | Public website in React: home, menu with search, cart, about, services, contact | Next |
| 3 | Accounts and orders: login popup, checkout, My Orders | |
| 4 | Admin panel | |
| 5 | Polish and full browser test | |
| 6 | README, deployment | |

## Structure

```
best-food/
├── server/      Express + MongoDB API (see server/README.md)
├── client/      React app (arrives in Phase 2); public/images already holds the optimized photos
├── scripts/     optimize-images.py, run-server-tests.sh
└── legacy/      the original static site (move your old files here, see below)
```

## Keeping the original project

The original site is part of the story. In your existing repository:

```bash
git tag v1-static                 # marks the original version forever
mkdir legacy
git mv index.html menu.html about.html services.html contact.html login-signup.html script.js style.css images legacy/
git add . && git commit -m "Move original site to legacy/"
```

Then copy the new `server/`, `client/` and `scripts/` folders next to `legacy/`.
