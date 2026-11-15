// Données temporaires pour construire l'interface.
// En Phase 4/5, elles seront remplacées par de vraies données de la base SQLite.

export const sampleMoodDays = {
  2: 'happy',
  5: 'calm',
  8: 'loved',
  9: 'excited',
  12: 'grateful',
  13: 'happy',
  14: 'tired',
}

export const sampleMemories = [
  { id: 1, caption: 'Sunny walk', date: '12 Nov 2026', tilt: -3 },
  { id: 2, caption: 'Coffee date', date: '9 Nov 2026', tilt: 2 },
  { id: 3, caption: 'Study night', date: '5 Nov 2026', tilt: -2 },
]
export const sampleEntries = [
  {
    id: 1,
    title: 'A quiet Saturday',
    date: '2026-11-14',
    mood: 'tired',
    category: 'Daily life',
    tags: ['rest', 'home'],
    excerpt: "Stayed in my pajamas all day, drank too much tea and finally caught up on sleep.",
    isDraft: false,
    hasPhoto: false,
  },
  {
    id: 2,
    title: 'Coffee with the girls',
    date: '2026-11-13',
    mood: 'happy',
    category: 'Friends & family',
    tags: ['friends', 'coffee'],
    excerpt: "We talked for three hours and nobody checked the time. I needed this so much.",
    isDraft: false,
    hasPhoto: true,
  },
  {
    id: 3,
    title: 'Things I am thankful for',
    date: '2026-11-12',
    mood: 'grateful',
    category: 'Gratitude',
    tags: ['gratitude'],
    excerpt: "My family, warm bread, a good lecture and the sunset I saw from the bus.",
    isDraft: false,
    hasPhoto: false,
  },
  {
    id: 4,
    title: 'Project presentation day',
    date: '2026-11-09',
    mood: 'excited',
    category: 'School',
    tags: ['school', 'project'],
    excerpt: "I was so nervous but it went well! My teacher liked the design a lot.",
    isDraft: false,
    hasPhoto: true,
  },
  {
    id: 5,
    title: 'Little love notes',
    date: '2026-11-08',
    mood: 'loved',
    category: 'Friends & family',
    tags: ['family'],
    excerpt: "Mum left a sweet note in my bag. Small things like this make my whole week.",
    isDraft: false,
    hasPhoto: false,
  },
  {
    id: 6,
    title: 'Walk by the sea',
    date: '2026-11-05',
    mood: 'calm',
    category: 'Daily life',
    tags: ['sea', 'walk'],
    excerpt: "The sea was so peaceful today. I collected two tiny shells for my memory box.",
    isDraft: false,
    hasPhoto: true,
  },
  {
    id: 7,
    title: 'Where do I see myself?',
    date: '2026-11-15',
    mood: 'calm',
    category: 'Dreams & goals',
    tags: ['future', 'goals'],
    excerpt: "Thinking about next year and the kind of person I want to become...",
    isDraft: true,
    hasPhoto: false,
  },
  {
    id: 8,
    title: 'First day of the month',
    date: '2026-11-02',
    mood: 'happy',
    category: 'Daily life',
    tags: ['fresh start'],
    excerpt: "New month, new notebook, new little goals. Let's see how far I get.",
    isDraft: false,
    hasPhoto: false,
  },
]

export const sampleStreak = 3
// Une ligne par jour : { date, mood, note }
export const sampleMoodLog = [
  { date: '2026-10-18', mood: 'calm', note: '' },
  { date: '2026-10-20', mood: 'tired', note: 'Too many deadlines.' },
  { date: '2026-10-21', mood: 'anxious', note: '' },
  { date: '2026-10-23', mood: 'sad', note: '' },
  { date: '2026-10-24', mood: 'calm', note: 'Long walk helped.' },
  { date: '2026-10-26', mood: 'happy', note: '' },
  { date: '2026-10-27', mood: 'excited', note: '' },
  { date: '2026-10-29', mood: 'anxious', note: '' },
  { date: '2026-10-30', mood: 'tired', note: '' },
  { date: '2026-11-01', mood: 'calm', note: '' },
  { date: '2026-11-02', mood: 'happy', note: 'Fresh start.' },
  { date: '2026-11-05', mood: 'calm', note: '' },
  { date: '2026-11-08', mood: 'loved', note: 'Mum\'s little note.' },
  { date: '2026-11-09', mood: 'excited', note: 'Presentation day!' },
  { date: '2026-11-12', mood: 'grateful', note: '' },
  { date: '2026-11-13', mood: 'happy', note: 'Coffee with the girls.' },
  { date: '2026-11-14', mood: 'tired', note: '' },
]
export const sampleAlbums = [
  { id: 'autumn', name: 'Autumn 2026', emoji: '🍂' },
  { id: 'friends', name: 'Friends', emoji: '💕' },
  { id: 'school', name: 'School', emoji: '🎓' },
]

// image: null affiche un 📷 à la place de la photo
export const sampleMemoryBox = [
  { id: 1, caption: 'Sunny walk', date: '2026-11-12', tags: ['walk', 'sun'], albumId: 'autumn', image: null },
  { id: 2, caption: 'Coffee with the girls', date: '2026-11-13', tags: ['friends', 'coffee'], albumId: 'friends', image: null },
  { id: 3, caption: 'Project day', date: '2026-11-09', tags: ['school'], albumId: 'school', image: null },
  { id: 4, caption: 'Shells from the sea', date: '2026-11-05', tags: ['sea'], albumId: 'autumn', image: null },
  { id: 5, caption: 'Study night', date: '2026-10-28', tags: ['school', 'night'], albumId: 'school', image: null },
  { id: 6, caption: 'First leaves', date: '2026-10-20', tags: ['autumn'], albumId: '', image: null },
]
export const sampleLetters = [
  {
    id: 1,
    title: 'To me at 21',
    body: "Hello future Tisa,\n\nI hope you are proud of how far you have come. Remember to be kind to yourself, and to keep writing.\n\nWith love, me.",
    writtenOn: '2026-09-10',
    openOn: '2027-03-01',
    openedAt: null,
  },
  {
    id: 2,
    title: 'Before the exams',
    body: "Breathe. You studied a lot more than you think. Whatever happens, you tried your best.",
    writtenOn: '2026-11-01',
    openOn: '2026-12-20',
    openedAt: null,
  },
  {
    id: 3,
    title: 'Back to school',
    body: "New semester, new little goals:\n1. Sleep more\n2. Drink water\n3. Finish my projects early (haha)\n\nLet's see how many I kept!",
    writtenOn: '2026-08-20',
    openOn: '2026-11-01',
    openedAt: null,
  },
  {
    id: 4,
    title: 'Summer wishes',
    body: "I hope you swam in the sea, ate too much ice cream and made at least one new memory.",
    writtenOn: '2026-06-01',
    openOn: '2026-09-01',
    openedAt: '2026-09-02',
  },
]