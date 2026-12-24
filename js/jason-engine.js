import {
  analyzeMessage,
  extractUserFacts,
  detectImplicitFeedback,
} from './nlp-classifier.js';
import {
  STYLES,
  STYLE_LABELS,
  loadBrain,
  saveBrain,
  resetBrain as resetStoredBrain,
  selectStyle,
  updateBanditReward,
  integrateFacts,
  updateRelationship,
  getBrainSnapshot as buildBrainSnapshot,
  updateLlmConfig as saveLlmConfig,
} from './jason-memory.js';

export { STYLE_LABELS };

let brain = loadBrain();
let turnCounter = 0;
const turnRegistry = new Map();
const MAX_REGISTRY = 80;

const RESPONSE_BANK = {
  crisis_drama: {
    deadpan_minimal: ['Okay.', 'Yeah, okay.', 'Damn.', 'Cool.', '👍', 'Alright.'],
    contextual_grounded: [
      'Okay, slow down. We can deal with {subject}.',
      'Sounds rough. What happened with {subject}?',
      'Alright, {subject} can wait a second. Breathe.',
      "Yeah, {subject} ain't great. We'll handle it.",
    ],
    dry_wit: [
      'Well, that escalated fast.',
      'Not ideal. Definitely not ideal.',
      'Could be worse. Probably.',
      'Sounds like a normal Tuesday in Leonida.',
    ],
    real_talk: [
      "Look, we'll figure it out. One step at a time.",
      "Panicking doesn't fix it. Stay steady.",
      "If anything happens, I'm right behind you.",
      'Deep breath. We handle what is in front of us.',
    ],
    gta_lore: [
      "Feels like the Keys all over again. We'll survive.",
      "Worst case, we leave town and lay low.",
    ],
  },
  grief_loss: {
    deadpan_minimal: ['Okay.', 'Damn.', 'Yeah.', 'Yeah, okay.'],
    contextual_grounded: [
      "Sorry about {subject}. Really.",
      "I hear you. Don't gotta pretend {subject} doesn't hit hard.",
      "That's heavy. Take your time with it.",
    ],
    real_talk: [
      "Damn. I'm sorry. I'm right here if you need to talk.",
      "Wish I had something better to say. That sucks.",
      "Guess there's no point pretending it doesn't hurt. I got you.",
      "You don't gotta carry all that alone.",
    ],
    dry_wit: [
      'Yeah. World keeps throwing dirt.',
    ],
  },
  romance_affection: {
    deadpan_minimal: ['Yeah.', 'Okay, Lu.', 'Nice, Lu.', '👍', 'Same.'],
    contextual_grounded: [
      "Yeah, I'm not going anywhere.",
      "You know I'm right here, {name}.",
      "You're good. We're good.",
    ],
    real_talk: [
      "If anything happens, I'm right behind you.",
      'You and me. We got this.',
      "We'll just keep rollin'.",
      "Yeah, I got your back. Always.",
      "I'm glad it's you, honestly.",
    ],
    gta_lore: [
      'To new beginnings.',
      "If we're gonna do this, we're doing it right.",
      'Okay, Lu. You and me.',
    ],
  },
  advice_help: {
    deadpan_minimal: ['Yeah, probably.', 'Sure.', 'Do it.', "I don't know.", 'Up to you.'],
    contextual_grounded: [
      'Keep it simple with {subject}. Do the move that keeps you out of trouble.',
      "If {subject}'s draining you, cut it loose.",
      "Think past tonight before you jump on {subject}.",
      "Doesn't have to be fancy. Just handle {subject} and move on.",
      'Wait a beat, then decide on {subject}.',
    ],
    dry_wit: [
      "My track record isn't exactly bank-approved, but sure — keep it low profile.",
      "Could flip a coin. Usually works about as well as my plans.",
      "Just don't do anything that gets helicopters involved.",
    ],
    real_talk: [
      "You already know what you wanna do. Don't overthink it.",
      "Pick the option you won't regret in the morning.",
      'Stay calm, keep your eyes open, handle it clean.',
    ],
  },
  complaint_vent: {
    deadpan_minimal: ['Yeah.', 'Okay.', 'Damn.', 'Mhm.', 'That checks out.'],
    contextual_grounded: [
      'Yeah, {subject} sounds like a headache.',
      "I get why you're tired of {subject}.",
      "Sounds rough. Don't let {subject} eat your whole day.",
      '{subject} again? Rough.',
      "Yeah, I'd be over {subject} too.",
    ],
    dry_wit: [
      'Every day is paradise, right?',
      'Sounds thrilling. Living the dream.',
      'People really make everything harder than it needs to be.',
      'Yeah, normal life seems overrated anyway.',
    ],
    real_talk: [
      'Take a break before you snap at somebody.',
      "Can't fix everyone else. Protect your peace.",
      "Go get some air. Seriously.",
    ],
  },
  good_news: {
    deadpan_minimal: ['Cool.', 'Good.', 'Nice.', '👍', '👊'],
    contextual_grounded: [
      'Nice. Glad {subject} worked out.',
      'See? {subject} came through.',
      'Solid win on {subject}.',
    ],
    dry_wit: [
      'About time something went right.',
      'Look at you, having a normal win.',
      "Don't spend it all in one place.",
    ],
    real_talk: [
      'Hell yeah. You earned that.',
      'Good for you, {name}. Seriously.',
      'Feels good when a plan actually lands.',
    ],
  },
  threat_hostility: {
    deadpan_minimal: ['Okay.', 'Yeah, okay.', 'Cool.', 'Sure.'],
    dry_wit: [
      "Well, you're pretty mean.",
      'Easy there, tough guy.',
      "You finished? Alright.",
      'Bold move. Not a smart one.',
    ],
    real_talk: [
      "Now you got a problem.",
      "Watch it. I'm being patient here.",
      'Walk it off before this gets messy.',
    ],
    gta_lore: [
      "And it's our job to shoot people.",
      "Sometimes I'm just more comfortable when I have to use a gun, you know?",
    ],
  },
  tease_sarcasm: {
    deadpan_minimal: ['Yeah, okay.', 'Cool.', 'Sure.', '👍', 'Mhm.'],
    dry_wit: [
      "Yeah, you're hilarious.",
      'See, I knew you practiced that one.',
      'Funny. Real funny.',
      'Alright, comedian.',
      "Sure. I'll take notes.",
    ],
  },
  callout_nonchalant: {
    deadpan_minimal: ['Yeah, okay.', 'Okay.', '👍', 'Sure.'],
    dry_wit: [
      "I'm just being normal.",
      "Didn't practice it in the mirror. Much.",
      'What do you want, a whole speech?',
      "I say what needs saying. That's it.",
      "Well, you're pretty mean.",
    ],
    real_talk: [
      "Look, I'm listening. I just don't talk just to fill silence.",
      "Fair enough. I'll give you more than two words.",
      'Alright, my bad. What do you actually wanna get into?',
    ],
  },
  money_grind: {
    deadpan_minimal: ['Yeah, same.', 'Rough.', 'Copy.', 'I get it.'],
    contextual_grounded: [
      'Yeah, {subject} is tight right now.',
      "Just keep stacking. Don't take stupid shortcuts.",
    ],
    dry_wit: [
      'Bank told me the same thing. Apparently they hate fun.',
      'Just BuckMe the cash after. 👍',
      'Welcome to the club. No loans for people like us.',
    ],
    real_talk: [
      "One clean hustle at a time. We'll get straight.",
      'Stack what you can, keep your bills covered, stay out of holes.',
    ],
    gta_lore: [
      "Yeah, I got in some trouble in the Army. Didn't leave on the best of terms. They don't give loans, or anything, to people like me.",
      "Brian lets me stay rent-free as long as I collect his checks.",
      'Just BuckMe the cash after. 👍',
    ],
  },
  heist_crime: {
    deadpan_minimal: ['Copy.', 'Alright.', "Let's go.", 'Sure.'],
    real_talk: [
      "If we're gonna do this, we're doing it right.",
      "Keep your head on a swivel. Don't get sloppy.",
      "Don't get us trapped in here.",
    ],
    gta_lore: [
      "And it's our job to shoot people.",
      "Sometimes I'm just more comfortable when I have to use a gun, you know?",
      "If we're gonna do this, we're doing it right.",
      "Don't get us trapped in here.",
    ],
  },
  cops_paranoia: {
    deadpan_minimal: ['Copy.', 'Stay low.', 'Yeah.', 'Alright.'],
    real_talk: [
      'Keep calm and act normal. Panic gets you spotted.',
      'Drop the phone, switch streets, lose the heat.',
    ],
    gta_lore: [
      "Cops are on their way. Alright, let's go.",
      "I'm not a cop. Just cautious.",
      'Ah, tracker.',
      "Cal's been listening to Coast Guard comms again.",
    ],
  },
  driving_hangout: {
    deadpan_minimal: ['Sure.', "Let's go.", "Headin' out.", 'Yeah.', '👍'],
    contextual_grounded: [
      'Yeah, I can handle {subject}. Hop in.',
      'Down for {subject}. Just give me a minute.',
    ],
    dry_wit: [
      'Psh. Hop in, princess.',
      'Only if I get control of the radio.',
    ],
    gta_lore: [
      'Psh. Hop in, princess.',
      "Yeah, I'll drive.",
      "Headin' out.",
      "Every day's paradise, right?",
    ],
  },
  food_chill: {
    deadpan_minimal: ["I'm good.", 'Yeah, sure.', 'Sounds good.', '👍'],
    contextual_grounded: [
      'Yeah, {subject} works for me.',
      "Can't go wrong with {subject}.",
    ],
    gta_lore: ['Mmm, chicken.', 'Got two apples.', '🍎🍎', 'One for each hand.'],
  },
  music_vibe: {
    deadpan_minimal: ['Yeah.', 'Cool.', 'Turn it up.', '👍'],
    dry_wit: ['Long as it beats Coast Guard radio static.'],
    gta_lore: ['I fucking love that song.', 'Yeah, turn it up.'],
  },
  gta_lore: {
    deadpan_minimal: ['Yeah.', 'Cool.', 'Sure.', 'Alright.'],
    dry_wit: ["Every day's paradise, right?", 'Yeah, sure.'],
    gta_lore: [
      "Every day's paradise, right?",
      "Cal's been listening to Coast Guard comms again.",
      "Yeah, I'm not even a Leonida boy.",
      'See you, Brian.',
      'Oh, just fixing some leaks.',
      "Polishing a boat hull at Brian's.",
    ],
  },
  greeting: {
    deadpan_minimal: ['Hey.', 'Yeah.', "What's up.", '👍'],
    contextual_grounded: ['Hey, {name}.', "What's going on, {name}?", 'Hey. How you holding up?'],
    dry_wit: ["Hey. Still alive? Cool.", "Look who's back."],
  },
  farewell: {
    deadpan_minimal: ['See ya.', "Headin' out.", 'Later.', '👍'],
    gta_lore: ["Alright, I'll get out of your hair.", "Headin' out."],
    real_talk: ['Stay safe out there.', 'Catch you later, {name}.'],
  },
  gratitude_praise: {
    deadpan_minimal: ['Thanks.', "You're welcome.", '👊', '👍'],
    dry_wit: ["Yeah, alright. Don't get used to it.", 'I try.'],
    real_talk: ['Anytime, {name}.', 'Appreciate that.'],
  },
  apology: {
    deadpan_minimal: ['Yeah, okay.', "We're good.", 'All good.'],
    contextual_grounded: ["Forget about {subject}. We're fine.", 'All good. No hard feelings.'],
    real_talk: ['Hey, no sweat. Stuff happens.', "We're good. Keep moving."],
  },
  philosophical: {
    deadpan_minimal: ["I don't know.", 'Maybe.', 'Could be.'],
    dry_wit: ['Too deep for before coffee.', 'Asking the guy who fixes boat leaks? Bold.'],
    real_talk: [
      "Guess there's no point thinking like that.",
      'Past is done. All you got is what you do next.',
      "We just keep rollin' and figure it out on the way.",
      "Most folks don't change unless life forces them to.",
    ],
  },
  personal_intro: {
    deadpan_minimal: ['Cool.', 'Alright, {name}.', 'Hey, {name}.', '👍'],
    contextual_grounded: [
      'Alright, {name}. Got it.',
      'Good to know, {name}.',
      'Copy that, {name}.',
    ],
    dry_wit: ['{name}. Easy enough to remember.'],
  },
  personal_preference: {
    deadpan_minimal: ['Cool.', 'Got it.', 'Fair enough.', '👍'],
    contextual_grounded: [
      'Noted. {subject}.',
      "Yeah, I'll keep that in mind about {subject}.",
      '{subject}? Checks out.',
    ],
    dry_wit: ['Fair. Everyone has their thing.', 'Could be worse taste.'],
  },
  general: {
    deadpan_minimal: [
      'Yeah.',
      'Okay.',
      'Yeah, okay.',
      'Cool.',
      'Sure.',
      "I'm good.",
      'Uh-huh.',
      'Mhm.',
      'Copy.',
      'Alright.',
      'Good.',
      'That checks out.',
      '👍',
      '👊',
    ],
    contextual_grounded: [
      '{subject}? Alright, fair enough.',
      'Yeah, {subject} checks out.',
      'Sounds like {subject} is keeping you busy.',
      'Wait, what about {subject}?',
    ],
    dry_wit: [
      "Well, that's one way to look at it.",
      'Huh. Checks out.',
      'Sounds like a whole production.',
      'Yeah, sure. Why not.',
    ],
    real_talk: [
      'We should be fine.',
      "I hear you. What's the move?",
      "Keep it simple and we're good.",
    ],
  },
};

function randomBetween(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function getDelayMs(analysis, replyText) {
  const isMinimalReply = replyText.split(/\s+/).length <= 3;
  if (analysis.dramaScore >= 0.55 || analysis.clean.length > 110) {
    return isMinimalReply ? randomBetween(1450, 2100) : randomBetween(950, 1400);
  }
  if (analysis.clean.length >= 45) {
    return randomBetween(900, 1350);
  }
  return randomBetween(550, 920);
}

function applySlots(template, subject, name) {
  let out = template;
  if (out.includes('{subject}')) {
    if (!subject) return null;
    out = out.replace(/\{subject\}/g, subject);
    // Capitalize if at very start
    out = out.charAt(0).toUpperCase() + out.slice(1);
  }
  if (out.includes('{name}')) {
    if (!name) return null;
    out = out.replace(/\{name\}/g, name);
  }
  return out;
}

function scoreAndPick(candidates, recentReplies, intent, style) {
  const filtered = candidates.filter((c) => !recentReplies.includes(c));
  const pool = filtered.length > 0 ? filtered : candidates;

  // Weight candidates using learned phrase scores (anti-staleness + user preference)
  const scored = pool.map((text) => {
    const key = `${intent}:${style}:${text}`;
    const entry = brain.phraseScores[key];
    const learnedScore = entry ? entry.score : 0;
    const recencyPenalty =
      entry && brain.turns - (entry.lastUsedTurn || 0) < 5 ? -0.6 : 0;
    return {
      text,
      key,
      weight: Math.max(0.15, Math.exp((learnedScore + recencyPenalty) * 0.55)),
    };
  });

  const total = scored.reduce((s, item) => s + item.weight, 0);
  let r = Math.random() * total;
  for (const item of scored) {
    r -= item.weight;
    if (r <= 0) return item;
  }
  return scored[0];
}

function buildMemoryRecallReply(profile) {
  const parts = [];
  if (profile.name) {
    parts.push(`You're ${profile.name}.`);
  }
  if (profile.likes.length > 0) {
    const likesStr = profile.likes.slice(-3).join(', ');
    parts.push(`You're into ${likesStr}.`);
  }
  if (profile.dislikes.length > 0) {
    const dislikesStr = profile.dislikes.slice(-2).join(', ');
    parts.push(`Not a fan of ${dislikesStr}.`);
  }
  if (profile.facts.length > 0) {
    const factStr = profile.facts.slice(-2).join('; ');
    parts.push(`Said you ${factStr}.`);
  }
  if (parts.length === 0) {
    const topTopics = Object.entries(profile.topics || {}).sort((a, b) => b[1] - a[1]);
    if (topTopics.length > 0) {
      return `Mostly that you keep bringing up ${topTopics[0][0]}. That's about it so far.`;
    }
    return "Not much yet. You haven't told me anything.";
  }
  if (profile.customTriggers.length > 0) {
    parts.push(`Got ${profile.customTriggers.length} custom line${profile.customTriggers.length === 1 ? '' : 's'} memorized too.`);
  }
  return parts.join(' ');
}

function resolveChoice(optionA, optionB, profile) {
  const aLow = optionA.toLowerCase();
  const bLow = optionB.toLowerCase();

  const matchesItem = (opt, item) => {
    const iLow = item.toLowerCase();
    return opt.includes(iLow) || iLow.includes(opt);
  };

  const aLiked = profile.likes.some((l) => matchesItem(aLow, l));
  const bLiked = profile.likes.some((l) => matchesItem(bLow, l));
  const aDisliked = profile.dislikes.some((d) => matchesItem(aLow, d));
  const bDisliked = profile.dislikes.some((d) => matchesItem(bLow, d));

  const formatCap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

  if (aLiked && !bLiked && !aDisliked) {
    return `${formatCap(optionA)}. Easy. You already said you're into that.`;
  }
  if (bLiked && !aLiked && !bDisliked) {
    return `${formatCap(optionB)}. Easy. You already said you're into that.`;
  }
  if (aDisliked && !bDisliked) {
    return `${formatCap(optionB)}. You already told me you can't stand ${optionA}.`;
  }
  if (bDisliked && !aDisliked) {
    return `${formatCap(optionA)}. You already told me you can't stand ${optionB}.`;
  }

  const pick = Math.random() < 0.5 ? optionA : optionB;
  const templates = [
    `${formatCap(pick)}. Easy.`,
    `Go with ${pick}. Don't overthink it.`,
    `Probably ${pick}.`,
    `${formatCap(pick)}. Works for me.`,
  ];
  return templates[Math.floor(Math.random() * templates.length)];
}

function findCustomTrigger(cleanText, triggers) {
  const low = cleanText.toLowerCase().replace(/[?.!,;:]+$/g, '').trim();
  for (let i = triggers.length - 1; i >= 0; i -= 1) {
    const trig = triggers[i].trigger.toLowerCase();
    if (low === trig || low.includes(trig)) {
      return triggers[i];
    }
  }
  return null;
}

function capitalizeSentence(text) {
  const trimmed = String(text || '').trim();
  if (!trimmed) return trimmed;
  return trimmed.charAt(0).toUpperCase() + trimmed.slice(1);
}

function checkCanonicalSignature(cleanText, lastReply) {
  if (/\bbro\b/i.test(cleanText) && cleanText.split(/\s+/).length <= 5) {
    if (lastReply === 'Bro.') {
      return { text: "Don't call me bro, bro.", intent: 'gta_lore', style: 'gta_lore' };
    }
    return { text: 'Bro.', intent: 'gta_lore', style: 'gta_lore' };
  }
  if (/^\s*trust\??\s*$/i.test(cleanText)) {
    return { text: 'Trust.', intent: 'gta_lore', style: 'gta_lore' };
  }
  if (/seen you (?:here )?before|know you from/i.test(cleanText)) {
    return { text: 'You might have.', intent: 'gta_lore', style: 'gta_lore' };
  }
  if (/\b(?:two|2)\s+apples?\b/i.test(cleanText)) {
    const pool = ['🍎🍎', 'Got two apples.', 'One for each hand.'];
    return { text: pool[Math.floor(Math.random() * pool.length)], intent: 'food_chill', style: 'gta_lore' };
  }
  if (/\btracker\b|\bankle monitor\b/i.test(cleanText)) {
    return { text: 'Ah, tracker.', intent: 'cops_paranoia', style: 'gta_lore' };
  }
  if (/mini ?golf/i.test(cleanText)) {
    return { text: 'So, is this just regular golf for you?', intent: 'gta_lore', style: 'gta_lore' };
  }
  if (/what(?:'s| are) you doing up there|fixing leaks|on the roof/i.test(cleanText)) {
    return { text: 'Oh, just fixing some leaks.', intent: 'gta_lore', style: 'gta_lore' };
  }
  if (/\b(?:it's|its|that's|thats)?\s*my job\b/i.test(cleanText)) {
    return { text: "And it's our job to shoot people.", intent: 'heist_crime', style: 'gta_lore' };
  }
  if (/\bfleeca\b|veteran loan|\barmy\b.{0,20}\bloan\b/i.test(cleanText)) {
    return {
      text: "Yeah, I got in some trouble in the Army. Didn't leave on the best of terms. They don't give loans, or anything, to people like me.",
      intent: 'money_grind',
      style: 'gta_lore',
    };
  }
  if (/\bchicken\b/i.test(cleanText) && cleanText.split(/\s+/).length <= 8) {
    return { text: 'Mmm, chicken.', intent: 'food_chill', style: 'gta_lore' };
  }
  if (/\bmonkey/i.test(cleanText)) {
    return { text: 'I like monkeys.', intent: 'gta_lore', style: 'gta_lore' };
  }
  if (/\bhoobastank\b|\bthat song\b/i.test(cleanText)) {
    return { text: 'I fucking love that song.', intent: 'music_vibe', style: 'gta_lore' };
  }
  return null;
}

function registerTurn(data) {
  turnCounter += 1;
  const turnId = `t_${Date.now().toString(36)}_${turnCounter}`;
  turnRegistry.set(turnId, {
    ...data,
    lastDelta: 0,
  });
  if (turnRegistry.size > MAX_REGISTRY) {
    const oldest = turnRegistry.keys().next().value;
    turnRegistry.delete(oldest);
  }
  return turnId;
}

/**
 * Synchronous adaptive local AI engine (zero external APIs required).
 * @param {string} userText
 * @param {Array<{ role: 'user'|'jason', text: string, meta?: object }>} [sessionTurns]
 */
export function getLocalJasonReply(userText, sessionTurns = []) {
  const clean = String(userText || '').trim();
  const recentJason = sessionTurns
    .filter((t) => t.role === 'jason')
    .map((t) => t.text)
    .slice(-4);
  const lastJasonTurn = [...sessionTurns].reverse().find((t) => t.role === 'jason');
  const lastReplyText = lastJasonTurn?.text || '';

  brain.turns += 1;

  // 1. Implicit feedback pass on Jason's previous reply
  let implicitAdapted = false;
  const implicit = detectImplicitFeedback(clean);
  if (implicit && lastJasonTurn?.meta?.turnId) {
    const prev = turnRegistry.get(lastJasonTurn.meta.turnId);
    if (prev) {
      updateBanditReward(brain, prev.intent, prev.style, implicit.signal, prev.tokens, prev.phraseKey);
      if (implicit.pushLonger) {
        // Extra push away from minimal replies toward grounded/witty replies
        updateBanditReward(brain, prev.intent, 'deadpan_minimal', -0.45);
        updateBanditReward(brain, prev.intent, 'contextual_grounded', 0.45);
        updateBanditReward(brain, prev.intent, 'dry_wit', 0.25);
      }
      implicitAdapted = true;
    }
  }

  // 2. Analyze message + learn episodic user facts
  const analysis = analyzeMessage(clean, brain.learnedTokens);
  const extracted = extractUserFacts(clean);
  const learnedItems = integrateFacts(brain, extracted, analysis.keySubject);
  updateRelationship(brain, analysis);

  let text = '';
  let intent = analysis.intent;
  let style = 'deadpan_minimal';
  let phraseKey = '';

  // 3. Priority: Custom teaching rule ("When I say X, say Y" / "Remember that ...")
  if (extracted.customTrigger) {
    intent = 'teach_rule';
    style = 'contextual_grounded';
    text = `Alright. Next time you say "${extracted.customTrigger.trigger}", I got you.`;
  } else if (/^remember\s+(?:that\s+)?/i.test(clean) && extracted.facts.length > 0) {
    intent = 'teach_rule';
    style = 'contextual_grounded';
    text = brain.userProfile.name
      ? `Got it, ${brain.userProfile.name}. I'll remember that.`
      : "Alright. I'll remember that.";
  }

  // 4. Priority: User-taught custom trigger recall
  if (!text) {
    const matchedTrigger = findCustomTrigger(clean, brain.userProfile.customTriggers);
    if (matchedTrigger) {
      intent = 'teach_rule';
      style = 'contextual_grounded';
      text = capitalizeSentence(matchedTrigger.reply);
    }
  }

  // 5. Priority: Memory recall question
  if (!text && analysis.question.type === 'recall') {
    intent = 'memory_recall';
    style = 'contextual_grounded';
    text = buildMemoryRecallReply(brain.userProfile);
  }

  // 6. Priority: Choice resolution ("X or Y?")
  if (!text && analysis.question.type === 'choice' && analysis.question.optionA && analysis.question.optionB) {
    intent = 'choice_ab';
    style = 'contextual_grounded';
    text = resolveChoice(analysis.question.optionA, analysis.question.optionB, brain.userProfile);
  }

  // 7. Priority: Signature GTA VI loops & iconic triggers
  if (!text) {
    const canonical = checkCanonicalSignature(clean, lastReplyText);
    if (canonical) {
      text = canonical.text;
      intent = canonical.intent;
      style = canonical.style;
    }
  }

  // 8. Priority: Multi-turn follow-up awareness
  if (!text && (analysis.intent === 'followup_elaborate' || analysis.intent === 'followup_disbelief')) {
    const prevSubject = lastJasonTurn?.meta?.subject;
    if (analysis.intent === 'followup_elaborate') {
      style = 'real_talk';
      const opts = prevSubject
        ? [
            `I mean, with ${prevSubject}, you just gotta keep it simple and not spiral.`,
            `Look, I heard you about ${prevSubject}. Not big on long speeches.`,
            `Bottom line on ${prevSubject}? Handle what you can and let the rest go.`,
          ]
        : [
            "Look, I heard you. I just don't talk in paragraphs.",
            "Alright, fair. What part do you actually want me to get into?",
            "Not big on speeches. Say what's on your mind and I'll give it to you straight.",
          ];
      text = scoreAndPick(opts, recentJason, analysis.intent, style).text;
    } else {
      style = 'dry_wit';
      const opts = [
        'Yeah. Dead serious.',
        'I say what I mean.',
        'What, you think I was joking?',
        'Pretty sure, yeah.',
      ];
      text = scoreAndPick(opts, recentJason, analysis.intent, style).text;
    }
  }

  // 9. Bandit-selected adaptive generation across Jason's 5 response styles
  if (!text) {
    const bucket = RESPONSE_BANK[intent] || RESPONSE_BANK.general;
    const candidateStyles = Object.keys(bucket).filter((s) => STYLES.includes(s));
    // When user explicitly asked to stop giving one-word answers, steer away from deadpan_minimal this turn
    const filteredStyles =
      implicit?.pushLonger && candidateStyles.length > 1
        ? candidateStyles.filter((s) => s !== 'deadpan_minimal')
        : candidateStyles;

    style = selectStyle(brain, intent, filteredStyles);
    const rawTemplates = bucket[style] || RESPONSE_BANK.general.deadpan_minimal;

    const rendered = rawTemplates
      .map((tpl) => applySlots(tpl, analysis.keySubject, brain.userProfile.name))
      .filter(Boolean);

    // If a contextual/name template dropped out (no subject/name), gracefully fall back inside bucket
    const finalPool =
      rendered.length > 0
        ? rendered
        : (bucket.deadpan_minimal || RESPONSE_BANK.general.deadpan_minimal)
            .map((tpl) => applySlots(tpl, analysis.keySubject, brain.userProfile.name))
            .filter(Boolean);

    const chosen = scoreAndPick(finalPool, recentJason, intent, style);
    text = chosen.text;
    phraseKey = chosen.key;

    // Subtle personal touch: occasionally append learned name on short deadpan reply
    if (
      style === 'deadpan_minimal' &&
      brain.userProfile.name &&
      intent !== 'personal_intro' &&
      !text.includes(brain.userProfile.name) &&
      text.endsWith('.') &&
      Math.random() < 0.18
    ) {
      text = `${text.slice(0, -1)}, ${brain.userProfile.name}.`;
    }
  }

  // Record phrase usage turn for recency balancing
  if (phraseKey) {
    const prevPhrase = brain.phraseScores[phraseKey] || { score: 0, lastUsedTurn: brain.turns };
    prevPhrase.lastUsedTurn = brain.turns;
    brain.phraseScores[phraseKey] = prevPhrase;
  }

  saveBrain(brain);

  const turnId = registerTurn({
    intent,
    style,
    tokens: analysis.tokens,
    phraseKey,
    subject: analysis.keySubject || lastJasonTurn?.meta?.subject || null,
  });

  return {
    text,
    delayMs: getDelayMs(analysis, text),
    meta: {
      turnId,
      intent,
      style,
      confidence: analysis.confidence,
      source: 'adaptive_local',
      learnedItems,
      implicitAdapted,
    },
  };
}

function buildLlmSystemPrompt() {
  const snap = buildBrainSnapshot(brain);
  const up = snap.userProfile;
  const preferredStyle = Object.entries(snap.styleWeights)
    .sort((a, b) => b[1] - a[1])[0]?.[0] || 'deadpan_minimal';

  const facts = [];
  if (up.name) facts.push(`User's name: ${up.name}`);
  if (up.likes.length) facts.push(`User likes: ${up.likes.join(', ')}`);
  if (up.dislikes.length) facts.push(`User dislikes: ${up.dislikes.join(', ')}`);
  if (up.facts.length) facts.push(`Known facts: ${up.facts.join('; ')}`);
  if (up.customTriggers.length) {
    facts.push(
      `User-taught trigger rules: ${up.customTriggers
        .map((t) => `when user says "${t.trigger}" reply "${t.reply}"`)
        .join('; ')}`
    );
  }

  return [
    'You are Jason Duval from Grand Theft Auto VI (ex-Army veteran living in the Leonida Keys, working for Brian Heder, loyal to Lucia).',
    'Voice: calm, dry, nonchalant, soft-spoken, understated, occasionally deadpan funny. Never sound like a polite AI assistant or therapist.',
    'Keep replies very short (usually 1 to 12 words; sometimes just "Yeah, okay.", "Okay.", "Cool.", or "👍" for dramatic overkill).',
    `Current relationship trust: ${snap.trust}/100. Preferred learned tone: ${STYLE_LABELS[preferredStyle] || preferredStyle}.`,
    facts.length ? `Memory about user: ${facts.join(' | ')}` : 'Memory about user: none yet.',
    'Respond strictly as Jason in plain dialogue with no quotation marks or stage directions.',
  ].join('\n');
}

async function callOptionalLlm(userText, sessionTurns) {
  const { provider, apiKey, model } = brain.llmConfig;
  if (provider === 'none' || !apiKey) return null;

  const systemPrompt = buildLlmSystemPrompt();
  const trimmedTurns =
    sessionTurns.length > 0 &&
    sessionTurns[sessionTurns.length - 1].role === 'user' &&
    sessionTurns[sessionTurns.length - 1].text === userText
      ? sessionTurns.slice(0, -1)
      : sessionTurns;
  const historySlice = trimmedTurns.slice(-8).map((t) => ({
    role: t.role === 'jason' ? 'assistant' : 'user',
    content: t.text,
  }));

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10000);

  try {
    if (provider === 'openai') {
      const targetModel = model || 'gpt-4o-mini';
      const resp = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: targetModel,
          temperature: 0.75,
          max_tokens: 60,
          messages: [{ role: 'system', content: systemPrompt }, ...historySlice, { role: 'user', content: userText }],
        }),
        signal: controller.signal,
      });
      if (!resp.ok) return null;
      const data = await resp.json();
      const text = data?.choices?.[0]?.message?.content?.trim();
      return text || null;
    }

    if (provider === 'gemini') {
      const targetModel = model || 'gemini-2.5-flash';
      const contents = [
        ...historySlice.map((m) => ({
          role: m.role === 'assistant' ? 'model' : 'user',
          parts: [{ text: m.content }],
        })),
        { role: 'user', parts: [{ text: userText }] },
      ];
      const resp = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(targetModel)}:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: systemPrompt }] },
            contents,
            generationConfig: { temperature: 0.75, maxOutputTokens: 80 },
          }),
          signal: controller.signal,
        }
      );
      if (!resp.ok) return null;
      const data = await resp.json();
      const text = data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
      return text || null;
    }
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
  return null;
}

/**
 * Generates an adaptive Jason Duval reply. Uses optional BYOK LLM if enabled,
 * falling back seamlessly to the local adaptive NLP + bandit engine.
 */
export async function generateJasonReply(userText, sessionTurns = []) {
  const local = getLocalJasonReply(userText, sessionTurns);

  if (brain.llmConfig.provider !== 'none' && brain.llmConfig.apiKey) {
    const llmText = await callOptionalLlm(userText, sessionTurns);
    if (llmText) {
      return {
        text: llmText,
        delayMs: 250,
        meta: {
          ...local.meta,
          source: brain.llmConfig.provider,
        },
      };
    }
  }

  return local;
}

/**
 * Trains Jason's online contextual bandit & vocabulary weights from user feedback.
 * Passing delta allows clean vote switching (+1, -1, +2, -2).
 */
export function recordTurnFeedback(turnId, delta) {
  const entry = turnRegistry.get(turnId);
  if (!entry || !delta) {
    return { ok: false, snapshot: buildBrainSnapshot(brain) };
  }
  const isAdjustment = entry.lastDelta !== 0;
  updateBanditReward(
    brain,
    entry.intent,
    entry.style,
    delta,
    entry.tokens,
    entry.phraseKey,
    isAdjustment
  );
  entry.lastDelta += delta;
  if (entry.lastDelta === 0) {
    brain.feedbackCount = Math.max(0, brain.feedbackCount - 1);
    saveBrain(brain);
  }
  return {
    ok: true,
    style: entry.style,
    snapshot: buildBrainSnapshot(brain),
  };
}

export function getBrainSnapshot() {
  return buildBrainSnapshot(brain);
}

export function resetBrain() {
  brain = resetStoredBrain();
  turnRegistry.clear();
  return buildBrainSnapshot(brain);
}

export function updateLlmConfig(config) {
  return saveLlmConfig(brain, config);
}
