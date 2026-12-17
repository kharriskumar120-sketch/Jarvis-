import React, { useRef, useState } from 'react';
import {
  Search,
  Plus,
  Paperclip,
  Loader2,
  X,
  Sparkles,
  FileText,
} from 'lucide-react';
import type { MatchCorpusItem, MatchResultItem } from '../types';
import type { Translations, UiLanguage } from '../i18n';

const INITIAL_CORPUS: MatchCorpusItem[] = [
  {
    id: 'tamil-hospitality',
    title: 'Tamil Hospitality & Travel Phrases',
    category: 'Bilingual Phrasebook',
    content:
      'Vanakkam (வணக்கம்) - Hello. Saapadu nalla irukku (சாப்பாடு நல்லா இருக்கு) - The food is delicious. Indha idathukku vazhi enna? (இந்த இடத்துக்கு வழி என்ன?) - What is the way to this place?',
  },
  {
    id: 'chennai-itinerary',
    title: 'Chennai Cultural & Coastal Trail',
    category: 'Travel Guide',
    content:
      'Start at Kapaleeshwarar Temple in Mylapore, walk along Marina Beach at sunrise, visit DakshinaChitra along East Coast Road, and enjoy filter coffee and Pongal in T. Nagar.',
  },
  {
    id: 'madurai-temple',
    title: 'மதுரை மீனாட்சி அம்மன் கோவில் வழிகாட்டி',
    category: 'தமிழ் பயணக் குறிப்பு',
    content:
      'மதுரை நகரின் மையப்பகுதியில் அமைந்துள்ள மீனாட்சி சுந்தரேசுவரர் கோவில் நான்கு திசைகளிலும் உயர்ந்த கோபுரங்களைக் கொண்டது. காலை 5 மணி முதல் மதியம் 12:30 மணி வரை மற்றும் மாலை 4 மணி முதல் இரவு 9:30 மணி வரை தரிசனம் செய்யலாம்.',
  },
  {
    id: 'workspace-etiquette',
    title: 'Executive Briefing & Calendar Sync',
    category: 'Productivity',
    content:
      'Summarize unread priority emails from Gmail, verify free slots on Google Calendar, generate a Google Meet room, and log follow-up action items into Google Tasks.',
  },
  {
    id: 'south-indian-cuisine',
    title: 'Traditional Tamil Nadu Cuisine Index',
    category: 'Culinary Notes',
    content:
      'Chettinad masala, Madurai Jigarthanda, Kumbakonam degree filter coffee, crispy masala dosa with coconut chutney, and banana-leaf Sadya meals.',
  },
];

export const SmartMatch: React.FC<{
  t: Translations['match'];
  uiLanguage: UiLanguage;
  onSendToChat: (prompt: string) => void;
}> = ({ t, onSendToChat }) => {
  const [corpus, setCorpus] = useState<MatchCorpusItem[]>(INITIAL_CORPUS);
  const [queryText, setQueryText] = useState('');
  const [queryMedia, setQueryMedia] = useState<{
    data: string;
    mimeType: string;
    name: string;
  } | null>(null);
  const [results, setResults] = useState<MatchResultItem[] | null>(null);
  const [isMatching, setIsMatching] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Add item form
  const [newTitle, setNewTitle] = useState('');
  const [newCategory, setNewCategory] = useState('Custom Note');
  const [newContent, setNewContent] = useState('');

  const fileRef = useRef<HTMLInputElement>(null);

  const handleMediaUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const res = reader.result as string;
      const base64 = res.split(',')[1] || '';
      setQueryMedia({
        data: base64,
        mimeType: file.type || 'application/octet-stream',
        name: file.name,
      });
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleRunMatch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!queryText.trim() && !queryMedia) return;
    setIsMatching(true);
    setError(null);
    try {
      const res = await fetch('/api/embeddings/match', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          queryText: queryText.trim(),
          queryMedia: queryMedia
            ? { data: queryMedia.data, mimeType: queryMedia.mimeType }
            : null,
          items: corpus,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Semantic match failed.');
      }
      setResults(data.results || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Matching failed.');
    } finally {
      setIsMatching(false);
    }
  };

  const handleAddItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newContent.trim()) return;
    const item: MatchCorpusItem = {
      id: `custom-${Date.now()}`,
      title: newTitle.trim(),
      category: newCategory.trim() || 'Custom Note',
      content: newContent.trim(),
    };
    setCorpus((prev) => [item, ...prev]);
    setNewTitle('');
    setNewContent('');
  };

  const displayList: Array<MatchCorpusItem & { score?: number }> =
    results ?? corpus;

  return (
    <div className="h-full overflow-y-auto bg-[var(--bg-app)] text-[var(--text-primary)] p-4 sm:p-6">
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[var(--border-subtle)] pb-4">
          <div>
            <h2 className="text-lg font-semibold text-[var(--text-primary)]">{t.title}</h2>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">{t.subtitle}</p>
          </div>
          <div className="text-xs text-[var(--text-secondary)] font-mono-tabular">
            {corpus.length} {t.indexedItems}
          </div>
        </div>

        {/* Search Bar */}
        <form onSubmit={handleRunMatch} className="space-y-2">
          <div className="flex flex-col sm:flex-row gap-2">
            <div className="flex-1 flex items-center border border-[var(--border-subtle)] rounded-full px-4 py-2 bg-[var(--bg-surface)] focus-within:border-[var(--accent)]">
              <Search className="w-4 h-4 text-[var(--text-secondary)] mr-2 shrink-0" />
              <input
                type="text"
                value={queryText}
                onChange={(e) => setQueryText(e.target.value)}
                placeholder={t.placeholder}
                className="flex-1 text-sm bg-transparent text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/70 focus:outline-none"
              />
              <input
                ref={fileRef}
                type="file"
                accept="image/*,audio/*"
                onChange={handleMediaUpload}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                title="Match using an image or audio clip"
                className="p-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)] rounded-full hover:bg-[var(--bg-surface-2)] cursor-pointer"
              >
                <Paperclip className="w-4 h-4" />
              </button>
            </div>
            <button
              type="submit"
              disabled={isMatching || (!queryText.trim() && !queryMedia)}
              className="px-5 py-2.5 rounded-full bg-[var(--accent)] text-[var(--accent-fg)] disabled:opacity-40 text-xs font-medium inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isMatching ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>{t.ranking}</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{t.computeMatch}</span>
                </>
              )}
            </button>
          </div>

          {queryMedia && (
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs text-[var(--text-primary)]">
              <span>{queryMedia.name}</span>
              <button
                type="button"
                onClick={() => setQueryMedia(null)}
                className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </form>

        {error && (
          <div className="p-3 rounded-2xl bg-rose-500/15 border border-rose-500/30 text-xs text-rose-300">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Ranked Results */}
          <div className="lg:col-span-2 space-y-3">
            <div className="flex items-center justify-between text-xs font-semibold text-[var(--text-secondary)]">
              <span>{results ? t.rankedResults : t.knowledgeLibrary}</span>
              {results && (
                <button
                  type="button"
                  onClick={() => {
                    setResults(null);
                    setQueryText('');
                    setQueryMedia(null);
                  }}
                  className="text-[var(--accent)] hover:underline font-medium cursor-pointer"
                >
                  {t.resetRanking}
                </button>
              )}
            </div>

            <div className="divide-y divide-[var(--border-subtle)] border border-[var(--border-subtle)] rounded-3xl overflow-hidden bg-[var(--bg-surface)]">
              {displayList.map((item) => (
                <div key={item.id} className="p-4 hover:bg-[var(--bg-surface-2)]/70 transition-colors">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <div className="text-xs text-[var(--text-secondary)]">
                        {item.category}
                      </div>
                      <h3 className="text-sm font-semibold text-[var(--text-primary)] mt-0.5">
                        {item.title}
                      </h3>
                    </div>
                    {typeof item.score === 'number' && (
                      <div className="text-right shrink-0">
                        <div className="text-sm font-semibold font-mono-tabular text-[var(--accent)]">
                          {(item.score * 100).toFixed(1)}%
                        </div>
                        <div className="text-[11px] text-[var(--text-secondary)]">
                          {t.cosineMatch}
                        </div>
                      </div>
                    )}
                  </div>
                  <p className="mt-2 text-xs text-[var(--text-secondary)] leading-relaxed">
                    {item.content}
                  </p>
                  <div className="mt-3">
                    <button
                      type="button"
                      onClick={() =>
                        onSendToChat(
                          `Expand on this note in detail and verify current details: "${item.title} — ${item.content}"`
                        )
                      }
                      className="text-xs font-medium text-[var(--accent)] hover:underline inline-flex items-center gap-1 cursor-pointer"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      <span>{t.askAboutThis}</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Add Entry Form */}
          <form
            onSubmit={handleAddItem}
            className="p-5 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] space-y-3 h-fit"
          >
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">
              {t.addEntryTitle}
            </h3>
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                {t.entryTitleLabel}
              </label>
              <input
                type="text"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="Coimbatore Trip Plan"
                className="w-full px-3.5 py-2 text-xs border border-[var(--border-subtle)] rounded-xl bg-[var(--bg-app)] text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                {t.entryCategoryLabel}
              </label>
              <input
                type="text"
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value)}
                placeholder="Custom Note"
                className="w-full px-3.5 py-2 text-xs border border-[var(--border-subtle)] rounded-xl bg-[var(--bg-app)] text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                {t.entryContentLabel}
              </label>
              <textarea
                rows={4}
                value={newContent}
                onChange={(e) => setNewContent(e.target.value)}
                placeholder={t.entryContentLabel}
                className="w-full px-3.5 py-2 text-xs border border-[var(--border-subtle)] rounded-xl bg-[var(--bg-app)] text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)] resize-none"
              />
            </div>
            <button
              type="submit"
              disabled={!newTitle.trim() || !newContent.trim()}
              className="w-full py-2.5 px-4 rounded-full bg-[var(--accent)] text-[var(--accent-fg)] disabled:opacity-40 text-xs font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{t.addToIndex}</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
