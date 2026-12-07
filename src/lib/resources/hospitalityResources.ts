/**
 * LANSA Hospitality resources: the single source for the in-app guides, the practice
 * exercises and the downloadable PDFs (scripts/build-resource-pdfs.tsx reads this file).
 * After editing copy here, rebuild the PDFs. Never use em dashes in copy.
 */
import { phraseQuestions, type ChoiceQuestion, type Phrase, type Pillar, type Resource } from './resourceModel';

export const PILLARS: Pillar[] = [
  { id: 'service', label: 'Guest service', blurb: 'Tables, languages and turning a complaint around.', tone: 'coral' },
  { id: 'bar', label: 'Bar and coffee', blurb: 'Glassware, classic drinks and barista basics.', tone: 'mango' },
  { id: 'rooms', label: 'Rooms and safety', blurb: 'Housekeeping pace and food safety.', tone: 'lagoon' },
  { id: 'career', label: 'Getting hired', blurb: 'Land the role and understand your shifts.', tone: 'blue' },
];

/** One right answer worth a point. */
const q = (prompt: string, options: string[], answer: number, why: string): ChoiceQuestion => ({
  prompt, why, options: options.map((text, i) => ({ text, points: i === answer ? 1 : 0 })),
});
/** Scenario step: every reply has its own points (2 best, 1 fine, 0 poor) and feedback. */
const s = (context: string, prompt: string, options: [string, number, string][]): ChoiceQuestion => ({
  context, prompt, options: options.map(([text, points, feedback]) => ({ text, points, feedback })),
});

export const PHRASES: Phrase[] = [
  { en: 'Welcome!', pap: 'Bon bini!', nl: 'Welkom!', es: '¡Bienvenidos!' },
  { en: 'Good morning', pap: 'Bon dia', nl: 'Goedemorgen', es: 'Buenos días' },
  { en: 'Good afternoon', pap: 'Bon tardi', nl: 'Goedemiddag', es: 'Buenas tardes' },
  { en: 'Good evening', pap: 'Bon nochi', nl: 'Goedenavond', es: 'Buenas noches' },
  { en: 'How are you?', pap: 'Kon ta bai?', nl: 'Hoe gaat het met u?', es: '¿Cómo está?' },
  { en: 'Please', pap: 'Por fabor', nl: 'Alstublieft', es: 'Por favor' },
  { en: 'Thank you very much', pap: 'Masha danki', nl: 'Dank u wel', es: 'Muchas gracias' },
  { en: "You're welcome", pap: 'Di nada', nl: 'Graag gedaan', es: 'De nada' },
  { en: 'Can I help you?', pap: 'Mi por yuda bo?', nl: 'Kan ik u helpen?', es: '¿Le puedo ayudar?' },
  { en: 'A table for two?', pap: 'Un mesa pa dos?', nl: 'Een tafel voor twee?', es: '¿Una mesa para dos?' },
  { en: 'What would you like to drink?', pap: 'Kiko bo ke bebe?', nl: 'Wat wilt u drinken?', es: '¿Qué desea beber?' },
  { en: 'Do you have any allergies?', pap: 'Bo tin alergia?', nl: 'Heeft u allergieën?', es: '¿Tiene alguna alergia?' },
  { en: 'Enjoy your meal', pap: 'Bon probecho', nl: 'Eet smakelijk', es: 'Buen provecho' },
  { en: 'One moment, please', pap: 'Un momentu, por fabor', nl: 'Een momentje, alstublieft', es: 'Un momento, por favor' },
  { en: "I'm sorry", pap: 'Despensa', nl: 'Het spijt me', es: 'Lo siento' },
  { en: 'The bill, please', pap: 'E kuenta, por fabor', nl: 'De rekening, alstublieft', es: 'La cuenta, por favor' },
  { en: 'The restroom is over there', pap: 'E baño ta aya', nl: 'Het toilet is daar', es: 'El baño está allí' },
  { en: 'Have a nice day', pap: 'Pasa un bon dia', nl: 'Fijne dag nog', es: 'Que tenga un buen día' },
  { en: 'See you later', pap: 'Te aworo', nl: 'Tot ziens', es: 'Hasta luego' },
  { en: 'Goodbye', pap: 'Ayo', nl: 'Dag', es: 'Adiós' },
];

const HOUSE_NOTE = 'Every venue has its own standards. Where your employer does it differently, their way wins.';

export const HOSPITALITY_RESOURCES: Resource[] = [
  {
    slug: 'table-and-tray-etiquette',
    pillar: 'service',
    title: 'Table and Tray Etiquette Playbook',
    kicker: 'Set, carry, serve and clear like you have done it for years.',
    summary: 'The table setting, the three-plate carry and the serving rules that restaurants and resorts expect from day one.',
    readMinutes: 6,
    takeaways: ['Set a table correctly without a reference photo', 'Carry three plates and a loaded tray safely', 'Serve and clear without disturbing the guest'],
    sections: [
      {
        title: 'Set the table',
        intro: 'A guest reads the table before they read the menu. Build every place setting the same way.',
        blocks: [
          { type: 'steps', items: [
            { title: 'Start in the centre', text: 'Place the napkin or show plate in the middle of the setting, one thumb width from the table edge.' },
            { title: 'Forks left, knives and spoons right', text: 'Knife blades always face the plate. Spoons go to the right of the knives.' },
            { title: 'Outside in', text: 'Guests use cutlery from the outside in, so the first course sits furthest from the plate.' },
            { title: 'Glasses above the knife', text: 'The water glass goes above the knife tip. Wine glasses sit to its right.' },
            { title: 'Bread plate top left', text: 'It sits above the forks, with the butter knife across it.' },
            { title: 'Final check', text: 'Handles in one line, glasses spotless against the light, nothing chipped or stained.' },
          ] },
          { type: 'tip', label: 'Quick memory trick', text: 'Fork and left both have four letters. Knife, spoon and right all have five.' },
        ],
      },
      {
        title: 'Carry like a pro',
        blocks: [
          { type: 'steps', items: [
            { title: 'Plate one', text: 'Grip it between your thumb on the rim and your index and middle finger underneath.' },
            { title: 'Plate two', text: 'Rest it on the base of your thumb and forearm, supported from below by your ring and little finger.' },
            { title: 'Plate three', text: 'Carry it in your free hand. This is the first plate you put down.' },
            { title: 'Trays', text: 'Heavy items in the centre, tall glasses closest to your body. Carry on a flat hand and unload evenly so the tray stays balanced.' },
          ] },
          { type: 'tip', label: 'Two trips beat one accident', text: 'Never carry more than you can control. A dropped plate costs more time than a second walk.' },
        ],
      },
      {
        title: 'Serve and clear',
        intro: 'The classic rule many dining rooms use:',
        blocks: [
          { type: 'table', head: ['Action', 'Side', 'Remember'], rows: [
            ['Serve drinks', 'From the right', 'The glass stands on the guest\'s right'],
            ['Serve food', 'From the left', 'Many venues plate from the right instead, so ask'],
            ['Clear plates', 'From the right', 'Only when everyone at the table has finished'],
          ] },
          { type: 'dodont', do: ['Serve the whole table at the same time', 'Hold plates by the rim and glasses by the stem or base', 'Announce the dish as you place it', 'Check back within two minutes of serving'], dont: ['Reach across a guest', 'Let your thumb touch the inside of a plate', 'Stack plates in front of guests', 'Clear one plate while others are still eating'] },
        ],
      },
    ],
    exercise: {
      kind: 'spot', minutes: 2, title: 'Spot the mistakes on Table 4',
      intro: 'Table 4 is set for dinner and service has started. Five things are wrong.',
      scene: 'Tap every statement that describes a mistake, then check your answer.',
      statements: [
        { text: 'The knife blades face away from the plate.', wrong: true, why: 'Blades always face the plate.' },
        { text: 'The forks are on the left of the plate.', wrong: false, why: 'Correct: forks go on the left.' },
        { text: 'The water glass sits above the knife tip.', wrong: false, why: 'Correct position for the water glass.' },
        { text: 'The bread plate is on the right, next to the spoon.', wrong: true, why: 'The bread plate belongs top left, above the forks.' },
        { text: 'The first-course cutlery is closest to the plate.', wrong: true, why: 'Guests work from the outside in, so the first course goes furthest out.' },
        { text: 'All handles line up one thumb width from the table edge.', wrong: false, why: 'Correct: one clean line.' },
        { text: 'A wine glass has a lipstick mark, turned away from the guest.', wrong: true, why: 'A marked glass is replaced, never hidden.' },
        { text: 'The napkin is folded in the centre of the place setting.', wrong: false, why: 'Correct position for the napkin.' },
        { text: 'The server places the plate with a thumb resting on the inside.', wrong: true, why: 'Fingers stay on the rim and underneath, never on the eating surface.' },
        { text: 'The spoons are to the right of the knives.', wrong: false, why: 'Correct: spoons sit outside the knives.' },
      ],
    },
    note: HOUSE_NOTE,
  },
  {
    slug: 'island-phrasebook',
    pillar: 'service',
    title: 'The 4-Language Island Phrasebook',
    kicker: 'Twenty phrases that make every guest feel at home.',
    summary: 'The everyday service phrases in English, Papiamentu, Dutch and Spanish, grouped the way a shift actually runs.',
    readMinutes: 5,
    takeaways: ['Greet any guest in their own language', 'Take a drinks order and ask about allergies in four languages', 'Close every visit warmly'],
    sections: [
      {
        title: 'How to use it',
        blocks: [
          { type: 'list', items: [
            'Listen first. If guests speak Dutch or Spanish to each other, greet them in that language.',
            'A greeting in Papiamentu delights visitors. Follow with English if they look unsure.',
            'Use the polite form with guests: "u" in Dutch and "usted" in Spanish. The phrases here already do.',
            'When you run out of words, smile and switch to the language you are strongest in. Warmth matters more than grammar.',
          ] },
        ],
      },
      { title: 'Welcome and greet', blocks: [{ type: 'phrases', items: PHRASES.slice(0, 5) }] },
      { title: 'Serve', blocks: [{ type: 'phrases', items: PHRASES.slice(5, 14) }] },
      { title: 'Solve and say goodbye', blocks: [{ type: 'phrases', items: PHRASES.slice(14) }] },
    ],
    exercise: {
      kind: 'choice', mode: 'quiz', minutes: 3, title: 'Phrase flash check',
      intro: 'Ten quick questions. Pick the right phrase for the language asked.',
      questions: phraseQuestions(PHRASES, 10),
    },
    note: 'Spelling and wording can differ between speakers. Ask a colleague who speaks the language daily to say each phrase with you.',
  },
  {
    slug: 'guest-complaint-recovery',
    pillar: 'service',
    title: 'The LAST Method for Guest Complaints',
    kicker: 'Turn an unhappy guest into a returning one in four steps.',
    summary: 'Listen, Apologize, Solve, Thank: a simple method for staying calm and fixing the problem when something goes wrong.',
    readMinutes: 5,
    takeaways: ['Stay calm when a guest is upset', 'Know what to say and what never to say', 'Know when to call your supervisor'],
    sections: [
      {
        title: 'The four steps',
        blocks: [
          { type: 'steps', items: [
            { title: 'Listen', text: 'Stop what you are doing, face the guest and let them finish. Do not interrupt or explain yet.' },
            { title: 'Apologize', text: 'Say sorry for their experience, sincerely and once. You are not admitting fault, you are showing you care.' },
            { title: 'Solve', text: 'Say what you will do and by when, then do it. Offer a choice when you can.' },
            { title: 'Thank', text: 'Thank the guest for telling you. Check back once the fix is in place.' },
          ] },
          { type: 'tip', label: 'Why it works', text: 'Most upset guests want to be heard before they want a solution. Listening first makes every later step easier.' },
        ],
      },
      {
        title: 'Words that help, words that hurt',
        blocks: [
          { type: 'dodont', do: ['"I am sorry about that. Let me fix it right away."', '"Thank you for telling me."', '"Here is what I can do for you now."', '"I will check and be back within two minutes."'], dont: ['"That is not my table."', '"Nobody else complained."', '"You should have said so earlier."', '"That is our policy." with no alternative'] },
        ],
      },
      {
        title: 'Call your supervisor when',
        blocks: [
          { type: 'list', items: ['The complaint involves an allergy, an injury or safety', 'The guest asks for a manager', 'The fix means a discount or free item you are not allowed to give', 'The guest is aggressive or has had too much to drink'] },
          { type: 'tip', label: 'Afterwards', text: 'Tell your team what happened and what you promised, so nobody repeats the mistake at the same table.' },
        ],
      },
    ],
    exercise: {
      kind: 'choice', mode: 'scenario', minutes: 3, title: 'Guest recovery simulator',
      intro: 'Three situations from a real shift. Your replies raise or lower the guest\'s satisfaction.',
      questions: [
        s('Dinner service, table 7. A guest waves you over.', '"I asked for medium and this steak is well done."', [
          ['"The kitchen is very busy tonight."', 0, 'An excuse makes the guest feel unheard. Listen and apologize first.'],
          ['"I am so sorry about that. Let me take a look."', 2, 'You listened and apologized without arguing.'],
          ['"Are you sure? It looks medium to me."', 0, 'Never argue about what the guest experienced.'],
        ]),
        s('The guest nods. Now solve it.', 'What do you offer?', [
          ['"I will have a new one cooked medium right away. Can I bring you something while you wait?"', 2, 'A clear fix with a time, plus a small gesture.'],
          ['"I can ask the chef if anything can be done."', 1, 'Fine, but vague. Say exactly what will happen and when.'],
          ['"I can take it off the bill."', 1, 'The guest still has no dinner, and discounts are usually your supervisor\'s call.'],
        ]),
        s('A couple at the bar asks for the bill.', '"There is an extra cocktail on here. We only had two."', [
          ['"The system does not make mistakes, you probably forgot one."', 0, 'This blames the guest. Check first.'],
          ['"Sorry about that. I will check it and bring a corrected bill in a minute."', 2, 'Apology, action and a time. Then thank them for pointing it out.'],
          ['"Just pay for two then."', 1, 'It fixes the amount, but the bill must be corrected properly so the till is right.'],
        ]),
        s('Front desk, 15:00. A tired family arrives.', '"Check-in is at three and our room is not ready?"', [
          ['"Housekeeping is behind. There is nothing I can do."', 0, 'You explained the problem but offered no help.'],
          ['"I am sorry, you have had a long trip. Let me see exactly when it will be ready."', 2, 'You listened, apologized and moved straight to finding an answer.'],
          ['"It will be ready soon."', 1, 'Polite, but "soon" is not an answer. Give a real time.'],
        ]),
        s('The room needs 30 more minutes.', 'What do you say?', [
          ['"Your room will be ready at 15:30. We can store your bags, and the terrace is open if you would like to wait there. I will come and get you."', 2, 'A real time, a comfortable option, and you take ownership.'],
          ['"Please wait in the lobby."', 0, 'No time, no care, and the guest is left guessing.'],
          ['"It will be 30 minutes. Sorry again."', 1, 'Honest, but offer something that makes the wait easier.'],
        ]),
      ],
    },
    note: HOUSE_NOTE,
  },
  {
    slug: 'bar-and-glassware',
    pillar: 'bar',
    title: 'Bar and Glassware Master Reference',
    kicker: 'Know your glass, your method and your station.',
    summary: 'Which glass for which drink, the five ways a drink is made, the classics every island bar pours, and the hygiene rules behind the counter.',
    readMinutes: 6,
    takeaways: ['Pick the right glass without asking', 'Know when to shake, stir or build', 'Keep ice and garnishes safe'],
    sections: [
      {
        title: 'The right glass',
        blocks: [
          { type: 'table', head: ['Glass', 'Used for', 'Examples'], rows: [
            ['Highball', 'Tall drinks with plenty of mixer and ice', 'Mojito, rum and cola, gin and tonic'],
            ['Rocks', 'Spirits over ice and short stirred drinks', 'Rum on the rocks, old fashioned'],
            ['Coupe', 'Shaken drinks served without ice', 'Daiquiri'],
            ['Flute', 'Sparkling wine', 'Prosecco, champagne'],
            ['Wine glass', 'Wine, and spritz style drinks', 'Larger bowl for red, smaller for white'],
            ['Hurricane', 'Tropical long drinks and frozen drinks', 'Rum punch, piña colada'],
          ] },
          { type: 'tip', label: 'Always', text: 'Hold glasses by the stem or base, never by the rim. Check each one against the light before it leaves the bar.' },
        ],
      },
      {
        title: 'Five ways to make a drink',
        blocks: [
          { type: 'steps', items: [
            { title: 'Build', text: 'Pour straight into the serving glass over ice. Used for spirit and mixer drinks.' },
            { title: 'Shake', text: 'For drinks with juice, cream or syrup. Shake hard with ice until the shaker is frosty.' },
            { title: 'Stir', text: 'For drinks made only of spirits. Stir with ice to chill without clouding.' },
            { title: 'Muddle', text: 'Press fruit or herbs gently in the glass to release flavour. Press mint, never shred it.' },
            { title: 'Blend', text: 'For frozen drinks. Add ice last and blend until smooth.' },
          ] },
        ],
      },
      {
        title: 'Island classics',
        intro: 'Know what goes in them. Amounts follow your bar\'s recipe card.',
        blocks: [
          { type: 'table', head: ['Drink', 'What goes in', 'Method and glass'], rows: [
            ['Mojito', 'White rum, lime, sugar, mint, soda water', 'Muddle and build, highball'],
            ['Daiquiri', 'White rum, lime juice, sugar syrup', 'Shake, coupe'],
            ['Rum punch', 'Rum, fruit juices, lime, grenadine', 'Shake or build, hurricane'],
            ['Blue Lagoon', 'Vodka, Blue Curaçao, lemonade', 'Build, highball'],
            ['Gin and tonic', 'Gin, tonic water, citrus', 'Build, highball or balloon glass'],
          ] },
          { type: 'tip', label: 'Measure every pour', text: 'Use the jigger. Consistent drinks keep guests happy and stock counts right.' },
        ],
      },
      {
        title: 'Ice, garnish and responsible service',
        blocks: [
          { type: 'dodont', do: ['Use the ice scoop and store it outside the ice', 'Cut garnishes fresh each shift and handle them with tongs', 'Wipe and reset your station after every round', 'Offer water and tell your supervisor when a guest has had enough'], dont: ['Scoop ice with a glass: if it chips, the whole ice well must be emptied', 'Touch garnishes or straws with bare fingers', 'Serve alcohol to someone under the legal age or clearly intoxicated', 'Free pour unless your bar trains and allows it'] },
        ],
      },
    ],
    exercise: {
      kind: 'choice', mode: 'quiz', minutes: 3, title: 'Bar station check',
      intro: 'Six questions a bar manager might ask on your trial shift.',
      questions: [
        q('Which glass does a daiquiri go in?', ['Highball', 'Coupe', 'Hurricane'], 1, 'A daiquiri is shaken and served without ice in a coupe.'),
        q('A drink contains only spirits. How do you make it?', ['Shake it', 'Blend it', 'Stir it'], 2, 'Spirit-only drinks are stirred to chill them without clouding.'),
        q('A glass breaks near the ice well. What do you do?', ['Pick out the pieces you can see', 'Empty and clean the whole ice well', 'Use ice from the other side'], 1, 'Glass in ice is invisible. The whole well is emptied and cleaned.'),
        q('How do you scoop ice?', ['With the serving glass', 'With clean hands', 'With the ice scoop'], 2, 'Only the scoop, which is stored outside the ice.'),
        q('What gives a Blue Lagoon its colour?', ['Blue Curaçao', 'Food colouring', 'Blueberry syrup'], 0, 'Blue Curaçao, the liqueur named after the island.'),
        q('A guest is clearly intoxicated and orders another round. You:', ['Serve it quickly so they leave', 'Offer water and inform your supervisor', 'Ignore them'], 1, 'Stop serving alcohol, offer water and bring in your supervisor.'),
      ],
    },
    note: HOUSE_NOTE,
  },
  {
    slug: 'barista-standards',
    pillar: 'bar',
    title: 'Barista and Hot Drinks Standards',
    kicker: 'A good espresso, silky milk and a clean station, every time.',
    summary: 'How to pull an espresso, steam milk properly, tell the classic coffees apart and keep plant milks safe for allergy guests.',
    readMinutes: 5,
    takeaways: ['Pull a balanced espresso and fix a bad one', 'Steam milk without burning it', 'Tell a cappuccino, latte and flat white apart'],
    sections: [
      {
        title: 'Pull the espresso',
        blocks: [
          { type: 'steps', items: [
            { title: 'Grind fresh', text: 'Grind just before you brew and fill the basket evenly.' },
            { title: 'Tamp level', text: 'Press straight down with firm, even pressure. A tilted tamp gives a sour shot.' },
            { title: 'Flush and lock', text: 'Run water through the group for a second, lock in the handle and start right away.' },
            { title: 'Watch the flow', text: 'It should run steady like warm honey. Many cafés aim for about 25 to 30 seconds for a double.' },
          ] },
          { type: 'table', head: ['What you see', 'What it means', 'Fix'], rows: [
            ['Fast, pale and sour', 'Water ran through too quickly', 'Grind finer'],
            ['Slow, dark and bitter', 'Water struggled to get through', 'Grind coarser'],
          ] },
        ],
      },
      {
        title: 'Steam the milk',
        blocks: [
          { type: 'steps', items: [
            { title: 'Purge', text: 'Open the steam wand for a second to clear water.' },
            { title: 'Stretch', text: 'Tip just under the surface of cold milk for a few seconds. You should hear a soft paper-tearing sound.' },
            { title: 'Roll', text: 'Sink the tip slightly and let the milk spin until the jug is almost too hot to hold.' },
            { title: 'Wipe and purge', text: 'Clean the wand immediately, every single time.' },
            { title: 'Tap and swirl', text: 'Knock out big bubbles and swirl until the milk shines like wet paint.' },
          ] },
          { type: 'tip', label: 'Do not overheat', text: 'Milk that screams or smells cooked has gone too far. Most cafés stop around 60 to 65°C.' },
        ],
      },
      {
        title: 'Know the menu',
        blocks: [
          { type: 'table', head: ['Drink', 'What it is'], rows: [
            ['Espresso', 'A short, concentrated coffee'],
            ['Americano', 'Espresso topped with hot water'],
            ['Macchiato', 'Espresso with a spoon of milk foam'],
            ['Cappuccino', 'Espresso, steamed milk and a thick layer of foam'],
            ['Latte', 'Espresso with more milk and a thin layer of foam'],
            ['Flat white', 'A double espresso with silky milk in a smaller cup'],
          ] },
        ],
      },
      {
        title: 'Plant milks and a clean station',
        blocks: [
          { type: 'list', items: ['Always ask which milk the guest wants and repeat it back', 'Use a separate, labelled jug for each plant milk', 'Wipe and purge the wand before steaming for an allergy guest', 'Keep cloths for the wand, the counter and the floor separate', 'Start the espresso first and steam the milk while it runs'] },
        ],
      },
    ],
    exercise: {
      kind: 'choice', mode: 'quiz', minutes: 3, title: 'Barista check',
      intro: 'Six quick questions on shots, milk and the menu.',
      questions: [
        q('Your espresso runs fast, pale and sour. What do you change?', ['Grind finer', 'Grind coarser', 'Use hotter milk'], 0, 'A fast shot needs a finer grind to slow the water down.'),
        q('When do you clean the steam wand?', ['At the end of the shift', 'After every use', 'When it looks dirty'], 1, 'Wipe and purge after every single use.'),
        q('Which drink has the thickest layer of foam?', ['Latte', 'Flat white', 'Cappuccino'], 2, 'A cappuccino has a thick foam layer; a latte and flat white have a thin one.'),
        q('A guest orders an oat milk latte because of a milk allergy. You:', ['Use the dairy jug after a quick rinse', 'Use the separate oat milk jug and a clean wand', 'Steam both milks together to save time'], 1, 'Separate jug and a clean wand protect allergy guests.'),
        q('What is an americano?', ['Espresso with hot water', 'Espresso with milk foam', 'Filter coffee with cream'], 0, 'Espresso topped with hot water.'),
        q('The milk makes a loud screaming sound while steaming. Why?', ['The milk is too cold', 'The wand tip is too deep and the milk is overheating', 'The jug is too full'], 1, 'Screaming means no air is going in and the milk is getting too hot.'),
      ],
    },
    note: HOUSE_NOTE,
  },
  {
    slug: 'room-turnover',
    pillar: 'rooms',
    title: 'The 25-Minute Room Turnover Checklist',
    kicker: 'One order of work, nothing missed, every room.',
    summary: 'A step-by-step housekeeping routine for a checkout room, with a practice pace, bed-making method and the touch points inspectors check.',
    readMinutes: 5,
    takeaways: ['Clean a checkout room in a fixed order', 'Make a bed with tight, clean corners', 'Pass a supervisor inspection'],
    sections: [
      {
        title: 'A practice pace',
        intro: 'Use this as a training target. Your property sets the real time per room.',
        blocks: [
          { type: 'facts', items: [
            { value: '2 min', label: 'Enter and air the room' },
            { value: '3 min', label: 'Strip bed, remove trash' },
            { value: '5 min', label: 'Make the bed' },
            { value: '4 min', label: 'Dust and wipe' },
            { value: '7 min', label: 'Bathroom' },
            { value: '4 min', label: 'Restock, floor, final check' },
          ] },
        ],
      },
      {
        title: 'The order of work',
        blocks: [
          { type: 'steps', items: [
            { title: 'Knock and announce', text: 'Knock, say "Housekeeping", wait, then enter. Open the curtains and let air in.' },
            { title: 'Strip and clear', text: 'Strip the bed, collect used towels and empty all bins.' },
            { title: 'Spray the bathroom', text: 'Apply cleaner to the toilet, shower and basin now, so it works while you do the bed.' },
            { title: 'Make the bed', text: 'Fresh linen, tight corners, pillows with openings facing away from the door.' },
            { title: 'Dust high to low', text: 'Start at the top so dust falls onto surfaces you have not cleaned yet. Wipe every touch point.' },
            { title: 'Clean the bathroom', text: 'Basin, shower, then toilet. Polish mirrors and taps. The floor comes last.' },
            { title: 'Restock', text: 'Towels, toiletries, tissue, water, coffee and tea, as your property lists them.' },
            { title: 'Floor', text: 'Vacuum or mop from the far corner back to the door.' },
            { title: 'Final check', text: 'Stand at the door: look, smell, listen. Then update the room status.' },
          ] },
        ],
      },
      {
        title: 'Touch points inspectors check',
        blocks: [
          { type: 'list', items: ['Light switches and door handles', 'Remote control and telephone', 'Bedside tables and lamp switches', 'Tap handles and the toilet flush', 'Under the bed and behind the curtains', 'Hair in the shower drain and on the bathroom floor'] },
          { type: 'tip', label: 'Colour-coded cloths', text: 'A cloth used on the toilet never touches anything else. Keep one colour per area.' },
        ],
      },
      {
        title: 'Guest privacy and safety',
        blocks: [
          { type: 'dodont', do: ['Respect a Do Not Disturb sign and report it', 'Hand in every lost item, however small', 'Report damage, leaks and broken items straight away', 'Keep your cart across the open doorway while you work'], dont: ['Let anyone into a room, even if they say it is theirs', 'Move or open a guest\'s personal belongings', 'Use guest towels for cleaning', 'Mix cleaning chemicals'] },
        ],
      },
    ],
    exercise: {
      kind: 'order', minutes: 2, title: 'Put the room in order',
      intro: 'You have a checkout room. Tap the steps in the order you would do them.',
      items: [
        'Knock, announce, enter and open the curtains',
        'Strip the bed and clear towels and trash',
        'Spray cleaner on the bathroom surfaces',
        'Make the bed with fresh linen',
        'Dust from high to low and wipe touch points',
        'Clean the bathroom, floor last',
        'Restock towels and amenities',
        'Vacuum or mop from the far corner to the door',
        'Final check from the door and update the room status',
      ],
    },
    note: HOUSE_NOTE,
  },
  {
    slug: 'food-safety-essentials',
    pillar: 'rooms',
    title: 'Food Safety Essentials for Service Staff',
    kicker: 'The few rules that keep every guest safe.',
    summary: 'Temperatures, handwashing, cross-contamination and allergens, explained simply for anyone who handles or serves food.',
    readMinutes: 6,
    takeaways: ['Know the temperature danger zone', 'Handle an allergy order correctly', 'Stop cross-contamination before it starts'],
    sections: [
      {
        title: 'The temperature danger zone',
        blocks: [
          { type: 'facts', items: [
            { value: '5°C or colder', label: 'Keep cold food here' },
            { value: '5 to 60°C', label: 'Danger zone: bacteria grow fastest' },
            { value: '60°C or hotter', label: 'Keep hot food here' },
          ] },
          { type: 'list', items: ['Food that has sat in the danger zone for more than two hours should not be served', 'Put deliveries of chilled and frozen food away first', 'Never top up old food with fresh food on a buffet: replace the whole dish'] },
          { type: 'tip', label: 'Exact numbers', text: 'Limits differ slightly between food safety plans. Follow the temperatures your kitchen has posted.' },
        ],
      },
      {
        title: 'Wash your hands',
        intro: 'About 20 seconds with soap and warm water, then dry with a paper towel.',
        blocks: [
          { type: 'list', items: ['Before starting work and after every break', 'After the toilet, coughing, sneezing or touching your face or phone', 'After handling raw meat, fish or eggs', 'After clearing dirty plates, handling money or taking out trash', 'Before putting on gloves: gloves do not replace clean hands'] },
        ],
      },
      {
        title: 'Stop cross-contamination',
        intro: 'A common colour code for boards and knives. Your kitchen may use its own.',
        blocks: [
          { type: 'table', head: ['Colour', 'Used for'], rows: [
            ['Red', 'Raw meat'],
            ['Blue', 'Raw fish'],
            ['Yellow', 'Cooked meat'],
            ['Green', 'Salad and fruit'],
            ['Brown', 'Vegetables'],
            ['White', 'Bakery and dairy'],
          ] },
          { type: 'dodont', do: ['Store raw meat below ready-to-eat food in the fridge', 'Cover and label everything with a date', 'Cover cuts with a bright, waterproof plaster'], dont: ['Use the same cloth for raw and cooked areas', 'Work with food when you have vomiting or diarrhoea', 'Store chemicals near food, or in unlabelled bottles'] },
        ],
      },
      {
        title: 'Allergens',
        intro: 'Fourteen allergens that many kitchens track on every dish:',
        blocks: [
          { type: 'list', items: ['Gluten (wheat, rye, barley, oats)', 'Crustaceans (shrimp, crab, lobster)', 'Eggs', 'Fish', 'Peanuts', 'Soy', 'Milk', 'Tree nuts', 'Celery', 'Mustard', 'Sesame', 'Sulphites', 'Lupin', 'Molluscs (mussels, squid)'] },
          { type: 'steps', items: [
            { title: 'Never guess', text: 'If you are not certain, say "Let me check with the kitchen" and do it.' },
            { title: 'Write it clearly', text: 'Mark the allergy on the order and tell the chef in person.' },
            { title: 'Serve it separately', text: 'Carry the allergy dish on its own and confirm it with the guest as you place it.' },
          ] },
        ],
      },
    ],
    exercise: {
      kind: 'choice', mode: 'quiz', minutes: 3, title: 'Food safety check',
      intro: 'Seven questions on the rules that matter most.',
      questions: [
        q('In which range do bacteria grow fastest?', ['Below 5°C', 'Between 5 and 60°C', 'Above 60°C'], 1, 'The danger zone runs from about 5 to 60°C.'),
        q('A guest asks if the sauce contains nuts. You are not sure. You say:', ['"I do not think so."', '"Let me check with the kitchen."', '"It should be fine."'], 1, 'Never guess with allergies. Always check.'),
        q('Where does raw chicken go in the fridge?', ['On the top shelf', 'Next to the salads', 'Below ready-to-eat food'], 2, 'Raw meat goes at the bottom so it cannot drip onto other food.'),
        q('When must you wash your hands?', ['Only at the start of the shift', 'After clearing dirty plates and before handling food', 'Only when they look dirty'], 1, 'Wash after any task that could carry germs to food.'),
        q('The buffet rice is running low. You:', ['Add fresh rice on top', 'Replace the dish with a fresh one', 'Stir it and leave it'], 1, 'Never mix old and new food. Swap the whole dish.'),
        q('You were sick with vomiting last night. You:', ['Work but wear gloves', 'Tell your supervisor before you come in', 'Work at the bar instead'], 1, 'You must not handle food. Report it before your shift.'),
        q('Do gloves replace handwashing?', ['Yes', 'No, wash before putting them on', 'Only for raw meat'], 1, 'Gloves pick up germs just like hands do.'),
      ],
    },
    note: 'General guidance for learning. Your employer\'s food safety plan and local rules always apply.',
  },
  {
    slug: 'land-a-hospitality-role',
    pillar: 'career',
    title: 'How to Land a Resort or Beach Club Role',
    kicker: 'No experience yet? Show them what you already bring.',
    summary: 'What hospitality employers look for, how to build a CV without formal experience, how to present yourself and how to answer the questions you will be asked.',
    readMinutes: 6,
    takeaways: ['Build a hospitality CV from what you already do', 'Dress and prepare for the interview', 'Answer pressure questions with a clear story'],
    sections: [
      {
        title: 'What employers look for',
        blocks: [
          { type: 'facts', items: [
            { value: 'Reliable', label: 'On time, every shift' },
            { value: 'Warm', label: 'Enjoys looking after people' },
            { value: 'Multilingual', label: 'Every language is a selling point' },
            { value: 'Flexible', label: 'Evenings, weekends, holidays' },
          ] },
        ],
      },
      {
        title: 'A CV without formal experience',
        blocks: [
          { type: 'steps', items: [
            { title: 'Lead with your languages', text: 'List each one and how well you speak it. Few things matter more with international guests.' },
            { title: 'Count everything people-facing', text: 'Helping in a family business, school and church events, sports teams, volunteering, babysitting.' },
            { title: 'Show reliability', text: 'Attendance, a long-term team or club, anything you kept doing for a year or more.' },
            { title: 'State your availability', text: 'Days, hours and whether you have your own transport.' },
            { title: 'Add proof', text: 'A LANSA Service certification seal shows employers your skills are tested, not just claimed.' },
          ] },
          { type: 'tip', label: 'Free on LANSA', text: 'Build and download your CV for free in the LANSA resume builder, under Profile.' },
        ],
      },
      {
        title: 'Present yourself',
        blocks: [
          { type: 'dodont', do: ['Clean, ironed clothes in calm colours', 'Neat hair, clean short nails, light fragrance', 'Closed shoes you can stand in', 'Arrive ten minutes early and greet everyone you meet'], dont: ['Beachwear, even for a beach club', 'Chewing gum or sunglasses on your head', 'Looking at your phone while you wait', 'Speaking badly about a previous employer'] },
        ],
      },
      {
        title: 'Answer with a story',
        intro: 'For "Tell me about a time when..." questions, use four parts:',
        blocks: [
          { type: 'steps', items: [
            { title: 'Situation', text: '"At our school fundraiser the food stall had a long line."' },
            { title: 'Task', text: '"I was taking orders and payments on my own."' },
            { title: 'Action', text: '"I asked a friend to plate while I took orders, and told people in line how long it would take."' },
            { title: 'Result', text: '"The line moved, nobody left, and we sold out an hour early."' },
          ] },
          { type: 'list', items: ['Good question to ask them: "What does a great first month look like in this role?"', 'Another: "How do you train new team members?"', 'Send a short thank-you message the same day'] },
        ],
      },
    ],
    exercise: {
      kind: 'choice', mode: 'quiz', minutes: 3, title: 'Interview warm-up',
      intro: 'Five moments from a hospitality interview. Pick the strongest move.',
      questions: [
        q('"Why do you want to work in hospitality?"', ['"I need a job."', '"I enjoy looking after people, and I speak three languages I can use with guests."', '"My cousin works here."'], 1, 'It shows motivation and a concrete strength.'),
        q('You have never had a job. What goes on your CV?', ['Nothing, leave it short', 'People-facing things you did: events, family business, volunteering', 'Jobs you plan to have'], 1, 'Real activities show real skills. Never invent experience.'),
        q('"Tell me about a time you worked under pressure." You start with:', ['The situation, briefly', 'Why pressure is bad', 'A joke'], 0, 'Situation, task, action, result keeps your answer clear.'),
        q('The interview is at a beach club. You wear:', ['Shorts and slippers to fit in', 'Clean, ironed clothes and closed shoes', 'Whatever is comfortable'], 1, 'Dress one step smarter than the uniform.'),
        q('"Can you work weekends and holidays?"', ['"I prefer not to."', '"Yes. These are the days I can always do, and these I would need to plan."', '"Depends on my mood."'], 1, 'Honest, flexible and specific.'),
      ],
    },
  },
  {
    slug: 'tips-and-shifts',
    pillar: 'career',
    title: 'Tips, Service Charge and Shifts Explained',
    kicker: 'Understand how you are paid and scheduled before you start.',
    summary: 'How tips and service charge can be shared, the shift types you will hear about, the questions to ask before you sign, and how to be the colleague everyone wants on their shift.',
    readMinutes: 4,
    takeaways: ['Understand the ways tips can be shared', 'Know the common shift types', 'Ask the right questions before you start'],
    sections: [
      {
        title: 'How tips can work',
        intro: 'Every employer does this differently. These are the systems you are most likely to meet:',
        blocks: [
          { type: 'table', head: ['System', 'What it means'], rows: [
            ['Individual tips', 'You keep what your own guests give you'],
            ['Pooled tips', 'All tips go into one pot and are shared across the team by agreed rules'],
            ['Service charge', 'A percentage added to the bill by the venue, which then decides how it is shared'],
          ] },
          { type: 'tip', label: 'In practice', text: 'Kitchen, bar and cleaning colleagues make great service possible. Many teams share tips with them.' },
        ],
      },
      {
        title: 'Ask before you start',
        blocks: [
          { type: 'list', items: ['How are tips and service charge shared, and when are they paid out?', 'What is my hourly or monthly pay, and when is payday?', 'How many hours a week can I expect?', 'How far ahead is the schedule published?', 'Are meals, uniform and transport after late shifts provided?', 'Is there a trial period, and how long is it?'] },
        ],
      },
      {
        title: 'Shift types',
        blocks: [
          { type: 'table', head: ['Shift', 'What to expect'], rows: [
            ['Opening', 'Set up the venue before guests arrive'],
            ['Mid', 'Cover the busiest hours'],
            ['Closing', 'Serve the last guests, clean down and lock up'],
            ['Split', 'Two blocks in one day with a long break between'],
            ['On call', 'You come in only if the venue gets busy'],
          ] },
        ],
      },
      {
        title: 'Be the colleague people want',
        blocks: [
          { type: 'dodont', do: ['Arrive ten minutes early, in uniform', 'Swap shifts only with your supervisor\'s approval', 'Report sickness as early as you can, by phone', 'Keep your own record of hours and compare it with your payslip'], dont: ['Leave before your handover is done', 'Discuss tips or pay in front of guests', 'Use your phone on the floor', 'Ignore a payslip you do not understand: ask'] },
        ],
      },
    ],
    exercise: {
      kind: 'choice', mode: 'quiz', minutes: 2, title: 'Shift sense check',
      intro: 'Five quick questions on pay, tips and shifts.',
      questions: [
        q('What is a pooled tip system?', ['Each person keeps their own tips', 'Tips go into one pot and are shared by agreed rules', 'The manager keeps all tips'], 1, 'Tips are collected together and shared across the team.'),
        q('What is a split shift?', ['Two people sharing one shift', 'Two work blocks in one day with a long break', 'A shift cut short'], 1, 'You work, take a long break, then work again.'),
        q('You need to swap a shift with a colleague. You:', ['Agree between yourselves', 'Get your supervisor\'s approval first', 'Simply do not show up'], 1, 'The schedule is only changed once your supervisor agrees.'),
        q('Your payslip shows fewer hours than you worked. You:', ['Say nothing', 'Compare with your own record and ask about it calmly', 'Complain to guests'], 1, 'Keep your own record so you can ask with facts.'),
        q('When is the best time to ask how tips are shared?', ['After your first month', 'Before you start', 'Never, it is rude'], 1, 'It is a normal question. Ask before you sign.'),
      ],
    },
    note: 'General information to help you ask good questions, not legal advice. Your contract and Curaçao labour rules apply.',
  },
];

export const getResource = (slug: string | undefined) => HOSPITALITY_RESOURCES.find((r) => r.slug === slug) ?? null;
export const getPillar = (id: string | null | undefined) => PILLARS.find((p) => p.id === id) ?? null;
