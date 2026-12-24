# Jason Duval — GTA VI

A minimal fan site where you type as **Lucia Caminos ("Lu")** and get deadpan, adaptive responses from **Jason Duval** — backed by client-side AI learning and defense-in-depth browser security.

**Live site:** https://trial87.github.io/jason-duval-simulator/

## What's Inside
- **Classic GTA VI palm-tree sunset UI:** Minimal viewport featuring the **JASON DUVAL** title, frosted text box (`"Text Jason as Lucia..."`), and quiet `AI Memory` / `Security` links opening a frosted 2-tab dialog.
- **Lucia ("Lu") partner POV (`js/jason-engine.js`, `js/nlp-classifier.js`):** Outgoing bubbles are labeled `LUCIA`, relationship starts at partner baseline (`55` trust), Jason naturally calls you `Lu` (or a custom alias), recalls preferences/facts, and knows GTA VI couple lore (Tomás, Leonida Penitentiary, Brian's Marina, tracker, Cal, radio, mirror banter).
- **Adaptive AI & online learning (`js/nlp-classifier.js`, `js/jason-memory.js`):** TF-IDF + cosine similarity across 28 intents, negation-aware sentiment & drama scoring, A-or-B preference-aware choice resolution, multi-turn follow-ups, custom trigger teaching (`"When I say X, say Y"`), and a UCB1/softmax contextual bandit trained via explicit thumbs feedback and implicit reaction cues.
- **Extreme client-side security (`js/security.js`, `index.html`):**
  - Strict `Content-Security-Policy` (`default-src 'none'; script-src 'self'`, zero `'unsafe-inline'`, zero `innerHTML`) and `referrer: no-referrer`.
  - **AES-256-GCM authenticated vault** (`jason_duval_brain_enc_v2`) with AAD origin binding, non-extractable device key in IndexedDB, legacy plaintext auto-migration, and tamper detection.
  - **Optional PBKDF2-SHA-256 Passphrase Lock** (`310,000` iterations, random 128-bit salt, `10m` inactivity auto-lock).
  - Unicode/BiDi/control-char sanitizer, XSS/SQLi/prototype-pollution/prompt-injection shield, prototype-safe `JSON.parse`, `12/10s` sliding-window rate limiter, HTTPS outbound endpoint allowlist, embedded-frame guard, live security audit log, and cryptographic **Panic Shred** (`Shred All Data`).
- **Zero build step / zero backend:** Pure static HTML, CSS, and ES modules hosted on GitHub Pages.
