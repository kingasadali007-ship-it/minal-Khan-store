import React from 'react';
import { Heart } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { ProductCard } from '../components/ProductCard';
import { Product } from '../types';

interface WishlistPageProps {
  setCurrentView: (view: string) => void;
  onSelectProduct: (product: Product) => void;
  onInstantWhatsApp: (product: Product) => void;
}

export const WishlistPage: React.FC<WishlistPageProps> = ({
  setCurrentView,
  onSelectProduct,
  onInstantWhatsApp,
}) => {
  const { wishlist, products } = useStore();
  const wishlistProducts = products.filter((p) => wishlist.includes(p.id));

  return (
    <div className="bg-[#faf7f2] min-h-screen py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="text-center max-w-xl mx-auto space-y-2">
          <p className="text-[11px] uppercase tracking-[0.24em] text-[#9E5B49] font-semibold">
            Saved Keepsakes
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#0A0A0A]">Your Wishlist</h1>
        </div>

        {wishlistProducts.length > 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
            {wishlistProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                onSelectProduct={onSelectProduct}
                onInstantWhatsApp={onInstantWhatsApp}
              />
            ))}
          </div>
        ) : (
          <div className="bg-white rounded-2xl p-12 border border-[#e6dcc8] text-center max-w-md mx-auto space-y-4">
            <Heart className="w-10 h-10 text-[#D89682] mx-auto" />
            <h3 className="font-display text-lg font-bold text-[#0A0A0A]">No Saved Gifts Yet</h3>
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
