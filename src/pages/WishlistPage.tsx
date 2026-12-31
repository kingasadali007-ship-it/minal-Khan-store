import React from 'react';
import { Heart } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { ProductCard } from '../components/ProductCard';
import { Product } from '../types';

interface WishlistPageProps {
  setCurrentView: (view: string) => void;
  onSelectProduct: (product: Product) => void;
  onQuickView?: (product: Product) => void;
  onInstantWhatsApp: (product: Product) => void;
}

export const WishlistPage: React.FC<WishlistPageProps> = ({
  setCurrentView,
  onSelectProduct,
  onQuickView,
  onInstantWhatsApp,
}) => {
  const { wishlist, products } = useStore();
  const wishlistProducts = products.filter((p) => wishlist.includes(p.id));

  return (
    <div className="bg-[#FFF5F8] min-h-screen py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="text-center max-w-xl mx-auto space-y-2">
          <p className="text-[11px] uppercase tracking-[0.24em] text-[#D94A77] font-semibold">
            Saved Keepsakes
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#1F1F1F]">Your Wishlist</h1>
        </div>

        {wishlistProducts.length > 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
            {wishlistProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                onSelectProduct={onSelectProduct}
                onQuickView={onQuickView}
                onInstantWhatsApp={onInstantWhatsApp}
              />
            ))}
          </div>
        ) : (
          <div className="bg-white rounded-2xl p-12 border border-[#FCE4EC] text-center max-w-md mx-auto space-y-4">
            <Heart className="w-10 h-10 text-[#E85D88] mx-auto" />
            <h3 className="font-display text-lg font-bold text-[#1F1F1F]">No Saved Gifts Yet</h3>
            <p className="text-xs text-stone-500">
              Tap the heart icon on any product to save it here for upcoming occasions.
            </p>
            <button
              type="button"
              onClick={() => setCurrentView('shop')}
              className="btn-gold-shimmer px-6 py-3 rounded-lg text-xs font-bold uppercase tracking-wider cursor-pointer"
            >
              Explore Gifts
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
