import React, { useState, useMemo, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Search, X, ArrowRight, Gift } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { Product } from '../types';

interface SearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectProduct: (product: Product) => void;
}

export const SearchModal: React.FC<SearchModalProps> = ({
  isOpen,
  onClose,
  onSelectProduct,
}) => {
  const { products } = useStore();
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      window.setTimeout(() => inputRef.current?.focus(), 60);
    } else {
      setQuery('');
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const active = products.filter((p) => p.isActive);
    if (!q) return active.slice(0, 6);
    return active
      .filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q) ||
          (p.subcategory || '').toLowerCase().includes(q) ||
          (p.occasion || '').toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q)
      )
      .slice(0, 8);
  }, [products, query]);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[100] bg-black/75 backdrop-blur-xs flex items-start justify-center pt-16 sm:pt-24 px-4"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, y: -16, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -12, scale: 0.98 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl bg-white rounded-2xl border border-[#FCE4EC] shadow-2xl overflow-hidden"
          >
            <div className="flex items-center gap-3 px-5 py-4 bg-[#FFF5F8] border-b border-[#FCE4EC]">
              <Search className="w-4 h-4 text-[#D94A77] shrink-0" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search perfumes, watches, wallets, gift boxes..."
                className="flex-1 bg-transparent text-sm text-[#1F1F1F] placeholder-[#6B6164] outline-none"
              />
              <button
                type="button"
                onClick={onClose}
                className="p-1 text-[#4A4A4A] hover:text-[#D94A77] transition-colors cursor-pointer"
                aria-label="Close search"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="max-h-[60vh] overflow-y-auto p-4 space-y-2">
              <p className="text-[11px] uppercase tracking-[0.16em] text-[#D94A77] font-semibold px-2 pb-1">
                {query.trim() ? `Results (${results.length})` : 'Popular Creations'}
              </p>

              {results.length === 0 ? (
                <div className="text-center py-10 text-xs text-[#4A4A4A]">
                  No gifts matched “{query}”. Try another keyword.
                </div>
              ) : (
                results.map((prod) => {
                  const price =
                    prod.salePrice && prod.salePrice < prod.price ? prod.salePrice : prod.price;
                  return (
                    <button
                      key={prod.id}
                      type="button"
                      onClick={() => {
                        onSelectProduct(prod);
                        onClose();
                      }}
                      className="w-full flex items-center gap-3.5 p-2.5 rounded-xl hover:bg-[#FFF5F8] border border-transparent hover:border-[#FCE4EC] transition-all text-left cursor-pointer"
                    >
                      <div className="w-12 h-12 rounded-lg overflow-hidden bg-[#FFF5F8] border border-[#FCE4EC] shrink-0 flex items-center justify-center">
                        {prod.imageUrl ? (
                          <img
                            src={prod.imageUrl}
                            alt={prod.name}
                            className="w-full h-full object-cover"
                            referrerPolicy="no-referrer"
                          />
                        ) : (
                          <Gift className="w-5 h-5 text-[#E85D88]" />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-display text-sm font-bold text-[#1F1F1F] truncate">
                          {prod.name}
                        </p>
                        <p className="text-[11px] text-[#4A4A4A] truncate">
                          {prod.category}
                          {prod.subcategory ? ` · ${prod.subcategory}` : ''}
                        </p>
                      </div>
                      <div className="text-right shrink-0 flex items-center gap-2">
                        <span className="text-xs font-bold text-[#D94A77] tabular-nums">
                          Rs. {price.toLocaleString()}
                        </span>
                        <ArrowRight className="w-3.5 h-3.5 text-[#E85D88]" />
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
