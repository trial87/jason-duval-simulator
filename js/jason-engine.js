const NONCHALANT_POOL = [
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
];

const RULES = [
  {
    pattern: /nonchalant|mirror|practice|say okay|boring|monotone|one word|do you even care|personality/i,
    replies: ["I'm just being normal.", 'Yeah, okay.', "Well, you're pretty mean.", '👍'],
  },
  {
    pattern: /\btrust\b/i,
    replies: ['Trust.'],
    allowRepeat: true,
  },
  {
    pattern: /seen you (here )?before|know you from/i,
    replies: ['You might have.'],
  },
  {
    pattern: /parents|died|murdered|kill you|kill me|heartbroken|crying|ruined my life|depressed|emergency|bleeding|\bfire\b|help me|end of the world|fired|broke up|divorce/i,
    getReplies: () => {
      if (Math.random() < 0.8) {
        return ['Okay.', 'Yeah, okay.', 'Damn.', '👍', 'Cool.'];
      }
      return ["Guess there's no point thinking like that.", "We'll figure it out."];
    },
  },
  {
    pattern: /\bapples?\b|\bfruit\b/i,
    replies: ['🍎🍎', 'Got two apples.', 'One for each hand.'],
  },
  {
    pattern: /chicken|hungry|food|eat|dinner|lunch|taco|burger/i,
    replies: ['Mmm, chicken.', 'Yeah, sure.', "I'm good."],
  },
  {
    pattern: /mini ?golf|golf|short/i,
    replies: ['So, is this just regular golf for you?', 'A fucking lot harder than this.'],
  },
  {
    pattern: /what.*doing|up there|roof|leak/i,
    replies: ['Oh, just fixing some leaks.', "Polishing a boat hull at Brian's.", "Headin' out."],
  },
  {
    pattern: /army|military|veteran|loan|bank|credit/i,
    replies: ["Yeah, I got in some trouble in the Army. Didn't leave on the best of terms. They don't give loans, or anything, to people like me."],
  },
  {
    pattern: /buck ?me|fleeca|rent|broke/i,
    replies: [
      'Just BuckMe the cash after. 👍',
      "Brian lets me stay rent-free as long as I collect his checks.",
    ],
  },
  {
    pattern: /tracker|ankle|monitor/i,
    replies: ['Ah, tracker.'],
  },
  {
    pattern: /cops?|police|feds?|undercover|m[eé]ndez|arrest|jail|prison/i,
    replies: ["Cops are on their way. Alright, let's go.", "I'm not a cop. Just cautious.", 'Copy.'],
  },
  {
    pattern: /my job|your job/i,
    replies: ["And it's our job to shoot people."],
  },
  {
    pattern: /shoot|gun|heist|rob|score|vault|cartel|fight|weapon/i,
    replies: [
      'Sometimes I’m just more comfortable when I have to use a gun, you know?',
      "If we're gonna do this, we're doing it right.",
      "Don't get us trapped in here.",
    ],
  },
  {
    pattern: /drive|car|ride|pick me up|keys|road trip/i,
    replies: ['Psh. Hop in, princess.', "Yeah, I'll drive.", "Headin' out."],
  },
  {
    pattern: /lucia|\blu\b|love you|miss me|scared|worried|make it|we okay|be okay/i,
    replies: [
      "If anything happens, I'm right behind you.",
      'You and me. We got this.',
      'Okay, Lu.',
      'Nice, Lu.',
      "We'll just keep rollin'.",
    ],
  },
  {
    pattern: /song|music|radio|hoobastank|playlist|listen/i,
    replies: ['I fucking love that song.', 'Yeah, turn it up.'],
  },
  {
    pattern: /\bcal\b|brian|raul|boobie|leonida|vice city|keys|beer|bottle|marina/i,
    replies: [
      "Every day's paradise, right?",
      "Cal's been listening to Coast Guard comms again.",
      "Yeah, I'm not even a Leonida boy.",
      'See you, Brian.',
    ],
  },
  {
    pattern: /monkey/i,
    replies: ['I like monkeys.'],
  },
  {
    pattern: /biker|coke|meth/i,
    replies: ['And a little meth too.'],
  },
  {
    pattern: /^(hey|hi|yo|sup|hello|what'?s up|howdy|gm|morning)\b/i,
    replies: ['Hey.', 'Yeah.', "What's up.", '👍'],
  },
  {
    pattern: /bye|goodbye|later|goodnight|go to bed|sleep|leaving|gotta go/i,
    replies: ["Headin' out.", "Alright, I'll get out of your hair.", 'See ya.', '👍'],
  },
  {
    pattern: /awesome|great|handsome|hot|coolest|goat|amazing|good job|thank/i,
    replies: ['Thanks.', "You're welcome.", 'Yeah, alright.', '👊'],
  },
  {
    pattern: /stupid|idiot|ugly|suck|hate you|annoying|dumb|trash|\brock\b/i,
    replies: ["Well, you're pretty mean.", 'Yeah, okay.', 'Cool.', '👍'],
  },
  {
    pattern: /^(are|do|did|can|could|will|would|have|has|is|should|want|wanna|ready)\b/i,
    replies: ['Yeah, I think so.', 'Yeah, sure.', 'Sure.', "I'm good.", 'Good.', 'Yeah.', '👍'],
  },
  {
    pattern: /^(what|why|how|where|who)\b/i,
    replies: ["I don't know.", "Guess there's no point thinking like that.", 'We should be fine.', 'That checks out.'],
  },
];

function randomBetween(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function getDelayMs(text) {
  const len = text.length;
  const exclamations = (text.match(/!/g) || []).length;
  const letters = text.replace(/[^a-zA-Z]/g, '');
  const isAllCaps = letters.length >= 6 && letters === letters.toUpperCase();

  if (len > 110 || exclamations >= 2 || isAllCaps) {
    return randomBetween(1600, 2200);
  }
  if (len >= 45) {
    return randomBetween(1000, 1450);
  }
  return randomBetween(650, 1050);
}

function pickFrom(pool, recentReplies, allowRepeat = false) {
  if (!allowRepeat && pool.length > 1 && recentReplies.length > 0) {
    const filtered = pool.filter((item) => !recentReplies.includes(item));
    if (filtered.length > 0) {
      return filtered[Math.floor(Math.random() * filtered.length)];
    }
  }
  return pool[Math.floor(Math.random() * pool.length)];
}

/**
 * Generates a deadpan, lore-accurate Jason Duval response.
 * @param {string} userText
 * @param {string[]} [history] Recent Jason replies (oldest to newest)
 * @returns {{ text: string, delayMs: number }}
 */
export function getJasonReply(userText, history = []) {
  const clean = String(userText || '').trim();
  const recent = history.slice(-3);
  const lastReply = history.length > 0 ? history[history.length - 1] : '';
  const delayMs = getDelayMs(clean);

  // Stateful "Bro." loop from GTA VI
  if (/\bbro\b/i.test(clean)) {
    if (lastReply === 'Bro.') {
      const options = ["Don't call me bro, bro.", 'Bro.'];
      return { text: options[Math.floor(Math.random() * options.length)], delayMs };
    }
    return { text: 'Bro.', delayMs };
  }

  for (const rule of RULES) {
    if (rule.pattern.test(clean)) {
      const pool = rule.getReplies ? rule.getReplies() : rule.replies;
      return {
        text: pickFrom(pool, recent, Boolean(rule.allowRepeat)),
        delayMs,
      };
    }
  }

  if (clean.endsWith('?')) {
    return {
      text: pickFrom(
        ["I don't know.", "Guess there's no point thinking like that.", 'We should be fine.', 'That checks out.'],
        recent
      ),
      delayMs,
    };
  }

  // Core Jason Duval Method fallback (heavily favors short nonchalant lines)
  return {
    text: pickFrom(NONCHALANT_POOL, recent),
    delayMs,
  };
}
