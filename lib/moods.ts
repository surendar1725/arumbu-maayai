// What a card is for. Choosing one titles the card, fills in words to start from and faintly tints the wall.
export type Tone = 'plain' | 'warm' | 'cool';

export type Mood = {
  id: string; // shown on the card, and kept in the link
  tone: Tone;
  lines: string[];
  poem: string;
};

export const MOODS: Mood[] = [
  { id: 'With love', tone: 'warm',
    lines: ['You are my favourite part of the day.', 'No reason. Just love.', 'I would choose you again.'],
    poem: 'I did not plan on you.\nThen you were in the small things:\nthe first cup, the last light,\nthe song I hum without knowing.' },
  { id: 'I miss you', tone: 'cool',
    lines: ['It is quieter without you.', 'Saving you a seat.', 'Come back soon.'],
    poem: 'Your chair keeps your shape.\nThe evenings run a little long.\nI save up small stories\nand wait to spend them on you.' },
  { id: 'Be happy', tone: 'plain',
    lines: ['This is your sign to smile.', 'I am on your side.', 'Better days are coming.'],
    poem: 'Some days are heavy, I know.\nSo here is something light:\none bright thing to hold\nuntil yours come back.' },
  { id: 'Thank you', tone: 'plain',
    lines: ['You made it easier.', 'I noticed, and I am grateful.'],
    poem: 'You did it quietly,\nas if it cost you nothing.\nI saw it anyway.\nI am still warm from it.' },
  { id: 'Happy birthday', tone: 'plain',
    lines: ['One more year of you. Lucky us.', 'Make a wish.'],
    poem: 'Another year of your laugh,\nyour stubbornness, your care.\nThe world is better stocked\nbecause you are still in it.' },
  { id: 'Get well soon', tone: 'plain',
    lines: ['Rest. I will be here.', 'Get better, slowly is fine.'],
    poem: 'No hurry to be brave.\nSleep, and let the days be small.\nI will keep the outside world\nwaiting at the door.' },
  { id: 'I am sorry', tone: 'cool',
    lines: ['I got that wrong.', 'Can we try again?'],
    poem: 'I spoke before I listened.\nI have played it back since.\nI cannot take it back,\nbut I can do better. Let me.' },
];

export const moodOf = (id: string) => MOODS.find((m) => m.id === id);
