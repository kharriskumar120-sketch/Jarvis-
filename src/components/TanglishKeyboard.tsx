import React, { useMemo, useState } from 'react';
import { Delete, CornerDownLeft, ArrowBigUp, X, Keyboard } from 'lucide-react';

interface Props {
  currentInput: string;
  onInsertText: (text: string) => void;
  onReplaceCurrentWord: (word: string) => void;
  onBackspace: () => void;
  onSubmit: () => void;
  onClose: () => void;
}

const TANGLISH_DICTIONARY: string[] = [
  'vanakkam',
  'enna',
  'enga',
  'epdi',
  'ethu',
  'ellam',
  'eruku',
  'iruku',
  'irukinga',
  'illai',
  'illa',
  'sollu',
  'sollunga',
  'venum',
  'vendam',
  'vaanga',
  'ponga',
  'pogalam',
  'pogum',
  'vazhi',
  'pakkathula',
  'neram',
  'naan',
  'neenga',
  'nalla',
  'nanri',
  'romba',
  'konjam',
  'seekiram',
  'ippo',
  'inniku',
  'naalaiku',
  'nethu',
  'kaalai',
  'maalai',
  'iravu',
  'saapadu',
  'tiffin',
  'hotel',
  'unavagam',
  'kovil',
  'bus',
  'train',
  'station',
  'airport',
  'Chennai',
  'Madurai',
  'Coimbatore',
  'Trichy',
  'Marina',
  'T. Nagar',
  'Velachery',
  'Anna Nagar',
  'thanni',
  'kaasu',
  'veedu',
  'office',
  'velai',
  'padam',
  'paatu',
  'seithi',
  'mazhai',
  'veyil',
  'kadal',
  'malai',
  'aama',
  'sari',
  'ok',
  'super',
  'thevai',
  'theriyuma',
  'theriyala',
  'puriyala',
  'purinjidhu',
  'pannu',
  'pannunga',
  'kudu',
  'kudunga',
  'paaru',
  'paarunga',
  'kelu',
  'kelunga',
  'pesu',
  'pesunga',
  'help',
  'please',
  'thank you',
  'evlo',
  'ethana',
  'yaaru',
  'ethuku',
  'eppadi',
  'inge',
  'ange',
  'mela',
  'keela',
  'ulley',
  'veliya',
  'munnadi',
  'pinnadi',
  'kooda',
  'mattum',
  'aprom',
  'appo',
  'ippo',
  'idhu',
  'adhu',
  'unga',
  'enga',
  'namma',
  'avanga',
  'thambi',
  'anna',
  'akka',
  'amma',
  'appa',
  'nanba',
  'machan',
];

const QUICK_STARTERS = [
  'vanakkam',
  'enna',
  'enga iruku',
  'vazhi sollu',
  'epdi iruku',
  'pakkathula',
  'nanri',
  'sollunga',
];

const LETTER_ROWS = [
  ['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p'],
  ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l'],
  ['z', 'x', 'c', 'v', 'b', 'n', 'm'],
];

const SYMBOL_ROWS = [
  ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'],
  ['@', '#', '-', '_', '/', ':', ';', '(', ')'],
  ['!', '?', ',', '.', "'", '"', '&'],
];

export const TanglishKeyboard: React.FC<Props> = ({
  currentInput,
  onInsertText,
  onReplaceCurrentWord,
  onBackspace,
  onSubmit,
  onClose,
}) => {
  const [shift, setShift] = useState(false);
  const [symbols, setSymbols] = useState(false);

  const suggestions = useMemo(() => {
    const match = currentInput.match(/([a-zA-Z0-9.']+)$/);
    const prefix = match ? match[1].toLowerCase() : '';
    if (!prefix) {
      return QUICK_STARTERS;
    }
    const startsWith = TANGLISH_DICTIONARY.filter((w) =>
      w.toLowerCase().startsWith(prefix)
    );
    const contains = TANGLISH_DICTIONARY.filter(
      (w) =>
        !w.toLowerCase().startsWith(prefix) &&
        w.toLowerCase().includes(prefix)
    );
    const merged = [...startsWith, ...contains];
    return merged.length > 0 ? merged.slice(0, 8) : QUICK_STARTERS;
  }, [currentInput]);

  const activeRows = symbols ? SYMBOL_ROWS : LETTER_ROWS;

  const handleKeyTap = (key: string) => {
    const out = !symbols && shift ? key.toUpperCase() : key;
    onInsertText(out);
    if (shift) setShift(false);
  };

  return (
    <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2 sm:p-2.5 shadow-lg select-none">
      {/* Header + Live Tanglish Word Suggestions */}
      <div className="flex items-center gap-2 pb-2 mb-1.5 border-b border-[var(--border-subtle)]/70">
        <div className="inline-flex items-center gap-1.5 px-2 py-1 rounded-full bg-[var(--accent-soft)] text-[var(--accent)] text-[11px] font-semibold shrink-0">
          <Keyboard className="w-3 h-3" />
          <span>Tanglish</span>
        </div>

        <div className="flex-1 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {suggestions.map((word) => (
            <button
              key={word}
              type="button"
              onClick={() => onReplaceCurrentWord(word)}
              className="px-2.5 py-1 rounded-full bg-[var(--bg-app)] hover:bg-[var(--bg-surface-2)] border border-[var(--border-subtle)] text-xs font-medium text-[var(--text-primary)] whitespace-nowrap shrink-0 cursor-pointer transition-colors"
            >
              {word}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close Tanglish keyboard"
          className="w-6 h-6 rounded-full text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-2)] inline-flex items-center justify-center shrink-0 cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Clean Pure Tanglish QWERTY Keys */}
      <div className="space-y-1.5">
        {/* Row 1 */}
        <div className="grid grid-cols-10 gap-1">
          {activeRows[0].map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => handleKeyTap(key)}
              className="h-9 rounded-lg bg-[var(--bg-app)] hover:bg-[var(--bg-surface-2)] active:scale-95 border border-[var(--border-subtle)] text-sm font-medium text-[var(--text-primary)] cursor-pointer transition-transform"
            >
              {!symbols && shift ? key.toUpperCase() : key}
            </button>
          ))}
        </div>

        {/* Row 2 */}
        <div className="grid grid-cols-9 gap-1 px-2 sm:px-4">
          {activeRows[1].map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => handleKeyTap(key)}
              className="h-9 rounded-lg bg-[var(--bg-app)] hover:bg-[var(--bg-surface-2)] active:scale-95 border border-[var(--border-subtle)] text-sm font-medium text-[var(--text-primary)] cursor-pointer transition-transform"
            >
              {!symbols && shift ? key.toUpperCase() : key}
            </button>
          ))}
        </div>

        {/* Row 3: Shift + Letters + Backspace */}
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setShift((s) => !s)}
            disabled={symbols}
            aria-label="Shift"
            className={`w-11 h-9 rounded-lg border text-xs font-medium inline-flex items-center justify-center shrink-0 cursor-pointer transition-colors disabled:opacity-40 ${
              shift
                ? 'bg-[var(--accent)] border-[var(--accent)] text-[var(--accent-fg)]'
                : 'bg-[var(--bg-surface-2)] border-[var(--border-subtle)] text-[var(--text-primary)]'
            }`}
          >
            <ArrowBigUp className="w-4 h-4" />
          </button>

          <div className="flex-1 grid grid-cols-7 gap-1">
            {activeRows[2].map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => handleKeyTap(key)}
                className="h-9 rounded-lg bg-[var(--bg-app)] hover:bg-[var(--bg-surface-2)] active:scale-95 border border-[var(--border-subtle)] text-sm font-medium text-[var(--text-primary)] cursor-pointer transition-transform"
              >
                {!symbols && shift ? key.toUpperCase() : key}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={onBackspace}
            aria-label="Backspace"
            className="w-11 h-9 rounded-lg bg-[var(--bg-surface-2)] hover:opacity-85 border border-[var(--border-subtle)] text-[var(--text-primary)] inline-flex items-center justify-center shrink-0 cursor-pointer"
          >
            <Delete className="w-4 h-4" />
          </button>
        </div>

        {/* Row 4: Symbols + Space + Punctuation + Send */}
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setSymbols((s) => !s)}
            className="w-14 h-9 rounded-lg bg-[var(--bg-surface-2)] border border-[var(--border-subtle)] text-xs font-semibold text-[var(--text-primary)] shrink-0 cursor-pointer"
          >
            {symbols ? 'ABC' : '?123'}
          </button>

          <button
            type="button"
            onClick={() => onInsertText(', ')}
            className="w-9 h-9 rounded-lg bg-[var(--bg-app)] border border-[var(--border-subtle)] text-sm font-medium text-[var(--text-primary)] shrink-0 cursor-pointer"
          >
            ,
          </button>

          <button
            type="button"
            onClick={() => onInsertText(' ')}
            className="flex-1 h-9 rounded-lg bg-[var(--bg-app)] hover:bg-[var(--bg-surface-2)] border border-[var(--border-subtle)] text-xs font-medium text-[var(--text-secondary)] cursor-pointer"
          >
            Tanglish Space
          </button>

          <button
            type="button"
            onClick={() => onInsertText('?')}
            className="w-9 h-9 rounded-lg bg-[var(--bg-app)] border border-[var(--border-subtle)] text-sm font-medium text-[var(--text-primary)] shrink-0 cursor-pointer"
          >
            ?
          </button>

          <button
            type="button"
            onClick={onSubmit}
            aria-label="Send"
            className="w-14 h-9 rounded-lg bg-[var(--accent)] text-[var(--accent-fg)] inline-flex items-center justify-center shrink-0 cursor-pointer hover:opacity-90"
          >
            <CornerDownLeft className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
