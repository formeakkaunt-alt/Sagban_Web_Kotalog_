import React, { useState, useMemo, useRef, useEffect, useDeferredValue } from 'react';
import ProductImageCard from './ProductImageCard';
import ImageViewer from './ImageViewer';
import { searchCatalogItems } from '../utils/productSearch';

const QUICK_SUGGESTIONS = [
  'Сосиски',
  'Докторская',
  'Сервелат',
  'Казы',
  'Бекон',
];

// Render results in small batches so large result sets never freeze the page
const BATCH_SIZE = 12;

export default function ProductSearchSection({ query, onQueryChange }) {
  const [brandFilter, setBrandFilter] = useState('all'); // 'all' | 'sagban' | 'salom'
  const [lightboxIndex, setLightboxIndex] = useState(null);
  const [visibleCount, setVisibleCount] = useState(BATCH_SIZE);
  const inputRef = useRef(null);
  const resultsTopRef = useRef(null);
  const loadMoreRef = useRef(null);

  // Typing stays instant; heavy result rendering happens at lower priority (no freezing)
  const deferredQuery = useDeferredValue(query);
  const isStale = query !== deferredQuery;
  const hasInput = query.trim().length > 0;

  const trimmedQuery = deferredQuery.trim();
  const isSearching = trimmedQuery.length > 0;

  const allResults = useMemo(() => {
    if (!isSearching) return [];
    return searchCatalogItems(trimmedQuery);
  }, [isSearching, trimmedQuery]);

  const sagbanCount = useMemo(
    () => allResults.filter((item) => item.brand === 'sagban').length,
    [allResults]
  );

  const salomCount = useMemo(
    () => allResults.filter((item) => item.brand === 'salom').length,
    [allResults]
  );

  const filteredResults = useMemo(() => {
    if (brandFilter === 'all') return allResults;
    return allResults.filter((item) => item.brand === brandFilter);
  }, [allResults, brandFilter]);

  // Reset active filter or lightbox safely if query changes
  useEffect(() => {
    setLightboxIndex(null);
    if (!isSearching) {
      setBrandFilter('all');
      return;
    }
    if (brandFilter === 'sagban' && sagbanCount === 0) setBrandFilter('all');
    if (brandFilter === 'salom' && salomCount === 0) setBrandFilter('all');
  }, [trimmedQuery, isSearching, brandFilter, sagbanCount, salomCount]);

  // Close lightbox index cleanly if filter switches while open
  useEffect(() => {
    setLightboxIndex(null);
  }, [brandFilter]);

  // Start each new search / filter with a light first batch
  useEffect(() => {
    setVisibleCount(BATCH_SIZE);
  }, [trimmedQuery, brandFilter]);

  const hasMore = visibleCount < filteredResults.length;

  // Automatically load the next batch as the user scrolls near the end
  useEffect(() => {
    if (!hasMore) return undefined;
    const node = loadMoreRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') return undefined;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisibleCount((prev) => prev + BATCH_SIZE);
        }
      },
      { rootMargin: '600px 0px' }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [hasMore, visibleCount, filteredResults.length]);

  const visibleResults = useMemo(
    () => filteredResults.slice(0, visibleCount),
    [filteredResults, visibleCount]
  );

  const handleClear = () => {
    onQueryChange('');
    setBrandFilter('all');
    setLightboxIndex(null);
    inputRef.current?.focus();
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!isSearching) {
      inputRef.current?.focus();
      return;
    }
    inputRef.current?.blur();
    resultsTopRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Escape' && lightboxIndex === null && isSearching) {
      e.stopPropagation();
      handleClear();
    }
  };

  const filterTabs = [
    { id: 'all', label: 'Все', count: allResults.length },
    { id: 'sagban', label: 'SAGBAN', count: sagbanCount },
    { id: 'salom', label: 'SALOM', count: salomCount },
  ];

  return (
    <section
      aria-label="Поиск продукции"
      className="w-full max-w-6xl mx-auto mt-7 sm:mt-9 flex flex-col items-center"
    >
      {/* Champagne-Gold Framed Luxury Search Capsule */}
      <form
        onSubmit={handleSubmit}
        role="search"
        className="w-full max-w-2xl"
      >
        <div className="relative flex items-center gap-1.5 sm:gap-2 pl-4 sm:pl-5 pr-1.5 sm:pr-2 py-1.5 sm:py-2 rounded-full bg-white border-[1.5px] border-[#AA986B]/80 focus-within:border-[#AA986B] focus-within:ring-4 focus-within:ring-[#D9BC84]/25 shadow-premium transition-all duration-300">
          {/* Magnifier Icon */}
          <span className="flex-shrink-0 text-[#AA986B]" aria-hidden="true">
            <svg
              className="w-4 h-4 sm:w-5 sm:h-5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth="2"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z"
              />
            </svg>
          </span>

          {/* Text Input */}
          <input
            ref={inputRef}
            type="text"
            inputMode="search"
            enterKeyHint="search"
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Поиск продукции (Сосиски, Сервелат, 400 г)..."
            aria-label="Поиск по каталогу продукции"
            className="flex-1 min-w-0 bg-transparent text-sm sm:text-base font-medium text-ink-900 placeholder:text-ink-500/70 focus:outline-none py-1.5"
          />

          {/* Live Count & Clear Button when Searching */}
          {hasInput && (
            <div className="flex items-center gap-1.5 sm:gap-2 flex-shrink-0">
              <span className="hidden xs:inline-block sm:inline-block text-xs font-bold text-[#AA986B] font-mono tracking-wide px-1">
                {filteredResults.length} та
              </span>
              <button
                type="button"
                onClick={handleClear}
                aria-label="Қидирувни тозалаш"
                className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-cream-100 hover:bg-burgundy-800 text-burgundy-900 hover:text-cream-50 border border-cream-300 flex items-center justify-center text-xs font-bold transition-colors duration-200 cursor-pointer focus:outline-none"
              >
                ✕
              </button>
            </div>
          )}

          {/* Luxury Search Submit Button («Поиск») */}
          <button
            type="submit"
            aria-label="Поиск"
            className="flex-shrink-0 inline-flex items-center gap-1.5 px-4 sm:px-5 py-2 sm:py-2.5 rounded-full bg-gradient-to-br from-burgundy-800 to-burgundy-950 hover:from-burgundy-700 hover:to-burgundy-900 text-cream-50 text-[11px] sm:text-xs font-semibold tracking-wider uppercase shadow-sm hover:shadow-md transition-all duration-300 ease-luxury cursor-pointer focus:outline-none active:scale-95"
          >
            <span>Поиск</span>
          </button>
        </div>
      </form>

      {/* Active Search Showcase Panel */}
      {isSearching && (
        <div
          ref={resultsTopRef}
          className={`w-full mt-6 sm:mt-8 animate-fade-in scroll-mt-24 transition-opacity duration-150 ${isStale ? 'opacity-60' : 'opacity-100'}`}
        >
          {/* Luxury Brand Filter Pills + Eyebrow Label */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-4">
            <div className="flex flex-wrap items-center gap-2 sm:gap-2.5" role="tablist" aria-label="Бренд бўйича фильтр">
              {filterTabs.map((tab) => {
                const isActive = brandFilter === tab.id;
                const isDisabled = tab.id !== 'all' && tab.count === 0;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    disabled={isDisabled}
                    onClick={() => setBrandFilter(tab.id)}
                    className={`px-4 sm:px-5 py-1.5 sm:py-2 rounded-full text-xs sm:text-[13px] font-bold tracking-wide border transition-all duration-200 cursor-pointer focus:outline-none ${
                      isActive
                        ? 'bg-burgundy-800 text-white border-burgundy-800 shadow-sm'
                        : isDisabled
                        ? 'bg-white/50 text-ink-500/45 border-cream-200 cursor-not-allowed'
                        : 'bg-white text-burgundy-900 border-[#D9BC84] hover:border-[#AA986B] hover:bg-cream-50'
                    }`}
                  >
                    {tab.label} ({tab.count})
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2 text-[10px] sm:text-[11px] font-bold tracking-[0.22em] uppercase text-[#AA986B]">
              <span>РЕЗУЛЬТАТЫ ПОИСКА</span>
              <span aria-hidden="true">·</span>
              <span>ПОДБОРКА</span>
            </div>
          </div>

          {/* Delicate Champagne-Gold Hairline Divider */}
          <div
            aria-hidden="true"
            className="w-full h-[1px] bg-gradient-to-r from-[#D9BC84]/25 via-[#AA986B]/70 to-[#D9BC84]/25 my-4 sm:my-6"
          />

          {/* Search Grid or Empty State */}
          {filteredResults.length > 0 ? (
            <>
              <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-6 lg:gap-7">
                {visibleResults.map((item, idx) => (
                  <ProductImageCard
                    key={item._key}
                    item={item}
                    index={idx}
                    premiumFrame={true}
                    badge={{ label: item.badgeLabel, variant: item.brand }}
                    onClick={() => setLightboxIndex(idx)}
                  />
                ))}
              </div>

              {/* Invisible scroll sentinel + fallback button for loading the next batch */}
              {hasMore && (
                <div ref={loadMoreRef} className="flex justify-center mt-6 sm:mt-8">
                  <button
                    type="button"
                    onClick={() => setVisibleCount((prev) => prev + BATCH_SIZE)}
                    className="px-5 py-2 rounded-full bg-white border border-[#D9BC84] text-burgundy-900 text-xs font-semibold tracking-wider hover:bg-cream-50 hover:border-[#AA986B] transition-colors cursor-pointer"
                  >
                    Яна кўрсатиш ({filteredResults.length - visibleCount})
                  </button>
                </div>
              )}
            </>
          ) : (
            <div className="bg-white/95 border border-[#D9BC84]/70 rounded-2xl sm:rounded-3xl p-7 sm:p-12 shadow-premium max-w-xl mx-auto mt-4 text-center animate-fade-in">
              <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-cream-50 border border-[#D9BC84] text-[#AA986B] flex items-center justify-center mx-auto mb-4">
                <svg className="w-7 h-7 sm:w-8 sm:h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.6">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
                </svg>
              </div>
              <h3 className="font-serif text-lg sm:text-2xl font-bold text-burgundy-950 mb-2">
                «{trimmedQuery}» бўйича маҳсулот топилмади
              </h3>
              <p className="text-xs sm:text-sm text-ink-500 mb-5">
                Бошқача сўз билан ёзиб кўринг ёки қуйидаги машҳур сўровлардан бирини танланг:
              </p>

              <div className="flex flex-wrap items-center justify-center gap-2 mb-6">
                {QUICK_SUGGESTIONS.map((term) => (
                  <button
                    key={term}
                    type="button"
                    onClick={() => onQueryChange(term)}
                    className="px-3.5 py-1.5 rounded-full bg-cream-50 hover:bg-burgundy-800 text-burgundy-900 hover:text-white border border-[#D9BC84] text-xs font-semibold transition-colors duration-200 cursor-pointer"
                  >
                    {term}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={handleClear}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-burgundy-800 hover:bg-burgundy-900 text-cream-50 text-xs font-semibold tracking-wider uppercase transition-colors cursor-pointer"
              >
                Қидирувни тозалаш
              </button>
            </div>
          )}

          {/* Light Frosted Cream Lightbox for Search Results */}
          {lightboxIndex !== null && filteredResults[lightboxIndex] && (
            <ImageViewer
              items={filteredResults}
              currentIndex={lightboxIndex}
              onClose={() => setLightboxIndex(null)}
              onPrev={() =>
                setLightboxIndex((prev) =>
                  prev > 0 ? prev - 1 : filteredResults.length - 1
                )
              }
              onNext={() =>
                setLightboxIndex((prev) =>
                  prev < filteredResults.length - 1 ? prev + 1 : 0
                )
              }
              onSelectIndex={(idx) => setLightboxIndex(idx)}
            />
          )}
        </div>
      )}
    </section>
  );
}
