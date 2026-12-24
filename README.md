# Jason Duval — GTA VI

A minimal fan site where you type any message and get a deadpan, adaptive response in the voice of **Jason Duval** from *Grand Theft Auto VI*.

**Live site:** https://trial87.github.io/jason-duval-simulator/

## What's Inside
- **Classic GTA VI palm-tree sunset UI:** Minimal full-viewport sunset backdrop with just the **JASON DUVAL** title, frosted text box, and an on-demand **AI Memory** panel.
- **Client-side NLP classifier (`js/nlp-classifier.js`):** Contraction expansion, stemming, bigrams, TF-IDF + cosine similarity across 28 conversational intents, negation-aware sentiment & drama scoring, A-or-B choice detection, episodic fact extraction, and implicit reaction detection.
- **Persistent online learning (`js/jason-memory.js`):** Stored in `localStorage` with a UCB1/softmax contextual bandit across 5 Jason styles (*Deadpan*, *Contextual*, *Dry Wit*, *Real Talk*, *GTA Lore*), online vocabulary-to-intent reinforcement, phrase reward/recency weighting, relationship trust/warmth state, and user-taught trigger rules (`"When I say X, say Y"`).
- **Adaptive response engine (`js/jason-engine.js`):** Combines episodic memory recall (`"What do you remember about me?"`), preference-aware choices, multi-turn follow-ups, canonical GTA VI lines, upvote/downvote feedback learning, and optional browser-local BYOK LLM integration (OpenAI / Gemini).
- **Zero build step / zero backend:** Pure static HTML, CSS, and ES modules JavaScript hosted on GitHub Pages.
