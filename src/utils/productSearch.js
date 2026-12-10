import { CATEGORIES, PRODUCTS_DATA, SALOM_PRODUCTS, getProductInfo } from '../data/catalogData.js';

const CYRILLIC_TO_LATIN_MAP = {
  а: 'a',
  б: 'b',
  в: 'v',
  г: 'g',
  д: 'd',
  е: 'e',
  ё: 'yo',
  ж: 'zh',
  з: 'z',
  и: 'i',
  й: 'y',
  к: 'k',
  л: 'l',
  м: 'm',
  н: 'n',
  о: 'o',
  п: 'p',
  р: 'r',
  с: 's',
  т: 't',
  у: 'u',
  ф: 'f',
  х: 'kh',
  ц: 'ts',
  ч: 'ch',
  ш: 'sh',
  щ: 'shch',
  ъ: '',
  ы: 'y',
  ь: '',
  э: 'e',
  ю: 'yu',
  я: 'ya',
  ў: 'u',
  қ: 'k',
  ғ: 'g',
  ҳ: 'kh',
};

const CATEGORY_META_MAP = CATEGORIES.reduce((acc, cat) => {
  acc[cat.slug] = cat;
  return acc;
}, {});

const SHORT_CATEGORY_LABELS = {
  'varenaya-kolbasa': 'Варёная',
  'sosiski-sardelki': 'Сосиски',
  'kopchenaya-kolbasa': 'Копчёная',
  'myasnye-delikatesy': 'Деликатесы',
  narezki: 'Нарезки',
};

/**
 * Normalizes Cyrillic and Latin text into a unified comparable form
 * so queries work seamlessly regardless of script.
 */
export function normalizeSearchText(input) {
  if (!input) return '';
  const lower = String(input)
    .toLowerCase()
    .replace(/[«»"'`’.,/\\()·–—-]/g, ' ')
    .trim();

  let transliterated = '';
  for (let i = 0; i < lower.length; i += 1) {
    const ch = lower[i];
    transliterated += Object.prototype.hasOwnProperty.call(CYRILLIC_TO_LATIN_MAP, ch)
      ? CYRILLIC_TO_LATIN_MAP[ch]
      : ch;
  }

  return transliterated
    .replace(/ph/g, 'f')
    .replace(/q/g, 'k')
    .replace(/x/g, 'kh')
    .replace(/h/g, 'kh')
    .replace(/j/g, 'zh')
    .replace(/c([eiy])/g, 's$1')
    .replace(/c/g, 'k')
    .replace(/w/g, 'v')
    .replace(/shch/g, 'sh')
    .replace(/iy|yy|yi|ij/g, 'i')
    .replace(/y(?![aeou])/g, 'i')
    .replace(/kh/g, 'h')
    .replace(/yo|jo/g, 'o')
    .replace(/\s+/g, ' ')
    .trim();
}

function phoneticCanonical(word) {
  return word
    .replace(/z/g, 's')
    .replace(/(.)\1+/g, '$1');
}

function editDistance(a, b) {
  const m = a.length;
  const n = b.length;
  if (Math.abs(m - n) > 3) return Math.abs(m - n);
  const dp = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i += 1) {
    let prev = dp[0];
    dp[0] = i;
    for (let j = 1; j <= n; j += 1) {
      const temp = dp[j];
      if (a[i - 1] === b[j - 1]) {
        dp[j] = prev;
      } else {
        dp[j] = 1 + Math.min(prev, dp[j], dp[j - 1]);
      }
      prev = temp;
    }
  }
  return dp[n];
}

function tokenMatchesFuzzy(queryToken, titleTokens) {
  if (!queryToken || queryToken.length < 5) return false;
  const qCanon = phoneticCanonical(queryToken);
  const maxDist = queryToken.length >= 7 ? 2 : 1;

  return titleTokens.some((tTok) => {
    if (!tTok || tTok.length < 4) return false;
    const tCanon = phoneticCanonical(tTok);
    if (qCanon[0] !== tCanon[0]) return false;
    return editDistance(qCanon, tCanon) <= maxDist;
  });
}

function buildWeightVariants(weight) {
  const norm = normalizeSearchText(weight);
  const variants = [norm];
  // Allow "400 g" / "400" queries to match "~0,4 kg" weight formatting
  const kgMatch = String(weight || '').matchAll(/(\d+)[,.](\d+)\s*к?г/gi);
  for (const m of kgMatch) {
    const decimal = parseFloat(`${m[1]}.${m[2]}`);
    if (!Number.isNaN(decimal) && decimal > 0) {
      const grams = Math.round(decimal * 1000);
      variants.push(`${grams} g`, `${grams} kg`);
    }
  }
  return variants.join(' ');
}

function buildSearchEntry(item, brand, categorySlug, sortOrder) {
  const { title, weight } = getProductInfo(item);
  const category = CATEGORY_META_MAP[categorySlug];
  const categoryTitle = category ? category.title : '';
  const shortCat = SHORT_CATEGORY_LABELS[categorySlug] || categoryTitle;
  const brandLabel = brand === 'salom' ? 'SALOM' : 'SAGBAN';

  const titleRaw = (title || '').toLowerCase().trim();
  const titleNorm = normalizeSearchText(title);
  const titleWordsRaw = titleRaw
    .replace(/[«»"'`’.,/\\()·–—-]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);
  const titleWordsNorm = titleNorm.split(/\s+/).filter(Boolean);
  const weightNorm = buildWeightVariants(weight);

  return {
    ...item,
    // Unique, stable key for React lists (catalog ids are NOT unique across Sagban/Premiyum lists)
    _key: `${brand}:${item.image}`,
    brand,
    brandLabel,
    categorySlug,
    categoryTitle,
    badgeLabel: `${brandLabel} · ${shortCat}`,
    searchTitle: title,
    searchWeight: weight,
    _titleRaw: titleRaw,
    _titleNorm: titleNorm,
    _titleWordsRaw: titleWordsRaw,
    _titleWordsNorm: titleWordsNorm,
    _weightNorm: weightNorm,
    _sortOrder: sortOrder,
  };
}

let cachedCatalogItems = null;

/**
 * Builds and caches the deduplicated catalog search index across Sagban, Premiyum, and Salom.
 */
export function getSearchCatalogItems() {
  if (cachedCatalogItems) return cachedCatalogItems;

  const byImageKey = new Map();
  let order = 0;

  const upsert = (item, brand, categorySlug) => {
    if (!item || !item.image) return;
    const key = `${brand}:${item.image}`;
    const existing = byImageKey.get(key);
    if (existing) {
      if (!existing.details && item.details) {
        byImageKey.set(key, buildSearchEntry(item, brand, categorySlug, existing._sortOrder));
      }
      return;
    }
    byImageKey.set(key, buildSearchEntry(item, brand, categorySlug, order));
    order += 1;
  };

  for (const cat of CATEGORIES) {
    const sagbanItems = PRODUCTS_DATA.sagban?.[cat.slug] || [];
    const premiyumItems = PRODUCTS_DATA.premiyum?.[cat.slug] || [];
    const salomItems = SALOM_PRODUCTS?.[cat.slug] || [];

    sagbanItems.forEach((item) => upsert(item, 'sagban', cat.slug));
    premiyumItems.forEach((item) => upsert(item, 'sagban', cat.slug));
    salomItems.forEach((item) => upsert(item, 'salom', cat.slug));
  }

  // Every catalog entry (incl. size variants such as big/small "Рулет Нежный Red") is kept,
  // exactly as on the category pages. Each entry has its own unique `_key`, so React never
  // mixes up cards.
  cachedCatalogItems = Array.from(byImageKey.values());
  return cachedCatalogItems;
}

function startsWithWordSequence(titleWords, queryWords) {
  if (!queryWords.length || titleWords.length < queryWords.length) return false;
  for (let i = 0; i < queryWords.length; i += 1) {
    const q = queryWords[i];
    const t = titleWords[i];
    if (i === queryWords.length - 1) {
      if (!t.startsWith(q)) return false;
    } else if (t !== q) {
      return false;
    }
  }
  return true;
}

function tokenMatchesWordPrefix(qTok, titleWordsRaw, titleWordsNorm, rawTok) {
  return (
    titleWordsRaw.some((w) => w.startsWith(rawTok)) ||
    titleWordsNorm.some((w) => w.startsWith(qTok))
  );
}

/**
 * Searches products strictly by product title (with safe phonetic typo fallback
 * on title words, and optional weight filtering only when numeric queries are typed).
 */
export function searchCatalogItems(query) {
  const rawClean = String(query || '')
    .toLowerCase()
    .replace(/[«»"'`’.,/\\()·–—-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!rawClean) return [];

  const normQuery = normalizeSearchText(rawClean);
  const rawTokens = rawClean.split(' ').filter(Boolean);
  const normTokens = normQuery.split(' ').filter(Boolean);
  if (!rawTokens.length && !normTokens.length) return [];

  const allItems = getSearchCatalogItems();
  const hasDigits = /\d/.test(rawClean);
  const isSingleChar = rawClean.length === 1;
  const isMultiWord = rawTokens.length > 1;

  // 1. For multi-word queries (e.g. "сосиски с сыром"), prioritize titles starting with that exact phrase.
  if (isMultiWord) {
    const prefixPhraseMatches = allItems.filter(
      (entry) =>
        startsWithWordSequence(entry._titleWordsRaw, rawTokens) ||
        startsWithWordSequence(entry._titleWordsNorm, normTokens)
    );
    if (prefixPhraseMatches.length > 0) {
      return prefixPhraseMatches;
    }
  }

  // 2. Strict word-prefix matching on product TITLE only.
  const exactMatches = [];
  for (const entry of allItems) {
    if (isSingleChar) {
      if (
        entry._titleRaw.startsWith(rawClean) ||
        entry._titleNorm.startsWith(normQuery)
      ) {
        exactMatches.push({ entry, score: 100 });
      }
      continue;
    }

    const allInTitle = rawTokens.every((rawTok, idx) => {
      const qTok = normTokens[idx] || normalizeSearchText(rawTok);
      return tokenMatchesWordPrefix(qTok, entry._titleWordsRaw, entry._titleWordsNorm, rawTok);
    });

    if (allInTitle) {
      const startsTitle =
        startsWithWordSequence(entry._titleWordsRaw, rawTokens) ||
        startsWithWordSequence(entry._titleWordsNorm, normTokens);
      exactMatches.push({ entry, score: startsTitle ? 100 : 60 });
    }
  }

  if (exactMatches.length > 0) {
    exactMatches.sort((a, b) => b.score - a.score || a.entry._sortOrder - b.entry._sortOrder);
    return exactMatches.map((item) => item.entry);
  }

  // 3. If the user explicitly typed digits (e.g. "400 г", "100 г", "сосиски 400"), allow matching title + weight.
  if (hasDigits) {
    const weightMatches = [];
    for (const entry of allItems) {
      const matchedAll = rawTokens.every((rawTok, idx) => {
        const qTok = normTokens[idx] || normalizeSearchText(rawTok);
        if (tokenMatchesWordPrefix(qTok, entry._titleWordsRaw, entry._titleWordsNorm, rawTok)) {
          return true;
        }
        if (/\d/.test(rawTok) || rawTok === 'г' || rawTok === 'кг' || rawTok === 'g' || rawTok === 'kg') {
          return entry._weightNorm.split(' ').some((w) => w === qTok || w.startsWith(qTok));
        }
        return false;
      });
      if (matchedAll) weightMatches.push(entry);
    }
    if (weightMatches.length > 0) return weightMatches;
  }

  // 4. Controlled typo / spelling fallback strictly on individual TITLE words (e.g. "бресола" -> "Брезаола", "сосиска" -> "Сосиски").
  if (!isSingleChar) {
    const fuzzyMatches = [];
    for (const entry of allItems) {
      const matchedAll = rawTokens.every((rawTok, idx) => {
        const qTok = normTokens[idx] || normalizeSearchText(rawTok);
        return (
          tokenMatchesWordPrefix(qTok, entry._titleWordsRaw, entry._titleWordsNorm, rawTok) ||
          tokenMatchesFuzzy(qTok, entry._titleWordsNorm)
        );
      });
      if (matchedAll) fuzzyMatches.push(entry);
    }
    return fuzzyMatches;
  }

  return [];
}
