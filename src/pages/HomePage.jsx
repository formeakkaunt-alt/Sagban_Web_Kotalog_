import React, { useEffect } from 'react';
import CatalogSelector from '../components/CatalogSelector';
import CategoryGrid from '../components/CategoryGrid';
import ProductSearchSection from '../components/ProductSearchSection';
import { CATALOGS } from '../data/catalogData';
import { preloadImage } from '../utils/preload';

export default function HomePage({ 
  selectedCatalog, 
  setSelectedCatalog, 
  onSelectCategory,
  searchQuery = '',
  onSearchQueryChange,
}) {
  const currentCatalog = selectedCatalog ? CATALOGS[selectedCatalog] : null;
  const isSearching = searchQuery.trim().length > 0;

  // Warm the certificate image in background after hero paints so clicking it opens instantly
  useEffect(() => {
    const timer = setTimeout(() => preloadImage('/certificate.jpg'), 900);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="flex flex-col items-center justify-center min-h-[calc(100vh-280px)] py-10 sm:py-14">
      
      {/* Central Hero Intro */}
      <div className="text-center max-w-3xl mx-auto px-4 mb-8 sm:mb-10 animate-fade-in flex flex-col items-center">
        <img 
          src="/images/logo-sagban.png" 
          alt="SAGBAN" 
          fetchPriority="high"
          decoding="async"
          className="h-16 sm:h-20 lg:h-24 w-auto object-contain drop-shadow-sm mb-4 transition-transform duration-500 hover:scale-105"
        />
        <p className="text-xs sm:text-sm uppercase tracking-[0.3em] text-ink-500 font-medium">
          Официальный каталог мясной продукции
        </p>
      </div>

      {/* Main Catalog Selection & Premium Search */}
      <div className="w-full max-w-6xl px-4 flex flex-col items-center">
        <CatalogSelector
          selectedCatalog={selectedCatalog}
          onSelectCatalog={(catId) => {
            setSelectedCatalog(catId);
          }}
        />

        {/* Luxury Search Capsule & Dynamic Results */}
        <ProductSearchSection
          query={searchQuery}
          onQueryChange={onSearchQueryChange}
        />

        {/* Categories Displayed when search is idle */}
        {selectedCatalog && !isSearching && (
          <CategoryGrid
            activeCatalogName={currentCatalog?.name || ''}
            onSelectCategory={onSelectCategory}
          />
        )}
      </div>

    </div>
  );
}
