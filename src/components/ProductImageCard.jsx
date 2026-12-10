import React from 'react';
import { getProductInfo } from '../data/catalogData';

export default function ProductImageCard({ item, index, onClick, badge = null, premiumFrame = false }) {
  const { title, weight } = getProductInfo(item);
  const shouldFade = index < 12;

  return (
    <div
      onClick={onClick}
      className={`product-card-opt group relative bg-white rounded-2xl sm:rounded-3xl ${
        premiumFrame
          ? 'border border-[#D9BC84]/85 hover:border-[#AA986B]'
          : 'border border-cream-300/80'
      } p-2.5 sm:p-4 shadow-premium hover:shadow-premium-hover transition-[transform,box-shadow,border-color] duration-300 ease-luxury transform hover:-translate-y-1 cursor-pointer overflow-hidden flex flex-col justify-between ${shouldFade ? 'animate-fade-in' : ''}`}
      style={shouldFade ? { animationDelay: `${(index % 6) * 25}ms` } : undefined}
    >
      {/* Subtle champagne-gold top hairline accent on premium search cards */}
      {premiumFrame && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 left-6 right-6 h-[1.5px] bg-gradient-to-r from-transparent via-[#D9BC84] to-transparent"
        />
      )}

      {/* Optional Brand & Category Pill Badge */}
      {badge?.label && (
        <div className="mb-2 sm:mb-2.5 flex items-center justify-start">
          <span
            className={`inline-flex items-center px-2.5 sm:px-3 py-0.5 sm:py-1 rounded-full text-[9px] sm:text-[10.5px] font-bold tracking-wider uppercase border transition-colors ${
              badge.variant === 'salom'
                ? 'bg-burgundy-800 text-white border-burgundy-800 shadow-xs'
                : 'bg-cream-50 text-burgundy-900 border-[#D9BC84]/90'
            }`}
          >
            {badge.label}
          </span>
        </div>
      )}

      {/* Inner Image Container / Frame */}
      <div className="relative aspect-[4/3] sm:aspect-square w-full rounded-xl sm:rounded-2xl overflow-hidden bg-white flex items-center justify-center border border-cream-200/50">
        
        {item.image ? (
          <img
            src={item.image}
            alt={title || "Продукция SAGBAN"}
            className="w-full h-full object-contain p-3 group-hover:scale-105 transition-transform duration-300 ease-luxury"
            loading={index < 6 ? 'eager' : 'lazy'}
            fetchPriority={index < 3 ? 'high' : 'auto'}
            decoding="async"
          />
        ) : (
          /* Premium Photo Placeholder */
          <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center group-hover:bg-cream-200/40 transition-colors duration-400">
            <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl border border-burgundy-700/20 bg-white/90 flex items-center justify-center text-burgundy-800 shadow-sm group-hover:scale-110 group-hover:border-burgundy-700/40 group-hover:bg-white transition-all duration-400 ease-luxury mb-3">
              <svg 
                className="w-7 h-7 sm:w-8 sm:h-8 stroke-current opacity-80 group-hover:opacity-100 transition-opacity duration-400" 
                fill="none" 
                viewBox="0 0 24 24" 
                stroke="currentColor" 
                strokeWidth="1.5"
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 15.75l5.159-5.159a2.25 2.25 0 013.182 0l5.159 5.159m-1.5-1.5l1.409-1.409a2.25 2.25 0 013.182 0l2.909 2.909m-18 3.75h16.5a1.5 1.5 0 001.5-1.5V6a1.5 1.5 0 00-1.5-1.5H3.75A1.5 1.5 0 002.25 6v12a1.5 1.5 0 001.5 1.5zm10.5-11.25h.008v.008h-.008V8.25zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z" />
              </svg>
            </div>
            
            <span className="text-[11px] sm:text-xs font-semibold uppercase tracking-[0.2em] text-ink-500 group-hover:text-burgundy-800 transition-colors duration-400">
              Фото продукции
            </span>
            <span className="text-[10px] tracking-wider text-ink-400 mt-1 font-mono">
              #{item.index || index + 1}
            </span>
          </div>
        )}

        {/* Subtle Hover Action Overlay */}
        <div className="absolute inset-0 bg-burgundy-950/20 opacity-0 group-hover:opacity-100 transition-opacity duration-400 ease-luxury flex items-center justify-center">
          <div className="w-10 h-10 rounded-full bg-white/95 text-burgundy-900 shadow-md flex items-center justify-center transform scale-75 group-hover:scale-100 transition-transform duration-400 ease-luxury">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
              <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0zM10 7v6m3-3H7" />
            </svg>
          </div>
        </div>

      </div>

      {/* Product Title and Brand Scale / Tarozi Weight Block */}
      {(title || weight) && (
        <div className="mt-3 sm:mt-4 pt-1 flex flex-col items-center text-center">
          {title && (
            <h3
              className={`font-serif font-bold ${
                premiumFrame ? 'text-[13px] sm:text-base lg:text-[17px]' : 'text-sm sm:text-base lg:text-[17px]'
              } text-burgundy-950 mb-2 line-clamp-2 px-1 leading-snug`}
            >
              {title}
            </h3>
          )}

          {weight && (
            <div className="w-full max-w-[260px] sm:max-w-[280px] mx-auto mt-auto pt-1">
              {/* Top horizontal gold line */}
              <div className="h-[2px] w-full bg-[#AA986B]"></div>

              {/* Scale icon + Divider + Weight text */}
              <div className="flex items-center justify-center h-8 sm:h-9">
                <div className={`${premiumFrame ? 'w-9 sm:w-14' : 'w-12 sm:w-14'} flex-shrink-0 flex items-center justify-center py-0.5`}>
                  <img
                    src="/images/icons/tarozi-gold.png"
                    alt="Вес"
                    width="24"
                    height="28"
                    decoding="async"
                    className={`${premiumFrame ? 'h-5 sm:h-7' : 'h-6 sm:h-7'} w-auto object-contain`}
                  />
                </div>
                <div className="w-[2px] h-5 sm:h-7 bg-[#AA986B] flex-shrink-0"></div>
                <div
                  className={`flex-1 min-w-0 text-center font-bold ${
                    premiumFrame ? 'text-[11.5px] sm:text-base px-1 sm:px-2' : 'text-sm sm:text-base px-2'
                  } text-[#AA986B] tracking-wide font-mono truncate`}
                >
                  {weight}
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
