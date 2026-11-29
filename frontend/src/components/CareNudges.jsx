const NUDGES = [
  {
    id: 1,
    emoji: '🎓',
    title: '📝 Exam Season Blessings',
    description:
      'Children have exams coming up. Record a blessing or words of encouragement for them.',
    category: 'Blessings',
    prompt: '',
  },
  {
    id: 2,
    emoji: '👩‍🍳',
    title: '🍛 Weekend Recipe Share',
    description:
      'Share that special dish recipe the grandchildren keep asking about!',
    category: 'Recipes',
    prompt: '',
  },
  {
    id: 3,
    emoji: '🏡',
    title: '💙 Weekly Family Check-in',
    description:
      'How are you feeling this week? Share your day, health, or just say hello.',
    category: 'Check-ins',
    prompt: '',
  },
  {
    id: 4,
    emoji: '🌅',
    title: '📖 Childhood Story Time',
    description:
      "Share a story from your childhood that your grandchildren haven't heard yet.",
    category: 'Life Stories',
    prompt: '',
  },
  {
    id: 5,
    emoji: '🪔',
    title: '🎉 Festival Memories',
    description:
      'Diwali, Sankranti, Eid, or Christmas — how did you celebrate growing up?',
    category: 'Life Stories',
    prompt: '',
  },
  {
    id: 6,
    emoji: '🙏',
    title: '🤲 Morning Prayer & Wisdom',
    description:
      'Share your morning prayer, a shloka, or words of wisdom to start the day.',
    category: 'Blessings',
    prompt: '',
  },
];

export default function CareNudges({ onSelect }) {
  return (
    <div className="care-nudges">
      <h2>💛 Care &amp; Empathy Nudges</h2>
      <p className="section-desc">
        Gentle prompts to spark beautiful family conversations
      </p>

      <div className="nudge-grid">
        {NUDGES.map((n) => (
          <div key={n.id} className="nudge-card">
            <div className="nudge-emoji">{n.emoji}</div>
            <h3>{n.title}</h3>
            <p>{n.description}</p>
            <button className="nudge-btn" onClick={() => onSelect(n)}>
              🎙️ Record Now
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
