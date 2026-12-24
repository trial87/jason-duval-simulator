const CONTRACTIONS = [
  [/\bdon't\b/gi, 'do not'],
  [/\bcan't\b/gi, 'cannot'],
  [/\bwon't\b/gi, 'will not'],
  [/\bdidn't\b/gi, 'did not'],
  [/\bdoesn't\b/gi, 'does not'],
  [/\bisn't\b/gi, 'is not'],
  [/\baren't\b/gi, 'are not'],
  [/\bwasn't\b/gi, 'was not'],
  [/\bweren't\b/gi, 'were not'],
  [/\bain't\b/gi, 'is not'],
  [/\bi'm\b/gi, 'i am'],
  [/\byou're\b/gi, 'you are'],
  [/\bwe're\b/gi, 'we are'],
  [/\bthey're\b/gi, 'they are'],
  [/\bthat's\b/gi, 'that is'],
  [/\bwhat's\b/gi, 'what is'],
  [/\bwho's\b/gi, 'who is'],
  [/\bit's\b/gi, 'it is'],
  [/\bi've\b/gi, 'i have'],
  [/\bi'll\b/gi, 'i will'],
  [/\byou'll\b/gi, 'you will'],
  [/\bwe'll\b/gi, 'we will'],
  [/\bshould've\b/gi, 'should have'],
  [/\bcould've\b/gi, 'could have'],
  [/\bwould've\b/gi, 'would have'],
  [/\bgonna\b/gi, 'going to'],
  [/\bwanna\b/gi, 'want to'],
  [/\bgotta\b/gi, 'got to'],
  [/\bkinda\b/gi, 'kind of'],
];

const STOPWORDS = new Set([
  'a', 'an', 'the', 'and', 'or', 'but', 'if', 'then', 'else', 'of', 'at', 'by', 'for', 'with',
  'about', 'into', 'from', 'to', 'in', 'on', 'up', 'out', 'off', 'over', 'under', 'is', 'am',
  'are', 'was', 'were', 'be', 'been', 'being', 'have', 'has', 'had', 'do', 'does', 'did',
  'will', 'would', 'shall', 'should', 'can', 'could', 'may', 'might', 'must', 'i', 'me', 'my',
  'mine', 'you', 'your', 'yours', 'he', 'him', 'his', 'she', 'her', 'hers', 'it', 'its', 'we',
  'us', 'our', 'ours', 'they', 'them', 'their', 'theirs', 'this', 'that', 'these', 'those',
  'just', 'really', 'very', 'so', 'too', 'also', 'well', 'now', 'here', 'there', 'when',
  'where', 'what', 'who', 'why', 'how', 'all', 'any', 'some', 'no', 'not', 'only', 'own',
  'same', 'than', 'more', 'most', 'much', 'many', 'like', 'get', 'got', 'going', 'go', 'want',
  'think', 'know', 'say', 'said', 'tell', 'told', 'feel', 'feeling', 'make', 'made', 'thing',
  'things', 'stuff', 'something', 'anything', 'everything', 'nothing', 'jason', 'jay',
]);

const NAME_BLOCKLIST = new Set([
  'tired', 'good', 'fine', 'okay', 'ok', 'sad', 'happy', 'mad', 'angry', 'bored', 'hungry',
  'broke', 'scared', 'worried', 'stressed', 'sorry', 'sure', 'ready', 'here', 'back', 'done',
  'going', 'trying', 'working', 'just', 'not', 'so', 'very', 'really', 'pretty', 'kinda',
  'the', 'a', 'an', 'from', 'gay', 'dead', 'bleeding', 'dying', 'leaving', 'lost', 'drunk',
  'high', 'sick', 'alone', 'single', 'taken', 'new', 'cold', 'hot', 'late', 'early', 'down',
  'up', 'out', 'in', 'off', 'confused', 'anxious', 'nervous', 'exhausted', 'frustrated',
  'upset', 'hurt', 'awake', 'asleep', 'listening', 'looking', 'waiting', 'thinking', 'feeling',
  'having', 'getting', 'doing', 'being', 'about', 'into', 'over', 'still', 'also', 'always',
  'never', 'totally', 'super', 'literally', 'actually', 'honestly', 'barely', 'mostly', 'all',
  'kind', 'sort', 'only', 'even', 'too', 'way', 'more', 'right', 'wrong', 'serious', 'kidding',
  'joking', 'cooked', 'fried', 'washed', 'weird', 'crazy', 'chill', 'calm', 'cool', 'nice',
  'mean', 'dumb', 'stupid', 'smart', 'rich', 'poor', 'old', 'young', 'tall', 'short', 'big',
  'small', 'home', 'outside', 'inside', 'there', 'curious', 'afraid', 'terrified', 'panicking',
]);

const POSITIVE_WORDS = new Set([
  'good', 'great', 'awesome', 'amazing', 'love', 'like', 'enjoy', 'happy', 'glad', 'excited',
  'cool', 'nice', 'sweet', 'sick', 'fire', 'win', 'won', 'passed', 'promoted', 'hired', 'best',
  'fun', 'funny', 'hilarious', 'laugh', 'thanks', 'thank', 'appreciate', 'proud', 'better',
  'relief', 'relieved', 'perfect', 'solid', 'clean', 'handsome', 'goat', 'legend', 'safe',
  'trust', 'beautiful', 'lit', 'goat', 'blessed', 'hyped', 'stoked', 'pumped', 'glad',
]);

const NEGATIVE_WORDS = new Set([
  'bad', 'worst', 'hate', 'terrible', 'awful', 'horrible', 'sad', 'depressed', 'lonely',
  'anxious', 'scared', 'terrified', 'afraid', 'worried', 'stressed', 'panic', 'panicking',
  'crying', 'cry', 'hurt', 'broken', 'heartbroken', 'died', 'dead', 'murdered', 'killed',
  'kill', 'lost', 'fired', 'broke', 'bankrupt', 'dumped', 'divorce', 'cheated', 'betrayed',
  'angry', 'mad', 'furious', 'pissed', 'annoyed', 'exhausted', 'tired', 'overwhelmed', 'sick',
  'ruined', 'disaster', 'fucked', 'screwed', 'trap', 'trapped', 'danger', 'bleeding', 'shot',
  'arrested', 'jail', 'prison', 'crash', 'crashed', 'sucks', 'suck', 'stupid', 'idiot', 'dumb',
  'ugly', 'trash', 'boring', 'annoying', 'awful', 'nightmare', 'hell', 'pain', 'hopeless',
  'stuck', 'failed', 'fail', 'struggling', 'miserable', 'stress', 'stressing', 'headache',
]);

const NEGATIONS = new Set(['not', 'never', 'no', 'neither', 'hardly', 'barely', 'cannot']);
const INTENSIFIERS = new Set(['really', 'very', 'so', 'super', 'extremely', 'fucking', 'totally', 'literally', 'deeply', 'actually']);

const DISTRESS_TERMS = new Set([
  'parents', 'died', 'dead', 'murdered', 'kill', 'killed', 'heartbroken', 'crying', 'ruined',
  'depressed', 'emergency', 'bleeding', 'fire', 'help', 'disaster', 'panicking', 'panic',
  'terrified', 'screaming', 'nightmare', 'hell', 'devastated', 'furious', 'betrayed', 'fired',
  'arrested', 'divorce', 'cheated', 'overwhelmed', 'dying', 'drowning', 'crashing', 'explode',
]);

export const INTENT_PROTOTYPES = {
  crisis_drama: [
    'everything is falling apart right now help me',
    'i am panicking and freaking out this is an emergency',
    'my whole life is ruined i cannot handle this',
    'we are completely screwed total disaster nightmare',
    'i am shaking crying stressed out of my mind',
    'i got fired today and my car just broke down',
    'the house is on fire someone call help',
    'everything went wrong at the exact same time',
    'i feel like losing my mind right now',
    'this is the worst day of my entire existence',
  ],
  grief_loss: [
    'this is where i watched my parents die',
    'someone i loved passed away last night',
    'i miss them so much it hurts',
    'my dog died and i cannot stop crying',
    'going to a funeral tomorrow feeling empty',
    'lost my best friend feeling heartbroken',
    'broke up with me after years together',
    'my heart is completely shattered right now',
    'grieving a loss everything feels quiet',
    'she left me alone divorced and crushed',
  ],
  romance_affection: [
    'i love you so much jason',
    'do you miss me when i am gone',
    'you mean a lot to me jay',
    'we are gonna make it together right',
    'promise you got my back always',
    'i feel safe when i am with you',
    'want to stay in tonight just us two',
    'lucia and jason ride or die forever',
    'you are the only person i trust',
    'give me a hug kiss hold me close',
    'are we going to be okay together',
    'hey babe partner lu lucia got my back',
    'we are doing this for our son tomas',
  ],
  advice_help: [
    'what should i do about this situation',
    'i need advice on how to handle this',
    'can you help me figure this out',
    'i do not know what move to make next',
    'give me your honest take on this',
    'how do i deal with a tough decision',
    'should i quit my job or stay longer',
    'what would you do in my shoes',
    'stuck between options need guidance',
    'help me decide what to say to them',
  ],
  choice_ab: [
    'should i pick pizza or tacos tonight',
    'coffee or energy drink right now',
    'go out or stay home and chill',
    'tell the truth or keep quiet about it',
    'left or right which way do we go',
    'buy it now or save the cash',
    'watch a movie or play games later',
    'do you prefer beach or city',
    'this one or that one help me choose',
  ],
  complaint_vent: [
    'i am so tired of dealing with everyone today',
    'work was brutal and my boss is annoying',
    'i hate mondays and traffic is insane',
    'people keep testing my patience all week',
    'nobody listens to me at all lately',
    'i am exhausted drained and over it',
    'rent is too high everything costs too much',
    'my roommate never cleans up the kitchen',
    'so frustrated with how slow today is going',
    'slept like garbage feeling dead tired',
  ],
  good_news: [
    'i finally got the job offer today',
    'i passed my exam and aced the test',
    'just got promoted and got a huge raise',
    'we actually pulled it off best day ever',
    'i am so hyped right now good news',
    'just won big cannot believe it happened',
    'bought my first car finally made it',
    'she said yes we are celebrating tonight',
    'everything worked out better than expected',
  ],
  threat_hostility: [
    'i am going to kick your ass',
    'you stupid idiot shut up right now',
    'i hate you so much you suck',
    'you are annoying dumb ugly trash',
    'fight me right now stop hiding',
    'watch your back you better be scared',
    'you are pathetic and completely useless',
    'talking trash disrespecting me like that',
  ],
  tease_sarcasm: [
    'wow genius great observation there',
    'sure buddy whatever helps you sleep',
    'real smooth move professor',
    'oh look at you acting tough mr mysterious',
    'you look like a golden retriever with abs',
    'nice hair did you wake up in a hurricane',
    'classic florida man behavior right there',
    'yeah right tell another joke comedian',
  ],
  callout_nonchalant: [
    'why are you so nonchalant all the time',
    'do you practice saying okay in the mirror',
    'stop giving one word replies boring robot',
    'you literally have the personality of a rock',
    'say something real do you even care',
    'why is your voice so monotone and dry',
    'all you ever say is yeah okay cool',
    'bro is allergic to having a conversation',
    'are you listening or just zoning out',
    'stop being so dry and talk to me',
  ],
  followup_elaborate: [
    'say more about that',
    'elaborate please what do you mean',
    'that is it really nothing else',
    'give me a real answer come on',
    'explain yourself why do you think that',
    'keep going finish the thought',
    'be serious and actually answer me',
    'can you expand on what you just said',
    'tell me more details about it',
  ],
  followup_disbelief: [
    'are you serious right now',
    'no way you actually mean that',
    'wait really are you for real',
    'you are kidding me right',
    'seriously come on bro',
    'fr no cap you mean it',
    'that cannot be true',
    'huh what are you talking about',
  ],
  memory_recall: [
    'what is my name',
    'what do you remember about me',
    'do you remember what i told you',
    'what do you know about me so far',
    'what did i say i like',
    'who am i to you',
    'tell me what you have learned about me',
    'do you recall my favorite things',
  ],
  teach_rule: [
    'when i say something reply with this',
    'if i say code red answer with run',
    'remember that i work nights',
    'remember my birthday is in july',
    'next time i say ping say pong',
    'learn this phrase for me',
    'keep in mind that i hate loud noises',
  ],
  personal_intro: [
    'my name is alex nice to meet you',
    'hey call me jordan from now on',
    'i am a mechanic from miami',
    'i live in florida and drive a truck',
    'i work at a diner downtown',
    'i go by sam',
    'let me introduce myself i am chris',
  ],
  personal_preference: [
    'i really love playing video games and pizza',
    'i hate waking up early in the morning',
    'my favorite movie is a classic heist film',
    'i am super into cars motorcycles and fishing',
    'i cannot stand slow drivers and traffic',
    'i enjoy late night drives and good music',
    'i dislike pineapple on pizza honestly',
  ],
  money_grind: [
    'i am so broke right now need cash',
    'bank denied my loan credit score is awful',
    'army veteran loan fleeca buck me app',
    'rent is due tomorrow and i have zero dollars',
    'how do we make fast money out here',
    'got no cash left barely paying bills',
    'looking for a side hustle paycheck to paycheck',
    'military background trouble in the army',
  ],
  heist_crime: [
    'we need to rob the vault tonight',
    'planning a big heist score with the crew',
    'bring the guns weapons and getaway bag',
    'it is my job to know everything about you',
    'cartel goons are waiting outside the warehouse',
    'let us hit the bank and split the cash',
    'shootout ambush do not get trapped inside',
    'steal the car hotwire it and dip fast',
    'someone betrayed the crew we have a problem',
  ],
  cops_paranoia: [
    'the cops are outside sirens coming close',
    'is that a tracker on my car ankle monitor',
    'police are watching us feds tapped the line',
    'are you an undercover cop working with mendez',
    'we are gonna get arrested thrown in jail prison',
    'someone snitched on us helicopter overhead',
    'coast guard comms scanning our frequency',
    'keep low watch out for state troopers',
  ],
  driving_hangout: [
    'can you drive us home pick me up',
    'toss me the car keys let us go for a ride',
    'road trip down the coast keys convertible',
    'let us go play mini golf together',
    'hop in the truck we are heading out',
    'want to hang out grab a beer on the pier',
    'cruising around vice city at sunset',
    'you ready to head back to the apartment',
  ],
  food_chill: [
    'i am starving what should we eat tonight',
    'brought two apples one for each hand',
    'want to grab chicken tacos or burgers',
    'dinner lunch breakfast craving fast food',
    'hungry after a long shift need a snack',
    'grabbing drinks beers at the beach bar',
    'cooking pasta pizza fries right now',
    'fruit apple sandwich coffee morning chill',
  ],
  music_vibe: [
    'turn up the radio blast this song',
    'what music playlist are you listening to',
    'put on hoobastank or classic rock vibes',
    'this track goes hard driving soundtrack',
    'headphones on vibing to beats late night',
    'recommend a good album or artist to play',
  ],
  gta_lore: [
    'what are you doing up there on the roof',
    'fixing some leaks polishing a boat hull',
    'brian heder marina collecting checks rent free',
    'cal hampton conspiracy theories coast guard',
    'raul bautista boobie ike drequan real dimez',
    'leonida keys vice city key lento',
    'brians marina tomas son baby',
    'leonida penitentiary prison parole getting out ankle monitor',
    'have i seen you here before',
    'trust question mark trust',
    'i like monkeys bikers meth coke',
    'do you want to play mini golf short joke',
  ],
  greeting: [
    'hey there jason',
    'hi how are you doing today',
    'yo what is up man',
    'hello good morning afternoon evening',
    'sup jay how is it going',
    'howdy long time no see',
    'hey buddy you awake',
  ],
  farewell: [
    'bye gotta go talk to you later',
    'goodnight going to sleep heading to bed',
    'see ya catch you around peace out',
    'i am leaving now take care of yourself',
    'imma head out rest up night',
    'later dude have a good one',
  ],
  gratitude_praise: [
    'thank you so much for being here',
    'thanks i really appreciate that',
    'you are awesome the best goat legend',
    'good job proud of you nice work',
    'you look handsome hot cool today',
    'respect you are amazing man',
  ],
  apology: [
    'i am really sorry about earlier',
    'my bad i messed that up completely',
    'forgive me i did not mean to snap',
    'sorry for being rude to you',
    'apologies i was way out of line',
    'i screwed up and owe you one',
  ],
  philosophical: [
    'do you ever wonder what we would be doing differently',
    'what is the meaning of life really',
    'do people ever actually change',
    'are we just stuck repeating the same mistakes',
    'feels like time is flying by too fast',
    'does any of this even matter in the end',
    'regret thinking about the past choices',
  ],
};

function stemToken(word) {
  if (word.length <= 4) return word;
  if (word.endsWith('ing') && word.length > 5) return word.slice(0, -3);
  if (word.endsWith('ies') && word.length > 4) return `${word.slice(0, -3)}y`;
  if (word.endsWith('ed') && word.length > 4) return word.slice(0, -2);
  if (word.endsWith('es') && word.length > 4 && !word.endsWith('tes')) return word.slice(0, -2);
  if (word.endsWith('ly') && word.length > 5) return word.slice(0, -2);
  if (word.endsWith('s') && !word.endsWith('ss')) return word.slice(0, -1);
  return word;
}

function expandContractions(text) {
  let out = String(text || '');
  for (const [regex, replacement] of CONTRACTIONS) {
    out = out.replace(regex, replacement);
  }
  return out;
}

/**
 * Normalizes text into unigram stems and content bigrams.
 * @param {string} text
 * @returns {{ rawWords: string[], stems: string[], contentStems: string[], bigrams: string[], features: string[] }}
 */
export function tokenize(text) {
  const expanded = expandContractions(text)
    .toLowerCase()
    .replace(/[^a-z0-9\s']/g, ' ')
    .replace(/'+/g, '');

  const rawWords = expanded.split(/\s+/).filter(Boolean);
  const stems = rawWords.map(stemToken);
  const contentStems = [];

  for (let i = 0; i < rawWords.length; i += 1) {
    if (!STOPWORDS.has(rawWords[i]) && rawWords[i].length > 1) {
      contentStems.push(stems[i]);
    }
  }

  const bigrams = [];
  for (let i = 0; i < stems.length - 1; i += 1) {
    bigrams.push(`${stems[i]}_${stems[i + 1]}`);
  }

  return {
    rawWords,
    stems,
    contentStems,
    bigrams,
    features: [...stems, ...bigrams],
  };
}

// Precompute IDF table and L2-normalized centroid vectors for TF-IDF intent classification
const INTENT_NAMES = Object.keys(INTENT_PROTOTYPES);
const DOC_FREQ = new Map();
const RAW_CENTROIDS = new Map();

for (const intent of INTENT_NAMES) {
  const counts = new Map();
  const seenInDoc = new Set();
  for (const sample of INTENT_PROTOTYPES[intent]) {
    const { rawWords, stems, bigrams } = tokenize(sample);
    for (let i = 0; i < stems.length; i += 1) {
      const term = stems[i];
      const weight = STOPWORDS.has(rawWords[i]) ? 0.35 : 1.0;
      counts.set(term, (counts.get(term) || 0) + weight);
      seenInDoc.add(term);
    }
    for (const bg of bigrams) {
      counts.set(bg, (counts.get(bg) || 0) + 1.25);
      seenInDoc.add(bg);
    }
  }
  RAW_CENTROIDS.set(intent, counts);
  for (const term of seenInDoc) {
    DOC_FREQ.set(term, (DOC_FREQ.get(term) || 0) + 1);
  }
}

const IDF = new Map();
for (const [term, df] of DOC_FREQ.entries()) {
  IDF.set(term, Math.log((INTENT_NAMES.length + 1) / (df + 1)) + 1);
}

const NORMALIZED_CENTROIDS = new Map();
for (const [intent, counts] of RAW_CENTROIDS.entries()) {
  const vec = new Map();
  let normSq = 0;
  for (const [term, tf] of counts.entries()) {
    const w = (1 + Math.log(tf)) * (IDF.get(term) || 1);
    vec.set(term, w);
    normSq += w * w;
  }
  const norm = Math.sqrt(normSq) || 1;
  for (const [term, w] of vec.entries()) {
    vec.set(term, w / norm);
  }
  NORMALIZED_CENTROIDS.set(intent, vec);
}

function classifyIntent(text, learnedTokens = {}) {
  const { rawWords, stems, bigrams } = tokenize(text);
  const queryCounts = new Map();

  for (let i = 0; i < stems.length; i += 1) {
    const term = stems[i];
    const weight = STOPWORDS.has(rawWords[i]) ? 0.35 : 1.0;
    queryCounts.set(term, (queryCounts.get(term) || 0) + weight);
  }
  for (const bg of bigrams) {
    queryCounts.set(bg, (queryCounts.get(bg) || 0) + 1.25);
  }

  const queryVec = new Map();
  let normSq = 0;
  for (const [term, tf] of queryCounts.entries()) {
    const idf = IDF.get(term) || 1.1;
    const w = (1 + Math.log(tf)) * idf;
    queryVec.set(term, w);
    normSq += w * w;
  }
  const norm = Math.sqrt(normSq) || 1;
  for (const [term, w] of queryVec.entries()) {
    queryVec.set(term, w / norm);
  }

  const scores = {};
  const ranked = [];

  for (const intent of INTENT_NAMES) {
    const centroid = NORMALIZED_CENTROIDS.get(intent);
    let dot = 0;
    for (const [term, qw] of queryVec.entries()) {
      const cw = centroid.get(term);
      if (cw) {
        dot += qw * cw;
      }
    }

    // Add bounded online reinforcement boost from tokens learned via user feedback
    let onlineBoost = 0;
    for (const term of queryCounts.keys()) {
      const entry = learnedTokens[term];
      if (entry && typeof entry[intent] === 'number') {
        onlineBoost += entry[intent];
      }
    }
    const clampedBoost = Math.max(-0.22, Math.min(0.28, onlineBoost * 0.08));
    const score = Math.max(0, dot + clampedBoost);
    scores[intent] = Number(score.toFixed(4));
    ranked.push({ intent, score });
  }

  ranked.sort((a, b) => b.score - a.score);
  const top = ranked[0] || { intent: 'general', score: 0 };
  const second = ranked[1] || { intent: 'general', score: 0 };

  if (top.score < 0.1) {
    return {
      intent: 'general',
      confidence: Number(top.score.toFixed(3)),
      runnerUp: top.intent,
      scores,
    };
  }

  return {
    intent: top.intent,
    confidence: Number(top.score.toFixed(3)),
    runnerUp: second.intent,
    scores,
  };
}

function computeSentiment(rawWords) {
  let score = 0;
  let hits = 0;

  for (let i = 0; i < rawWords.length; i += 1) {
    const word = rawWords[i];
    let val = 0;
    if (POSITIVE_WORDS.has(word)) val = 1;
    else if (NEGATIVE_WORDS.has(word)) val = -1;
    if (val === 0) continue;

    hits += 1;
    // Check 2-token negation window
    for (let back = 1; back <= 2 && i - back >= 0; back += 1) {
      if (NEGATIONS.has(rawWords[i - back])) {
        val *= -0.85;
        break;
      }
    }
    // Check immediate intensifier
    if (i > 0 && INTENSIFIERS.has(rawWords[i - 1])) {
      val *= 1.35;
    }
    score += val;
  }

  if (hits === 0) return 0;
  return Number(Math.max(-1, Math.min(1, score / Math.sqrt(hits + 1))).toFixed(3));
}

function computeDramaScore(text, rawWords) {
  const len = text.length;
  const exclamations = (text.match(/!/g) || []).length;
  const questions = (text.match(/\?/g) || []).length;
  const letters = text.replace(/[^a-zA-Z]/g, '');
  const upperCount = (letters.match(/[A-Z]/g) || []).length;
  const capsRatio = letters.length >= 6 ? upperCount / letters.length : 0;

  let distressHits = 0;
  for (const w of rawWords) {
    if (DISTRESS_TERMS.has(w)) distressHits += 1;
  }

  const lenComponent = Math.min(0.32, Math.max(0, (len - 35) / 260));
  const punctComponent = Math.min(0.28, exclamations * 0.1 + Math.max(0, questions - 1) * 0.06);
  const capsComponent = capsRatio > 0.65 ? 0.25 : capsRatio * 0.18;
  const distressComponent = Math.min(0.45, distressHits * 0.18);

  return Number(Math.min(1, lenComponent + punctComponent + capsComponent + distressComponent).toFixed(3));
}

function cleanOptionPhrase(raw) {
  return String(raw || '')
    .trim()
    .replace(/^(?:should\s+i|do\s+i|would\s+i|would\s+you\s+rather|do\s+you\s+prefer|do\s+you\s+want|pick|choose|want\s+to|want|prefer|get|go\s+with|buy|watch|eat|play|wear|order|try|text|call|date|move\s+to)\s+/i, '')
    .replace(/^(?:a|an|the|some|my|to)\s+/i, '')
    .replace(/[?.!,;:]+$/g, '')
    .replace(/\s+(?:right\s+now|tonight|today|later|instead|first|now|please|bro|jason|jay)$/i, '')
    .trim();
}

function detectQuestion(text, rawWords) {
  const trimmed = text.trim();
  const lower = trimmed.toLowerCase();
  const endsWithQ = trimmed.endsWith('?');
  const first = rawWords[0] || '';

  if (/\b(?:what is my name|whats my name|what's my name|who am i|what do you remember|do you remember|what do you know about me|what did i say i like|what do i like|what do i hate|what have you learned about me)\b/i.test(lower)) {
    return { isQuestion: true, type: 'recall', optionA: null, optionB: null };
  }

  // Choice detection ("X or Y")
  const choiceMatch = trimmed.match(/(?:should i|do i|would you rather|pick|choose|want|prefer|get|go with|buy|watch|eat|play|order|try|wear)?\s*([^?!.,;]{2,40}?)\s+or\s+([^?!.,;]{2,40})[?.!]*$/i);
  if (choiceMatch && (endsWithQ || /^(should|do|would|pick|choose|which|want|prefer|either)\b/i.test(lower))) {
    const optionA = cleanOptionPhrase(choiceMatch[1]);
    const optionB = cleanOptionPhrase(choiceMatch[2]);
    if (
      optionA.length >= 2 &&
      optionB.length >= 2 &&
      optionA.length <= 32 &&
      optionB.length <= 32 &&
      optionA.toLowerCase() !== optionB.toLowerCase() &&
      !/^(not|nah|no|something|anything|nothing)$/i.test(optionB)
    ) {
      return { isQuestion: true, type: 'choice', optionA, optionB };
    }
  }

  const auxStart = /^(are|is|am|do|does|did|can|could|will|would|have|has|should|want|wanna|ready)\b/i.test(trimmed);
  const whStart = /^(what|why|how|where|who|when|which)\b/i.test(trimmed);

  if (!endsWithQ && !auxStart && !whStart) {
    return { isQuestion: false, type: 'none', optionA: null, optionB: null };
  }

  if (/^(what do you think|your thoughts|is it worth|honest take|opinion|what would you)\b/i.test(lower)) {
    return { isQuestion: true, type: 'opinion', optionA: null, optionB: null };
  }
  if (/^(why|how)\b/i.test(lower)) {
    return { isQuestion: true, type: 'why_how', optionA: null, optionB: null };
  }
  if (auxStart) {
    return { isQuestion: true, type: 'yes_no', optionA: null, optionB: null };
  }
  return { isQuestion: true, type: 'open', optionA: null, optionB: null };
}

function cleanSubjectPhrase(phrase) {
  return String(phrase || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s'-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\b(is|was|are|were|am|to|the|a|an|my|your|our|their|that|this|really|so|very|just|today|tonight|right|now|all|been|being|going|got|get|have|has|had|in|on|at|with|for|of|and|but|or|too|much|so|literally)\b$/g, '')
    .trim();
}

function extractKeySubject(text, rawWords, contentStems) {
  // Prefer short explicit noun phrases after high-signal prepositions
  const patterns = [
    /\b(?:about|with|for|hate|love|like|miss|quit|buy|bought|lost|fighting|dealing with|tired of|stressed about|worried about|scared of|sick of)\s+(?:my|the|a|an|this|that)?\s*([a-z][a-z0-9'-]*(?:\s+[a-z0-9'-]+){0,2})/i,
    /\bmy\s+([a-z][a-z0-9'-]*(?:\s+[a-z0-9'-]+){0,1})/i,
  ];

  const badSubjects = new Set([
    'you', 'me', 'him', 'her', 'them', 'us', 'it', 'this', 'that', 'these', 'those', 'all',
    'life', 'way', 'time', 'day', 'night', 'thing', 'stuff', 'something', 'anything', 'nothing',
    'everything', 'someone', 'everyone', 'nobody', 'myself', 'yourself', 'name', 'bad', 'good',
    'mind', 'own', 'back', 'head', 'heart', 'fault', 'turn', 'shoes', 'opinion', 'take', 'help',
    'doing', 'going', 'saying', 'being', 'having', 'getting', 'thinking', 'feeling', 'trying',
    'making', 'taking', 'leaving', 'staying', 'coming', 'working', 'not', 'very', 'so', 'really',
  ]);

  for (const regex of patterns) {
    const match = text.match(regex);
    if (!match) continue;
    const candidate = cleanSubjectPhrase(match[1]);
    const words = candidate.split(' ').filter(Boolean);
    if (
      words.length >= 1 &&
      words.length <= 2 &&
      candidate.length >= 3 &&
      candidate.length <= 24 &&
      !badSubjects.has(words[0]) &&
      !STOPWORDS.has(words[0]) &&
      !NAME_BLOCKLIST.has(words[0])
    ) {
      return candidate;
    }
  }

  // Fallback to highest-IDF single content word (using original raw word when legible)
  let bestWord = null;
  let bestScore = -1;
  for (let i = 0; i < rawWords.length; i += 1) {
    const raw = rawWords[i];
    if (raw.length < 3 || STOPWORDS.has(raw) || badSubjects.has(raw) || NAME_BLOCKLIST.has(raw)) continue;
    if (POSITIVE_WORDS.has(raw) || NEGATIVE_WORDS.has(raw)) continue;
    const stem = contentStems.find((s) => s === stemToken(raw)) || stemToken(raw);
    const idf = IDF.get(stem) || 1.4;
    if (idf > bestScore) {
      bestScore = idf;
      bestWord = raw;
    }
  }
  return bestWord;
}

/**
 * Runs full client-side NLP analysis on a user message.
 * @param {string} text
 * @param {Record<string, Record<string, number>>} [learnedTokens]
 */
export function analyzeMessage(text, learnedTokens = {}) {
  const clean = String(text || '').trim();
  const tok = tokenize(clean);
  const intentResult = classifyIntent(clean, learnedTokens);
  const sentiment = computeSentiment(tok.rawWords);
  const dramaScore = computeDramaScore(clean, tok.rawWords);
  const question = detectQuestion(clean, tok.rawWords);
  const keySubject = extractKeySubject(clean, tok.rawWords, tok.contentStems);

  let intent = intentResult.intent;
  let confidence = intentResult.confidence;
  if (question.type === 'choice') {
    intent = 'choice_ab';
    confidence = Math.max(confidence, 0.9);
  } else if (question.type === 'recall') {
    intent = 'memory_recall';
    confidence = Math.max(confidence, 0.92);
  }

  return {
    clean,
    tokens: tok.contentStems,
    bigrams: tok.bigrams,
    rawWords: tok.rawWords,
    intent,
    confidence,
    runnerUp: intentResult.runnerUp,
    scores: intentResult.scores,
    sentiment,
    dramaScore,
    question,
    keySubject,
  };
}

function cleanFactValue(raw) {
  return String(raw || '')
    .trim()
    .replace(/\s+(?:and\s+i|but\s+i|because\s+|so\s+i|honestly|though|tbh|fr|lol|lmao|right\s+now|too|very\s+much).*$/i, '')
    .replace(/[?.!,;:]+$/g, '')
    .trim();
}

function titleCaseWord(word) {
  if (!word) return '';
  return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
}

/**
 * Extracts structured personal facts, preferences, and user-taught rules.
 * @param {string} text
 */
export function extractUserFacts(text) {
  const clean = String(text || '').trim();
  const result = {
    name: null,
    likes: [],
    dislikes: [],
    facts: [],
    customTrigger: null,
  };

  if (!clean) return result;

  // Custom teaching: "When I say X, say Y"
  const teachMatch = clean.match(/^(?:when i say|if i say|next time i say)\s+["']?(.{2,50}?)["']?\s*,?\s*(?:say|reply|respond|answer)(?:\s+with)?\s+["']?(.{1,140}?)["']?[.!]?$/i);
  if (teachMatch) {
    const trigger = teachMatch[1].trim().toLowerCase().replace(/[?.!,]+$/g, '');
    const reply = teachMatch[2].trim();
    if (trigger.length >= 2 && reply.length >= 1) {
      result.customTrigger = { trigger, reply };
      return result;
    }
  }

  // Direct remember command: "Remember that ..."
  const remMatch = clean.match(/^remember\s+(?:that\s+)?(.{4,90}?)[.!]?$/i);
  if (remMatch) {
    const factText = remMatch[1].trim();
    if (factText.length >= 4 && !/^(what|when|how|why)\b/i.test(factText)) {
      result.facts.push(factText);
    }
  }

  // Name extraction with strict blocklist so "I'm tired" never sets name="Tired"
  const explicitNameMatch = clean.match(/\b(?:my name is|call me|i go by)\s+([A-Za-z][A-Za-z'-]{1,19})\b/i);
  if (explicitNameMatch) {
    const candidate = explicitNameMatch[1].toLowerCase();
    if (!NAME_BLOCKLIST.has(candidate) && !STOPWORDS.has(candidate)) {
      result.name = titleCaseWord(explicitNameMatch[1]);
    }
  } else {
    const introMatch = clean.match(/^(?:[Hh]i|[Hh]ey|[Yy]o|[Hh]ello|[Ss]up)?[,\s]*[Ii](?:'m|\s+am)\s+([A-Z][a-z]{1,18})(?=\s|[.,!]|$)/);
    if (introMatch) {
      const candidate = introMatch[1].toLowerCase();
      if (!NAME_BLOCKLIST.has(candidate) && !STOPWORDS.has(candidate)) {
        result.name = titleCaseWord(introMatch[1]);
      }
    }
  }

  // Likes (supports multiple clauses like "I love pizza and I really like tacos")
  const likeRegex = /\bi\s+(?:really\s+|lowkey\s+|actually\s+)?(?:love|like|enjoy|am into|'m into|prefer)\s+([^.?!,;]{2,42}?)(?=\s+(?:and|but)\s+i\b|[.?!,;]|$)/gi;
  let likeMatch;
  while ((likeMatch = likeRegex.exec(clean)) !== null) {
    const val = cleanFactValue(likeMatch[1]);
    const lower = val.toLowerCase();
    if (
      val.length >= 2 &&
      val.length <= 32 &&
      !/^(to\s|when\s|that\s|you$|your\b|it$|this$|him$|her$|them$|myself$|being\s|getting\s|how\s|if\s|what\s|talking\s+to\s+you)/i.test(lower)
    ) {
      result.likes.push(val);
    }
  }

  // Dislikes
  const dislikeRegex = /\bi\s+(?:really\s+|literally\s+)?(?:hate|can't stand|cant stand|dislike|am sick of|'m sick of|am tired of|'m tired of)\s+([^.?!,;]{2,42}?)(?=\s+(?:and|but)\s+i\b|[.?!,;]|$)/gi;
  let dislikeMatch;
  while ((dislikeMatch = dislikeRegex.exec(clean)) !== null) {
    const val = cleanFactValue(dislikeMatch[1]);
    const lower = val.toLowerCase();
    if (
      val.length >= 2 &&
      val.length <= 32 &&
      !/^(to\s|when\s|that\s|you$|it$|this$|myself$|being\s|how\s|if\s|what\s)/i.test(lower)
    ) {
      result.dislikes.push(val);
    }
  }

  // Life facts (work, location, vehicle — supports multiple facts in one sentence)
  const factRegex = /\b(?:i\s+|and\s+)(work at|work as|live in|am from|'m from|drive a|drive an|own a|own an)\s+([^.?!,;]{2,42}?)(?=\s+and\s+(?:i\s+)?(?:work|live|am|'m|drive|own)\b|[.?!,;]|$)/gi;
  let factMatch;
  while ((factMatch = factRegex.exec(clean)) !== null) {
    const predicate = factMatch[1].replace(/^'m\b/i, 'am').toLowerCase();
    const obj = cleanFactValue(factMatch[2]);
    if (obj.length >= 2 && obj.length <= 34) {
      result.facts.push(`${predicate} ${obj}`);
    }
  }

  return result;
}

/**
 * Detects implicit positive or negative user feedback about Jason's previous reply.
 * @param {string} text
 * @returns {{ signal: number, pushLonger: boolean, reason: string } | null}
 */
export function detectImplicitFeedback(text) {
  const clean = String(text || '').trim();
  if (!clean) return null;

  if (/\b(say more|elaborate|that's it|thats it|be serious|stop saying (?:okay|ok|yeah|cool)|give me a real answer|actually answer|you didn't answer|didnt answer|makes no sense|not helpful|boring answer|try harder|are you even listening|one word)\b/i.test(clean)) {
    return { signal: -0.75, pushLonger: true, reason: 'requested_depth' };
  }

  if (clean.length <= 32 && (/\b(lol|lmao|lmfao|haha+|rofl|dead|facts|real|accurate|spot on|classic jason|love that|good one|so real|nailed it)\b/i.test(clean) || /[😂💀🤣]/.test(clean))) {
    return { signal: 0.55, pushLonger: false, reason: 'positive_reaction' };
  }

  return null;
}
