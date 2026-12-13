const items: [string, string, string, number, number, number][] = [
  ["Sunset Frequency", "Palace Grounds, Bengaluru", "Music", 1499, 160, 18],
  ["Indie After Hours", "Fandom, Koramangala", "Music", 799, 32, 20],
  ["Pottery on the Wheel", "Clay Station, HSR Layout", "Art", 1200, 8, 11],
  ["Beyond AI Summit", "BIEC, Bengaluru", "Tech", 999, 75, 10],
  ["Cubbon Park Run Club", "Cubbon Park, Bengaluru", "Sports", 0, 42, 6],
  ["The Punchline Room", "Just BLR, Brigade Road", "Comedy", 499, 16, 19],
  ["The Midnight Market", "Jayamahal Palace, Bengaluru", "Food", 299, 90, 17],
  [
    "Rhythms of India",
    "Chowdiah Memorial Hall, Bengaluru",
    "Theatre",
    850,
    32,
    18,
  ],
  ["Jazz by Candlelight", "Windmills, Whitefield", "Music", 1500, 0, 20],
  ["Sunrise Yoga", "Nandi Hills, Karnataka", "Wellness", 450, 20, 7],
];

export function sampleEvents() {
  return items.map(([name, venue, category, price, seats, hour], art) => {
    const startsAt = new Date();
    startsAt.setUTCDate(startsAt.getUTCDate() + (art === 0 ? 10 : art * 2));
    startsAt.setUTCHours(hour - 6, 30, 0, 0);
    const code = "PL-" + art;

    return { code, name, venue, category, price, seats, startsAt, art };
  });
}
