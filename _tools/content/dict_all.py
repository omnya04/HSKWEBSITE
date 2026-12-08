# -*- coding: utf-8 -*-
# One dictionary for the whole course: word -> {py, ar, en, lv}
# lv = the first HSK level (1-3) whose book teaches the word. Lesson-only glosses (names, phrases) are
# kept apart in EXTRA so the story checker can allow them without counting them as syllabus words.
import sys
sys.path.insert(0, '/home/claude/gen'); sys.path.insert(0, '/home/claude/gen3')
from vocab import RAW as RAW1
from vocab_en import EN as EN1, TOKENS_EN
import vocab2, vocab3
from lessons_data import D as D1
import lessons2_data as M2
import lessons3_data as M3

WORDS = {}
for line in RAW1.strip().splitlines():
    w, py, ls, ar, typ = line.split('|')[:5]
    WORDS.setdefault(w, {'py': py, 'ar': ar, 'en': EN1.get(w, ''), 'lv': 1})
for lv, mod in ((2, vocab2), (3, vocab3)):
    for n, rows in sorted(mod.by_lesson().items()):
        for w, py, ar, typ, en, star in rows:
            WORDS.setdefault(w, {'py': py, 'ar': ar, 'en': en, 'lv': lv})

EXTRA = {}
for lv, D, DEN in ((1, D1, TOKENS_EN), (2, M2.D, M2.D_EN), (3, M3.D, M3.D_EN)):
    for w, (py, ar) in D.items():
        if w not in WORDS and w not in EXTRA:
            EXTRA[w] = {'py': py, 'ar': ar, 'en': DEN.get(w, TOKENS_EN.get(w, '')), 'lv': lv}

def level_of(w):
    if w in WORDS: return WORDS[w]['lv']
    if w in EXTRA: return EXTRA[w]['lv']
    return None

if __name__ == '__main__':
    from collections import Counter
    print(len(WORDS), Counter(v['lv'] for v in WORDS.values()), len(EXTRA))
    print([w for w, v in WORDS.items() if not v['en']][:20])
