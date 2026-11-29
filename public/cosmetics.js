// Account cosmetics, shared by the server (what may be bought and worn) and the client (how it looks).
// Unlike avatar items these belong to the account, not the avatar: a name colour, a frame round your picture,
// a title, an effect when you win, sticker packs, and (see THEMES) looks for cards, dice, golf balls and karts.
//
// Each kind has a two-letter key and a list; entry 0 is the free default. What a player has on is stored on the
// profile as cos = { nm: 3, fr: 1, ... } and bought entries as ids like 'nm:3' in owned (next to avatar items).
// Only append to these lists: saved choices are indexes.
//   p: price in coins            s: seasonal drop (see SEASONS in avatar.js)
//   earn: unlocked by playing instead of bought: { g: game id, w: wins there } or { w: wins overall } or { n: games played } or { d: days in a row solving the Mystery Pet }
//         or { lv: account level } or { any: wins in any one game }
//   pk: part of a thank-you pack (PACK in avatar.js): not for sale, handed out with the pack, e.g. 'kofi' for Ko-fi supporters
//         or { top: best place ever held in the overall ranking } or { sp: pet species in the Pet Farm album }
//         or { pv: different days the Plaza was visited } or { pf: Pet Farm goal (jn, far, lg, mus, ord), n: how many }
//   f: free for everyone, guests too (the first emotes)
import { seasonOn, SEASONS } from './avatar.js';
import { levelOf } from './ranks.js';
import { L, PL } from './i18n.js';

export const COS = {
  nm: { label: 'Name colour', items: [{ n: 'Plain' }, { n: 'Sunset', p: 120 }, { n: 'Ocean', p: 120 }, { n: 'Mint', p: 100 }, { n: 'Candy', p: 150 },
    { n: 'Gold', p: 220 }, { n: 'Fire', p: 220 }, { n: 'Rainbow', p: 300 }, { n: 'Sparkle', p: 260 }, { n: 'Frost', p: 160, s: 'winter' }, { n: 'Spooky', p: 160, s: 'halloween' }, { n: 'Latte', pk: 'kofi' },
    { n: 'Blossom', p: 160, s: 'spring' }, { n: 'Tropical', p: 160, s: 'summer' }, { n: 'Thunder', p: 180 }, { n: 'Pebble', p: 120 }, { n: 'Lantern glow', p: 160 }] },
  fr: { label: 'Profile frame', items: [{ n: 'None' }, { n: 'Cloud', p: 120 }, { n: 'Vine', p: 120 }, { n: 'Hearts', p: 140 }, { n: 'Stars', p: 180 },
    { n: 'Gold', p: 250 }, { n: 'Flame', p: 220 }, { n: 'Rainbow', p: 280 }, { n: 'Snow', p: 160, s: 'winter' }, { n: 'Coffee ring', pk: 'kofi' },
    { n: 'Blossom', p: 160, s: 'spring' }, { n: 'Seashells', p: 160, s: 'summer' }, { n: 'Pumpkins', p: 160, s: 'halloween' }, { n: 'Lightning', p: 200 }, { n: 'Pebbles', p: 140 },
    { n: 'Paper lanterns', p: 180 }, { n: 'Leaf', p: 140 }, { n: 'Ember', p: 140 }, { n: 'Tide', p: 140 }, { n: 'Champion’s laurel', earn: { tw: 3 } }] },
  // Card backgrounds: what sits behind your name wherever your card shows (waiting rooms, your profile card, the wardrobe plate, the account menu).
  // The art is CSS and SVG (style.css .pbN, public/cardbg/). t: 'p' pattern, 's' game scene, 'a' animated, 'e' earned. d: dark art, so the text on it turns light.
  pb: { label: 'Card background', items: [{ n: 'None' },
    { n: 'Paw prints', p: 80, t: 'p' }, { n: 'Checkers', p: 80, t: 'p' }, { n: 'Stars', p: 90, t: 'p' }, { n: 'Hearts', p: 90, t: 'p' }, { n: 'Confetti', p: 100, t: 'p' },
    { n: 'Hot Pot table', p: 200, t: 's' }, { n: 'Beanstalk sky', p: 200, t: 's' }, { n: 'Pet Farm meadow', p: 200, t: 's' }, { n: 'Kart island', p: 220, t: 's' }, { n: 'Card table', p: 220, t: 's' },
    { n: 'Drifting clouds', p: 350, t: 'a' }, { n: 'Falling petals', p: 350, t: 'a' }, { n: 'Twinkling night', p: 400, t: 'a', d: 1 },
    { n: 'Podium', t: 'e', earn: { top: 3 } }, { n: 'Golden champion', t: 'e', a: 1, earn: { top: 1 } }, { n: 'Egg nest', t: 'e', earn: { sp: 10 } }, { n: 'Pet parade', t: 'e', earn: { sp: 30 } }, { n: 'Café', t: 'p', pk: 'kofi' },
    { n: 'Leaf sprouts', p: 100, t: 'p' }, { n: 'Ember flames', p: 100, t: 'p' }, { n: 'Tide waves', p: 100, t: 'p' }, { n: 'Spark bolts', p: 100, t: 'p' }, { n: 'Stone pebbles', p: 100, t: 'p' }, // the Pet Farm's elements
    { n: 'Bubble lagoon', p: 200, t: 's' }, { n: 'Dartboard', p: 200, t: 's' }, { n: 'Dice table', p: 200, t: 's' }, { n: 'Mini golf green', p: 220, t: 's' },
    { n: 'Beach', p: 220, t: 's', s: 'summer' }, { n: 'Pumpkin patch', p: 220, t: 's', d: 1, s: 'halloween' }, { n: 'Snowy night', p: 350, t: 'a', d: 1, s: 'winter' }, { n: 'Thunderstorm', p: 400, t: 'a', d: 1 },
    { n: 'Chess board', p: 200, t: 's' }, { n: 'Pool table', p: 220, t: 's' }, { n: 'Domino line', p: 200, t: 's' },
    { n: 'Lantern Night', p: 350, t: 'a', d: 1 }, { n: 'Copycat barn', p: 200, t: 's' }, { n: 'Runway lights', p: 220, t: 's', d: 1 }, { n: 'Word Reef board', p: 200, t: 's' }, { n: 'Checkers board', p: 200, t: 's' },
    { n: 'Pet Museum', t: 'e', earn: { pf: 'mus', n: 3 } }, { n: 'Legend ruins', t: 'e', earn: { pf: 'far', n: 1 } },
    { n: 'Blast Bay maze', p: 200, t: 's' }, { n: 'Pet Pairs table', p: 200, t: 's' }, { n: 'Pet Herds table', p: 200, t: 's' },
    { n: 'Spyglass Isle', p: 200, t: 's' }, { n: 'Sugar Siege', p: 200, t: 's' },
    { n: 'Marble run', p: 200, t: 's' }, { n: 'Ludo board', p: 200, t: 's' }, { n: 'Snakes & ladders', p: 200, t: 's' }, { n: 'Tower Stack', p: 200, t: 's' }, { n: 'Kitchen counter', p: 200, t: 's' },
    { n: 'Treasure field', p: 200, t: 's' }, { n: 'Bingo card', p: 200, t: 's' }, { n: 'Burrow lawn', p: 200, t: 's' }, { n: 'Cove battle', p: 200, t: 's' }, { n: 'Tulip field', p: 220, t: 's', s: 'spring' }, { n: 'Friendship Trail', p: 200, t: 's' }, { n: 'Trophy hall', t: 'e', earn: { tw: 10 } }, { n: 'Beacon Bay', p: 200, t: 's' }] },
  ti: { label: 'Title', items: [{ n: 'None' },
    { n: 'Pot Wizard', earn: { g: 'hotpot', w: 5 } }, { n: 'Card Shark', earn: { g: 'poker', w: 5 } }, { n: 'Kart Menace', earn: { g: 'kart', w: 5 } },
    { n: 'Marble Whisperer', earn: { g: 'marbles', w: 5 } }, { n: 'Ladder Legend', earn: { g: 'ladders', w: 5 } }, { n: 'Ludo Lord', earn: { g: 'ludo', w: 5 } },
    { n: 'Tower Titan', earn: { g: 'stack', w: 5 } }, { n: 'Hole in One', earn: { g: 'golf', w: 5 } }, { n: 'Smooth Liar', earn: { g: 'dice', w: 5 } },
    { n: 'Top Dog', earn: { g: 'paw', w: 5 } }, { n: 'Head Chef', earn: { g: 'kitchen', w: 5 } }, { n: 'Treasure Hunter', earn: { g: 'dig', w: 5 } },
    { n: 'Regular', earn: { n: 25 } }, { n: 'Champion', earn: { w: 50 } },
    { n: 'Snack Lord', p: 100 }, { n: 'Lucky Duck', p: 100 }, { n: 'Just Vibing', p: 80 }, { n: 'Sore Loser', p: 80 }, { n: 'Bot Bully', p: 120 },
    { n: 'Certified Goblin', p: 150 }, { n: 'Big Spender', p: 400 },
    { n: 'Trick Taker', earn: { g: 'tys', w: 5 } }, { n: 'Brick Boss', earn: { g: 'bricks', w: 5 } }, { n: 'Bean Bouncer', earn: { g: 'bean', w: 5 } }, { n: 'Pet Detective', earn: { d: 7 } }, { n: 'Party Roller', earn: { g: 'pips', w: 5 } }, { n: 'Bullseye', earn: { g: 'darts', w: 5 } }, { n: 'Coffee’s on me', pk: 'kofi' }, { n: 'Three in a Row', earn: { g: 'ttt', w: 5 } }, { n: 'Double Six', earn: { g: 'domino', w: 5 } }, { n: 'Parade Leader', earn: { g: 'parade', w: 5 } }, { n: 'Coconut Captain', earn: { g: 'cove', w: 5 } }, { n: 'Eagle Eye', earn: { g: 'bingo', w: 5 } },
    { n: 'Bubble Buster', earn: { g: 'lagoon', w: 5 } }, { n: 'Nine of Hearts', earn: { g: 'pan', w: 5 } }, { n: 'Pair Master', earn: { g: 'piotr', w: 5 } }, { n: 'Pet Collector', earn: { sp: 20 } }, { n: 'Makao Master', earn: { g: 'makao', w: 5 } }, { n: 'Walking Atlas', earn: { g: 'pm', w: 5 } }, { n: 'Card General', earn: { g: 'wojna', w: 5 } }, { n: 'Checkmate', earn: { g: 'chess', w: 5 } }, { n: 'Quick Sketch', earn: { g: 'kal', w: 5 } },
    { n: 'Pool Shark', earn: { g: 'pool', w: 5 } }, { n: 'Twenty-One', earn: { g: 'bj', w: 5 } }, { n: 'Bop Champ', earn: { g: 'bop', w: 5 } }, { n: 'Spyglass Ace', earn: { g: 'spy', w: 5 } }, { n: 'Tile Racer', earn: { g: 'mahj', w: 5 } }, { n: 'Steady Hand', earn: { g: 'bierki', w: 5 } }, { n: 'King Me', earn: { g: 'warcaby', w: 5 } }, { n: 'Wordsmith', earn: { g: 'reef', w: 5 } },
    { n: 'Lamplighter', earn: { g: 'lantern', w: 5 } }, { n: 'Master of Disguise', earn: { g: 'copy', w: 5 } }, { n: 'Blast Master', earn: { g: 'blast', w: 5 } }, { n: 'Runway Star', earn: { g: 'runway', w: 5 } },
    { n: 'Journal Keeper', earn: { pf: 'jn', n: 8 } }, { n: 'Legend Seeker', earn: { pf: 'lg', n: 1 } }, { n: 'Museum Curator', earn: { pf: 'mus', n: 5 } }, { n: 'Order Runner', earn: { pf: 'ord', n: 25 } },
    { n: 'Memory Ace', earn: { g: 'pairs', w: 5 } }, { n: 'Sugar Sieger', earn: { g: 'siege', w: 5 } }, { n: 'Herd Leader', earn: { g: 'herd', w: 5 } }, { n: 'Trail Friend', earn: { g: 'trail', w: 5 } },
    { n: 'Pop Star', earn: { g: 'pop', w: 30 } }, { n: 'Hay Whisperer', earn: { g: 'hay', w: 20 } }, { n: 'Tile Sage', earn: { g: 'mj', w: 20 } },
    { n: 'Cup Winner', earn: { tw: 1 } }, { n: 'Tournament Legend', earn: { tw: 5 } }, { n: 'Finalist', earn: { tf: 1 } }, { n: 'Beacon Keeper', earn: { g: 'beacon', w: 5 } }] }, // the solo games: wins there are levels cleared
  wn: { label: 'Win effect', items: [{ n: 'None' }, { n: 'Confetti', p: 150 }, { n: 'Hearts', p: 150 }, { n: 'Fish rain', p: 200 }, { n: 'Fireworks', p: 250 },
    { n: 'Coin shower', p: 300 }, { n: 'Snowfall', p: 180, s: 'winter' }, { n: 'Coffee break', pk: 'kofi' },
    { n: 'Blossoms', p: 180, s: 'spring' }, { n: 'Bubbles', p: 180, s: 'summer' }, { n: 'Bats', p: 180, s: 'halloween' }, { n: 'Paw prints', p: 160 },
    { n: 'Sky lanterns', p: 200 }, { n: 'Camera flashes', p: 220 }, { n: 'Letter rain', p: 180 }, { n: 'Petal pop', p: 200 }] },
  sp: { label: 'Sticker packs', multi: true, items: [{ n: 'Basics', e: [] }, { n: 'Party', p: 100, e: ['🎉', '🥳', '💃', '🪩', '🍾', '👑'] },
    { n: 'Critters', p: 100, e: ['🐸', '🦆', '🐱', '🐶', '🦖', '🐢'] }, { n: 'Chaos', p: 120, e: ['💀', '🤡', '👀', '🫠', '🙈', '🧠'] }, { n: 'Café', pk: 'kofi', e: ['☕', '🥐', '🍩', '🧋', '🍪', '🫶'] },
    { n: 'Grumpy', p: 120, e: ['😤', '😠', '😡', '💢', '😾', '🙄'] }, { n: 'Drama', earn: { n: 50 }, e: ['🥺', '😩', '😱', '🤯', '💔', '🧂'] },
    { n: 'Love', p: 100, e: ['🥰', '😍', '🤗', '😘', '💖', '🌸'] }, { n: 'Hype', p: 120, e: ['😎', '✨', '💪', '🏆', '⚡', '🚀'] },
    { n: 'Sleepy', p: 100, e: ['😴', '🥱', '💤', '🌙', '🛌', '🧸'] }, { n: 'Hmm', p: 100, e: ['🤔', '🧐', '🤨', '😏', '🤫', '🫣'] },
    { n: 'Winter', p: 100, s: 'winter', e: ['⛄', '🎄', '🎁', '🧣', '🦌', '🔔'] },
    { n: 'Sus', p: 100, e: ['🕵️', '🔦', '🏮', '🫵', '🤥', '🚨'] }, { n: 'Fashion', p: 100, e: ['💅', '👗', '👠', '📸', '💄', '🎀'] }] },
  // Emotes for the Plaza (games/plaza/layout.js EMOTES, same order). Every emote you have is yours to use; cos.eb lists the
  // ones on your emote bar (EMOTE_SLOTS of them, see emotesOf). Entry 0 is a placeholder so the numbers match EMOTES.
  em: { label: 'Emotes', multi: true, where: 'What your avatar can do in the Plaza. Tap the ones you own to put up to six on your emote bar.', items: [{ n: 'None' },
    { n: 'Wave', f: 1 }, { n: 'Dance', f: 1 }, { n: 'Sit', f: 1 }, { n: 'Jump', f: 1 }, { n: 'Cheer', f: 1 }, { n: 'Pet trick', f: 1 },
    { n: 'Clap', p: 80 }, { n: 'Bow', p: 80 }, { n: 'Twirl', p: 120 }, { n: 'Laugh', p: 100 }, { n: 'Nap', p: 150 }, { n: 'Blow a kiss', p: 150 },
    { n: 'Snow angel', p: 150, s: 'winter' }, { n: 'Shiver', p: 100, s: 'winter' },
    { n: 'Backflip', earn: { pv: 3 } }, { n: 'Robot', earn: { pv: 7 } }, { n: 'Star shower', earn: { pv: 14 } },
    { n: 'Strike a pose', p: 120 }, { n: 'Catwalk strut', p: 150 }] },
  // Table themes: how your own things look in the games (public/skins.js paints them). Everyone at the table sees them.
  cb: { label: 'Card back', where: 'Your cards in Texas Hold’em, Tysiąc, Pan, Piotruś, Blackjack, Makao, Wojna and Pet Parade, the deck you see in Hot Pot, and the face-down cards on your screen in Pet Pairs.', items: [{ n: 'Classic' }, { n: 'Sky', p: 100 }, { n: 'Midnight', p: 120 }, { n: 'Candy', p: 120 }, { n: 'Koi', p: 180 }, { n: 'Gold leaf', p: 250 }, { n: 'Coffee beans', pk: 'kofi' },
    { n: 'Leaf', p: 150 }, { n: 'Ember', p: 150 }, { n: 'Tide', p: 150 }, { n: 'Spark', p: 150 }, { n: 'Stone', p: 150 },
    { n: 'Paw prints', p: 120 }, { n: 'Blossom', p: 140, s: 'spring' }, { n: 'Snowflakes', p: 140, s: 'winter' }, { n: 'Rainbow', p: 180 }] }, // the Pet Farm's five elements
  // Dice skins: shape, face art and pips for each are in public/dice3d.js (SKINS, same order).
  dc: { label: 'Dice', where: 'Your dice in Liar’s Dice, Pip Party, Ludo, Snakes & Ladders and Pawperty.', items: [{ n: 'Classic' }, { n: 'Ruby gem', p: 100 }, { n: 'Carved jade', p: 100 }, { n: 'Bubblegum', p: 100 }, { n: 'Starry midnight', p: 120 }, { n: 'Solid gold', p: 250 },
    { n: 'Oak wood', p: 120 }, { n: 'Ice crystal', p: 220 }, { n: 'Paw prints', p: 150 }, { n: 'Lava rock', p: 200 }, { n: 'Snowball', p: 160, s: 'winter' }, { n: 'Choc-chip cookie', p: 140 }, { n: 'Mossy stone', p: 150 }, { n: 'Pixel', p: 120 }, { n: 'Sugar cube', pk: 'kofi' }] },
  gb: { label: 'Golf ball', where: 'Your ball in Mini Golf Party.', items: [{ n: 'Classic' }, { n: '8-ball', p: 100 }, { n: 'Watermelon', p: 120 }, { n: 'Planet', p: 150 }, { n: 'Eyeball', p: 150 }, { n: 'Gold', p: 250 }, { n: 'Latte art', pk: 'kofi' }, { n: 'Bubble', p: 150 }, { n: 'Fireball', p: 150 }, { n: 'Beach ball', p: 120, s: 'summer' },
    { n: 'Tennis ball', p: 100 }, { n: 'Football', p: 120 }, { n: 'Moon', p: 150 }, { n: 'Disco ball', p: 200 }, { n: 'Pumpkin', p: 140, s: 'halloween' }, { n: 'Paw print', p: 150 }] },
  kp: { label: 'Kart paint', where: 'Your kart in Kart Island Race.', items: [{ n: 'Classic' }, { n: 'Racing stripes', p: 120 }, { n: 'Checkers', p: 120 }, { n: 'Flames', p: 150 }, { n: 'Galaxy', p: 200 }, { n: 'Gold', p: 300 }, { n: 'Mocha', pk: 'kofi' }, { n: 'Lightning', p: 180 }, { n: 'Ocean waves', p: 150 }, { n: 'Candy stripes', p: 150 },
    { n: 'Taxi', p: 150 }, { n: 'Ladybird', p: 150 }, { n: 'Tiger', p: 180 }, { n: 'Rainbow', p: 220 }, { n: 'Watermelon', p: 150 }, { n: 'Ice', p: 160, s: 'winter' }] },
  // Looks for the pieces of Sky Pool, Chess, Dominoes and Checkers (public/pieceskins.js, same order).
  cu: { label: 'Pool cue', where: 'Your cue in Sky Pool.', items: [{ n: 'Classic' }, { n: 'Ebony', p: 120 }, { n: 'Bamboo', p: 120 }, { n: 'Candy cane', p: 140, s: 'winter' }, { n: 'Pencil', p: 150 }, { n: 'Rainbow', p: 180 }, { n: 'Gold', p: 250 },
    { n: 'Magic wand', p: 200 }, { n: 'Carrot', p: 150 }, { n: 'Icicle', p: 160 }, { n: 'Lightning', p: 180 }] },
  cs: { label: 'Chess set', where: 'Your pieces in Chess. Your side stays light or dark, so the two armies never look alike.', items: [{ n: 'Classic' }, { n: 'Marble', p: 150 }, { n: 'Candy', p: 150 }, { n: 'Ocean', p: 150 }, { n: 'Forest', p: 150 }, { n: 'Royal', p: 250 },
    { n: 'Lava', p: 180 }, { n: 'Spooky', p: 160, s: 'halloween' }, { n: 'Frost', p: 160, s: 'winter' }, { n: 'Neon', p: 200 }] },
  dm: { label: 'Domino tiles', where: 'Your tiles in Dominoes: the ones in your hand and every tile you lay on the table.', items: [{ n: 'Classic' }, { n: 'Ebony', p: 120 }, { n: 'Wood', p: 120 }, { n: 'Jade', p: 150 }, { n: 'Bubblegum', p: 120 }, { n: 'Midnight', p: 150 }, { n: 'Gold', p: 250 },
    { n: 'Ice', p: 140, s: 'winter' }, { n: 'Pumpkin', p: 140, s: 'halloween' }, { n: 'Neon', p: 180 }] },
  ck: { label: 'Checkers set', where: 'Your pieces in Checkers. Your side stays light or dark, so the two armies never look alike.', items: [{ n: 'Classic' }, { n: 'Wood', p: 120 }, { n: 'Cookies', p: 150 }, { n: 'Buttons', p: 120 },
    { n: 'Coins', p: 200 }, { n: 'Paws', p: 150 }, { n: 'Flowers', p: 150 }, { n: 'Stars', p: 180 }, { n: 'Frost', p: 160, s: 'winter' }, { n: 'Pumpkins', p: 160, s: 'halloween' }, { n: 'Gems', p: 220 }] },
  // Looks for Word Reef tiles and the Lantern Night lantern (public/pieceskins.js REEF_TILES and LANTERNS, same order).
  rt: { label: 'Word Reef tiles', where: 'Your letter tiles in Word Reef: the ones in your tray and every word you lay on the board.', items: [{ n: 'Classic' }, { n: 'Driftwood', p: 120 }, { n: 'Coral', p: 140 }, { n: 'Pearl', p: 150 },
    { n: 'Sea glass', p: 140 }, { n: 'Ink', p: 160 }, { n: 'Starfish', p: 150 }, { n: 'Ice', p: 140, s: 'winter' }, { n: 'Pumpkin', p: 140, s: 'halloween' }] },
  ln: { label: 'Lantern', where: 'The lantern that floats beside you in Lantern Night, and the colour of its light on your screen. Every lantern lights just as far.', items: [{ n: 'Classic' }, { n: 'Paper lantern', p: 120 },
    { n: 'Firefly jar', p: 150 }, { n: 'Candle', p: 120 }, { n: 'Crystal', p: 180 }, { n: 'Star', p: 180 }, { n: 'Pumpkin', p: 140, s: 'halloween' }] },
  // Blast Bay pop seeds (public/pieceskins.js SEEDS, same order): one look for the seed and the blast it makes.
  bs: { label: 'Pop seed', where: 'Your seeds in Blast Bay and the blast they make when they pop. Every seed bursts just as far and just as fast.', items: [{ n: 'Classic' }, { n: 'Ember chili', p: 120 },
    { n: 'Frost bud', p: 140, s: 'winter' }, { n: 'Bubble pod', p: 140 }, { n: 'Candy bonbon', p: 150 }, { n: 'Golden acorn', p: 250 }, { n: 'Pumpkin', p: 140, s: 'halloween' },
    { n: 'Starfruit', p: 180 }, { n: 'Thunder berry', p: 180 }, { n: 'Sea pearl', p: 160 }] },
  // Pet Herds number tiles (public/pieceskins.js HERD_TILES, same order): the face, the block and the back rivals see.
  ht: { label: 'Herd tiles', where: 'Your tiles in Pet Herds: the ones in your tray, the backs the others see, and every tile you put on the table. The numbers and pets stay the same.', items: [{ n: 'Classic' }, { n: 'Wood', p: 120 },
    { n: 'Mint candy', p: 120 }, { n: 'Night sky', p: 160 }, { n: 'Marble', p: 150 }, { n: 'Honeycomb', p: 140 }, { n: 'Frost', p: 140, s: 'winter' }, { n: 'Golden herd', earn: { g: 'herd', w: 10 } }] },
  // Sugar Siege slingshots (public/pieceskins.js SLINGS, same order): only shown while your pet aims. Every one throws the same.
  sl: { label: 'Slingshot', where: 'The slingshot your pets throw with in Sugar Siege. Every slingshot throws just as far.', items: [{ n: 'Classic' }, { n: 'Candy', p: 140 },
    { n: 'Sprout', p: 120 }, { n: 'Sweetheart', p: 140 }, { n: 'Golden', p: 250 }, { n: 'Bone', p: 140, s: 'halloween' }, { n: 'Frost', p: 140, s: 'winter' }] },
  // Sky Darts darts, Burrow Bop boppers and Cove Clash boats (public/pieceskins.js DARTS, BOPPERS, BOATS, same order).
  // The parts that tell players apart (dart flights, the boat's trim and flag) always stay in the player's own colour.
  dt: { label: 'Darts', where: 'Your darts in Sky Darts. The flights stay in your own colour, so everyone can tell whose darts are in the board.', items: [{ n: 'Classic' }, { n: 'Brass', p: 150 },
    { n: 'Feather', p: 120 }, { n: 'Candy hearts', p: 140 }, { n: 'Rocket', p: 180 }, { n: 'Starlight', p: 200 }, { n: 'Icicle', p: 140, s: 'winter' }] },
  bb: { label: 'Bopper', where: 'What you bop with in Burrow Bop. The others see it swing over your garden. Every bopper bops just the same.', items: [{ n: 'Pillow' }, { n: 'Toy hammer', p: 120 },
    { n: 'Baguette', p: 140 }, { n: 'Foam paw', p: 150 }, { n: 'Carrot', p: 120 }, { n: 'Fish', p: 160 }, { n: 'Candy cane', p: 140, s: 'winter' }] },
  bt: { label: 'Boats', where: 'Your fleet in Cove Clash. The trim and the flags stay in your own colour.', items: [{ n: 'Classic' }, { n: 'Pirate', p: 180 },
    { n: 'Rubber duck', p: 150 }, { n: 'Viking', p: 200 }, { n: 'Paper boat', p: 120 }, { n: 'Golden', p: 250 }, { n: 'Ice', p: 140, s: 'winter' }] },
  // The profile isle: the floating island your avatar and pets stand on, on the hub and in your profile card (public/isle3d.js builds them).
  // Decor is not sold here: it is up to DECOR_SLOTS of the decorations on the player's own Pet Farm, kept as cos.ip = ['windmill', 'pond'].
  // Grounds are the Pet Farm's islands (same names and colours as its world map), plus two that are earned. Indexes are saved: append only.
  ig: { label: 'Ground', where: 'Make your isle look like one of the Pet Farm islands. Everyone sees it on your profile card, and your Pet Farm island wears it too.', items: [{ n: 'Meadow' }, { n: 'Weather Peak', p: 220 }, { n: 'Pebble Ridge', p: 150 }, { n: 'Fruit Grove', p: 180 },
    { n: 'Veggie Patch', p: 180 }, { n: 'Mossy Woods', p: 120 }, { n: 'Tidepool Cove', p: 150 }, { n: 'Sweet Shop Isle', p: 200 }, { n: 'Ember Hills', p: 180 },
    { n: 'Golden isle', earn: { lv: 20 } }, { n: 'Champion’s isle', earn: { any: 50 } }, { n: 'Bakery Bluff', p: 200 }, { n: 'Coral Reef', p: 200 }, { n: 'Starfall Isle', p: 220 }, { n: 'Thunder Meadow', p: 220 }, { n: 'Legend Isle', earn: { pf: 'far', n: 1 } }] },
  ib: { label: 'Rock base', where: 'What hangs under your isle and your Pet Farm island.', items: [{ n: 'Classic' }, { n: 'Crystal cluster', p: 200 }, { n: 'Floating chunks', p: 150 }, { n: 'Waterfall', p: 250 }, { n: 'Hanging roots', p: 150 },
    { n: 'Cloud bed', p: 200 }, { n: 'Icicles', p: 160, s: 'winter' }, { n: 'Magma drips', p: 220 }] },
  // Sky friends replaced the bought skies on 2026-11-27 (Kuba): the sky itself always follows the real time and weather.
  // Same indexes as the old skies, so each owner kept the friend in their sky's place (Sunset > Kite, Starry night > Paper planes...).
  ik: { label: 'Sky friend', where: 'Flies round your isle and your Pet Farm island. The sky behind it is always the real one, with its weather.', items: [{ n: 'None' }, { n: 'Kite', p: 120 }, { n: 'Paper planes', p: 150 }, { n: 'Airship', p: 220 }, { n: 'Bubbles', p: 150 }, { n: 'Sky lanterns', p: 200 },
    { n: 'Toy sleigh', p: 160, s: 'winter' }, { n: 'Wattbat', p: 220 }, { n: 'Hot-air balloons', p: 180, s: 'spring' }] },
};
export const COS_KEYS = Object.keys(COS);
// Kinds where one entry is worn at a time (sticker packs are simply all usable once bought).
export const WORN = COS_KEYS.filter(k => !COS[k].multi);
export const DECOR_SLOTS = 3;
// The game pieces that float round a player's isle. Free: cos.fp lists the ones picked, in order (none saved = the classic set, an empty list = none).
export const PIECES = { marble: 'Marble', die: 'Die', pawn: 'Ludo pawn', card: 'Card', chip: 'Poker chip', golf: 'Golf ball', block: 'Tower blocks', tyre: 'Kart tyre', coin: 'Coin', star: 'Star', bean: 'Magic bean', pot: 'Hot pot', paw: 'Paw print', dart: 'Dart', bubble: 'Bubble', egg: 'Pet egg', knight: 'Chess knight', eight: '8-ball', domino: 'Domino tile', bingo: 'Bingo ball',
  lantern: 'Lantern', checker: 'Checker king', letter: 'Letter tile', crate: 'Copycat crate', hanger: 'Clothes hanger', stamp: 'Stamp', charm: 'Nest charm', seed: 'Pop seed', memcard: 'Memory card', herd: 'Herd tile', spyglass: 'Spyglass', beacon: 'Beacon', cupcake: 'Cupcake', signpost: 'Trail signpost',
  shovel: 'Shovel', pan: 'Frying pan', coconut: 'Coconut', mallet: 'Bopper', pencil: 'Pencil', mjtile: 'Mahjong tile', sticks: 'Bierki sticks', globe: 'Globe', xo: 'X and O', haybale: 'Hay bale', ladder: 'Ladder', brick: 'Sky brick' };
export const PIECE_SLOTS = 6, PIECE_DEFAULT = ['marble', 'die', 'pawn', 'card', 'chip', 'golf'];
export const piecesOf = me => !Array.isArray(me?.cos?.fp) ? PIECE_DEFAULT : me.cos.fp.filter((t, n, a) => Object.hasOwn(PIECES, t) && a.indexOf(t) === n).slice(0, PIECE_SLOTS);
export const decorOf = me => (Array.isArray(me?.cos?.ip) ? me.cos.ip : []).filter((t, n, a) => typeof t === 'string' && /^[a-z]{2,16}$/.test(t) && a.indexOf(t) === n).slice(0, DECOR_SLOTS);
const GAME_NAMES = { hotpot: 'Hot Pot', poker: 'Texas Hold’em', kart: 'Kart Island Race', marbles: 'Marble Rush', ladders: 'Snakes & Ladders', ludo: 'Ludo', stack: 'Tower Stack',
  golf: 'Mini Golf Party', dice: 'Liar’s Dice', paw: 'Pawperty', kitchen: 'Cozy Kitchen Rush', dig: 'Treasure Dig', tys: 'Tysiąc', bricks: 'Sky Bricks', lagoon: 'Bubble Lagoon', bean: 'Beanstalk Bounce', pips: 'Pip Party', darts: 'Sky Darts', piotr: 'Piotruś', ttt: 'Tic-Tac-Toe', bj: 'Blackjack', domino: 'Dominoes', parade: 'Pet Parade', pairs: 'Pet Pairs', siege: 'Sugar Siege', herd: 'Pet Herds', blast: 'Blast Bay', trail: 'Friendship Trail', beacon: 'Beacon Brawl', cove: 'Cove Clash', pool: 'Sky Pool', bingo: 'Sky Bingo', bop: 'Burrow Bop', pan: 'Pan', wojna: 'Wojna', makao: 'Makao', pm: 'Countries & Cities', chess: 'Chess', warcaby: 'Checkers', kal: 'Sketch & Guess', runway: 'Sky Runway', lantern: 'Lantern Night', copy: 'Copycat Isle', mahj: 'Mahjong Race', bierki: 'Bierki', reef: 'Word Reef', spy: 'Spyglass Isle', pop: 'Pet Pop', hay: 'Hay Hunch', mj: 'Pet Mahjong' };
const SOLO_GAMES = new Set(['pop', 'hay', 'mj']); // a win there is a level cleared

if (PL) { Object.assign(GAME_NAMES, { hotpot: 'Gorący kociołek', kart: 'Wyspiarskie gokarty', marbles: 'Wyścig kulek', ladders: 'Węże i drabiny', ludo: 'Chińczyk', stack: 'Chwiejna wieża',
  golf: 'Imprezowy minigolf', dice: 'Kości kłamcy', paw: 'Łapolis', kitchen: 'Gorączka w kuchni', dig: 'Poszukiwacze skarbów', bricks: 'Podniebne klocki', lagoon: 'Bąbelkowa laguna', bean: 'Fasolowe skoki', pips: 'Kości', darts: 'Podniebne rzutki', ttt: 'Kółko i krzyżyk', domino: 'Domino', parade: 'Parada Zwierzaków', pairs: 'Zwierzakowe Pary', siege: 'Słodkie Oblężenie', herd: 'Stadka', blast: 'Zatoka Bum', trail: 'Szlak przyjaźni', beacon: 'Bitwa o Latarnię', cove: 'Bitwa w zatoce', pool: 'Podniebny bilard', bingo: 'Podniebne bingo', bop: 'Pac w norkę', pm: 'Państwa-miasta', chess: 'Szachy', warcaby: 'Warcaby', kal: 'Kalambury', runway: 'Podniebny wybieg', lantern: 'Noc latarni', copy: 'Wyspa Przebierańców', mahj: 'Mahjongowy wyścig', reef: 'Słowna rafa', spy: 'Wyspa Lunety', pop: 'Zwierzakowe trójki', hay: 'Szukanie w sianie', mj: 'Zwierzakowy mahjong' }); (await import('./lang/items-pl.js')).plCosmetics(COS, PIECES); }

export const cosItem = (k, i) => COS[k]?.items[i] || null;
export const cosPackIds = name => COS_KEYS.flatMap(k => COS[k].items.map((it, i) => it.pk === name ? k + ':' + i : null).filter(Boolean));
export const cosPrice = (k, i) => cosItem(k, i)?.p || 0;
export const cosOnSale = (k, i, now) => seasonOn(cosItem(k, i)?.s, now);
export const cosSeason = (k, i) => SEASONS[cosItem(k, i)?.s] || null;
// Pet Farm goals (the server mirrors the farm's progress onto the account as pf, see pfOf in server/farm.js).
const PF_GOAL = {
  jn: n => L(`finish all ${n} Farm Journal chapters`, `ukończ wszystkie ${n} rozdziałów Dziennika farmy`),
  far: n => n === 1 ? L('finish a far expedition to Legend Isle', 'ukończ daleką wyprawę na Wyspę Legend') : L(`finish ${n} far expeditions`, `ukończ ${n} dalekich wypraw`),
  lg: n => n === 1 ? L('find a pet from Legend Isle', 'znajdź zwierzaka z Wyspy Legend') : L(`find ${n} pets from Legend Isle`, `znajdź ${n} zwierzaków z Wyspy Legend`),
  mus: n => L(`raise your Pet Museum to level ${n}`, `rozbuduj Muzeum zwierzaków do poziomu ${n}`),
  ord: n => L(`deliver ${n} island orders`, `dostarcz ${n} zamówień z wysp`),
};
// How far along an earned entry is: [have, need, what]. me is a profile or the client's own "me".
export function earnProgress(it, me) {
  const e = it?.earn; if (!e) return null;
  if (e.top) return [me?.bestPos >= 1 && me.bestPos <= e.top ? 1 : 0, 1, e.top === 1 ? L('reach 1st place in the overall ranking', 'zajmij 1. miejsce w rankingu ogólnym') : L(`reach the top ${e.top} of the overall ranking`, `wejdź do pierwszej ${e.top} rankingu ogólnego`)];
  if (e.pv) return [Math.min(e.pv, (me?.plzDays ?? me?.plz?.days) | 0), e.pv, L(`visit the Plaza on ${e.pv} different days`, `odwiedź Plac w ${e.pv} różnych dniach`)];
  if (e.tf) return [Math.min(e.tf, (me?.tw | 0) + (me?.t2 | 0)), e.tf, L('reach a tournament final', 'dojdź do finału turnieju')];
  if (e.tw) return [Math.min(e.tw, me?.tw | 0), e.tw, e.tw === 1 ? L('win a tournament', 'wygraj turniej') : L(`win ${e.tw} tournaments`, `wygraj ${e.tw} turniejów`)];
  if (e.pf) return [Math.min(e.n, me?.pf?.[e.pf] | 0), e.n, PF_GOAL[e.pf](e.n)];
  if (e.sp) return [Math.min(e.sp, me?.petSp | 0), e.sp, L(`${e.sp} pet species in your Pet Farm album`, `${e.sp} gatunków zwierzaków w albumie Farmy zwierzaków`)];
  if (e.d) return [Math.min(e.d, me?.daily?.best || 0), e.d, L(`${e.d} Mystery Pets solved in a row`, `Zagadkowy zwierzak odgadnięty ${e.d} dni z rzędu`)];
  if (e.lv) return [Math.min(e.lv, levelOf(me?.xp || 0)), e.lv, L(`reach level ${e.lv}`, `osiągnij poziom ${e.lv}`)];
  if (e.any) return [Math.min(e.any, Math.max(0, ...Object.values(me?.byGame || {}).map(g => g?.wins || 0))), e.any, L(`${e.any} wins in any one game`, `${e.any} wygranych w jednej dowolnej grze`)];
  if (e.g && SOLO_GAMES.has(e.g)) return [Math.min(e.w, me?.byGame?.[e.g]?.wins || 0), e.w, L(`clear ${e.w} levels in ${GAME_NAMES[e.g]}`, `przejdź ${e.w} poziomów w grze ${GAME_NAMES[e.g]}`)];
  if (e.g) return [Math.min(e.w, me?.byGame?.[e.g]?.wins || 0), e.w, L(`${e.w} wins in ${GAME_NAMES[e.g] || e.g}`, `${e.w} wygranych w grze ${GAME_NAMES[e.g] || e.g}`)];
  if (e.w) return [Math.min(e.w, me?.wins || 0), e.w, L(`${e.w} wins in any games`, `${e.w} wygranych w dowolnych grach`)];
  return [Math.min(e.n, me?.games || 0), e.n, L(`${e.n} games played`, `${e.n} rozegranych gier`)];
}
// May this player wear (or use) entry i of kind k?
export function cosHas(me, k, i) {
  const it = cosItem(k, i); if (!it) return false;
  if (i === 0 || it.f) return true;
  if (it.earn) { const [a, b] = earnProgress(it, me); return a >= b; }
  return !!me?.owned?.includes(k + ':' + i);
}
// What others see: only what is worn and really unlocked, with zeros left out. { nm, fr, ti, wn, ... }
export function flairOf(me) {
  const out = {}, cos = me?.cos || {};
  for (const k of WORN) { const i = cos[k] | 0; if (i > 0 && cosHas(me, k, i)) out[k] = i; }
  if (Array.isArray(cos.fp)) out.fp = piecesOf(me);
  const ip = decorOf(me); if (ip.length) out.ip = ip; // the server drops any the farm no longer has (store.flair)
  return out;
}

// The emote bar: the picked emotes this player really has, or the first six (the free ones) when none were picked.
export const EMOTE_BAR = 6;
export const EMOTE_ICO = ['', '👋', '💃', '🪑', '🦘', '🙌', '🐾', '👏', '🙇', '🌀', '😂', '😴', '💖', '👼', '🥶', '🤸', '🤖', '🌟', '💁', '🚶']; // the same pictures as layout.js EMOTES (test/plaza.js checks)
export const emotesOf = me => { const l = (Array.isArray(me?.cos?.eb) ? me.cos.eb : [1, 2, 3, 4, 5, 6]).filter((i, n, a) => Number.isInteger(i) && i > 0 && a.indexOf(i) === n && cosHas(me, 'em', i)).slice(0, EMOTE_BAR); return l; };

// ---------- stickers ----------
// Reactions 0..11 are the free ones (react.js). From 12 on come the sticker packs, six per pack, in pack order.
export const STICKER_BASE = 12;
export const STICKERS = COS.sp.items.flatMap((p, pi) => p.e.map(e => ({ e, pack: pi })));
export const stickerPack = k => STICKERS[k - STICKER_BASE]?.pack ?? -1;
export const stickersOf = me => STICKERS.map((s, j) => ({ ...s, k: STICKER_BASE + j })).filter(s => cosHas(me, 'sp', s.pack));

// ---------- how it looks (browser) ----------
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const idx = (fl, k) => { const i = fl?.[k] | 0; return i > 0 && cosItem(k, i) ? i : 0; };
// A player's name in their name colour. Safe to put straight into HTML.
const CROWN = () => `<span class="cupcrown" role="img" title="${L('Winner of the latest tournament', 'Zwycięzca ostatniego turnieju')}" aria-label="${L('Winner of the latest tournament', 'Zwycięzca ostatniego turnieju')}">👑</span>`;
export const nameHtml = (name, fl) => { const i = idx(fl, 'nm'), n = i ? `<span class="nmfx nm${i}">${esc(name)}</span>` : esc(name); return fl?.cup ? n + CROWN() : n; };
export const titleOf = fl => { const i = idx(fl, 'ti'); return i ? COS.ti.items[i].n : ''; };
export const titleHtml = fl => { const t = titleOf(fl); return t ? `<span class="ttl">${esc(t)}</span>` : ''; };
// The class to give avatarHtml() so the picture gets the player's frame.
// The picture behind a player's card. Put cardBgCls(fl) on the card and cardBg(fl) inside it as the first child.
export const cardBg = fl => { const i = idx(fl, 'pb'); return i ? `<i class="pbg pb${i}" aria-hidden="true"></i>` : ''; };
// light = 1 in game panels that keep their own text colours: the art is only washed in the panel's colour, never flips the text.
export const cardBgCls = (fl, light) => { const i = idx(fl, 'pb'); return i ? ` haspb${COS.pb.items[i].d && !light ? ' pbd' : ''}` : ''; };
// Card art redrawn by a re-render would restart its animation; this starts new pictures in step with the page clock.
export const pbSync = el => { if (!el) return; const t = `${(-performance.now() / 1000).toFixed(2)}s`; for (const b of el.querySelectorAll('.pbg:not([style])')) b.style.setProperty('--pbt', t); };
export const frameCls = fl => { const i = idx(fl, 'fr'); return i ? `frm fr${i}` : ''; };

// Score rows and results rows wear the player's card too: put pbRowCls(fl) on the row, cardBg(fl) inside it as the first
// child, and call pbRows(list) after each render. The wash takes the row's own colour as drawn (see washRow), so any
// game's rows stay readable in day and night without per-game CSS; the light/dark switch repaints them.
// Rows use a tag of their own so game CSS written for <i>/<span> in a row never touches the art.
export const rowBg = fl => { const i = idx(fl, 'pb'); return i ? `<pb-art class="pbg pb${i}" aria-hidden="true"></pb-art>` : ''; };
export const pbRowCls = fl => { const c = cardBgCls(fl, 1); return c ? `${c} pbrow` : ''; };
const rgbaOf = s => {
  const m = /^(rgba?|color)\(\s*(?:srgb\s+)?([^)]*)\)/.exec(s || ''); if (!m) return null;
  const v = m[2].split(/[\s,/]+/).filter(Boolean).map(parseFloat); if (v.length < 3 || v.some(Number.isNaN)) return null;
  const k = m[1] === 'color' ? 255 : 1;
  return [v[0] * k, v[1] * k, v[2] * k, v.length > 3 ? v[3] : 1];
};
// The colour a row shows: its background over its parents' backgrounds, up to the first solid one.
function shownColor(el) {
  const layers = [];
  for (let e = el; e && e.nodeType === 1 && layers.length < 12; e = e.parentElement) {
    const c = rgbaOf(getComputedStyle(e).backgroundColor);
    if (c && c[3] > 0.01) { layers.push(c); if (c[3] > 0.97) break; }
  }
  if (!layers.length) return '';
  let [r, g, b, a] = layers.pop();
  while (layers.length) { const [r2, g2, b2, a2] = layers.pop(); r = r2 * a2 + r * (1 - a2); g = g2 * a2 + g * (1 - a2); b = b2 * a2 + b * (1 - a2); a = a2 + a * (1 - a2); }
  return `rgb(${r | 0} ${g | 0} ${b | 0} / ${Math.max(a, 0.9).toFixed(2)})`;
}
const washRow = el => { const c = shownColor(el); if (c && el.style.getPropertyValue('--pbs') !== c) el.style.setProperty('--pbs', c); };
// Chips and pills in a row (score badges, stroke counts) have a solid colour of their own: the row's halo around their
// text would ring dark numbers in the row colour, so they get .pbown and keep plain text. Each element is checked once,
// again after the light/dark switch.
let seen = new WeakSet();
const ownBg = row => {
  for (const e of row.querySelectorAll('*')) {
    if (seen.has(e)) continue; seen.add(e);
    if (e.classList.contains('pbg')) continue;
    const c = rgbaOf(getComputedStyle(e).backgroundColor);
    e.classList.toggle('pbown', !!c && c[3] > 0.5);
  }
};
export function pbRows(root) {
  if (!root || typeof getComputedStyle !== 'function') return;
  pbSync(root);
  const rows = root.matches?.('.pbrow') ? [root] : root.querySelectorAll('.pbrow');
  for (const r of rows) { washRow(r); if (r.classList.contains('haspb')) ownBg(r); }
}
if (typeof document !== 'undefined' && typeof MutationObserver === 'function') {
  let t = 0;
  const again = () => { clearTimeout(t); t = setTimeout(() => { seen = new WeakSet(); pbRows(document.body); }, 350); };
  const watch = () => new MutationObserver(again).observe(document.body, { attributes: true, attributeFilter: ['class'] });
  if (document.body) watch(); else addEventListener('DOMContentLoaded', watch);
}
