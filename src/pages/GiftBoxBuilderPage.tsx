import React, { useState, useMemo, useEffect } from 'react';
import { Gift, Plus, Minus, Trash2, ShoppingBag, CheckCircle2, FileText } from 'lucide-react';
import confetti from 'canvas-confetti';
import { useStore } from '../context/StoreContext';
import { useToast } from '../components/ToastProvider';
import { GiftBox, Product, CustomGiftBoxItem, CustomGiftBox } from '../types';

interface GiftBoxBuilderPageProps {
  setCurrentView: (view: string) => void;
  onOpenWhatsAppBoxOrder: (box: CustomGiftBox) => void;
}

const RIBBONS = [
  { name: 'Champagne Gold Satin', colorBg: 'bg-[#E85D88]' },
  { name: 'Obsidian Black Satin', colorBg: 'bg-[#0A0A0A]' },
  { name: 'Warm Ivory Silk', colorBg: 'bg-[#FFF0F5]' },
  { name: 'Antique Bronze Ribbon', colorBg: 'bg-[#D94A77]' },
];

export const GiftBoxBuilderPage: React.FC<GiftBoxBuilderPageProps> = ({
  setCurrentView,
  onOpenWhatsAppBoxOrder,
}) => {
  const { giftBoxes, products, addCustomBoxToCart } = useStore();
  const { showToast } = useToast();

  const activeBoxes = useMemo(() => giftBoxes.filter((b) => b.isActive !== false), [giftBoxes]);
  const [selectedBox, setSelectedBox] = useState<GiftBox | null>(() => activeBoxes[0] || null);

  useEffect(() => {
    if (activeBoxes.length > 0) {
      if (!selectedBox || !activeBoxes.some((b) => b.id === selectedBox.id)) {
        setSelectedBox(activeBoxes[0]);
      }
    } else if (selectedBox !== null) {
      setSelectedBox(null);
    }
  }, [activeBoxes, selectedBox]);

  const [boxItems, setBoxItems] = useState<CustomGiftBoxItem[]>([]);
  const [ribbonColor, setRibbonColor] = useState(RIBBONS[0].name);
  const [recipientName, setRecipientName] = useState('');
  const [senderName, setSenderName] = useState('');
  const [giftMessage, setGiftMessage] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');

  const availableProducts = useMemo(() => {
    return products.filter((p) => {
      if (p.isActive === false || p.stock <= 0) return false;
      if (categoryFilter !== 'All' && p.category.toLowerCase() !== categoryFilter.toLowerCase()) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return p.name.toLowerCase().includes(q) || p.description.toLowerCase().includes(q);
      }
      return true;
    });
  }, [products, categoryFilter, searchQuery]);

  const productCategories = useMemo(() => {
    const cats = new Set<string>();
    products.forEach((p) => {
      if (p.isActive !== false && p.stock > 0) cats.add(p.category);
    });
    return Array.from(cats);
  }, [products]);

  const handleAddProductToBox = (prod: Product) => {
    setBoxItems((prev) => {
      const idx = prev.findIndex((i) => i.product.id === prod.id);
      if (idx > -1) {
        const updated = [...prev];
        if (updated[idx].quantity < prod.stock) {
          updated[idx] = { ...updated[idx], quantity: updated[idx].quantity + 1 };
        }
        return updated;
      }
      return [...prev, { product: prod, quantity: 1 }];
    });
  };

  const handleUpdateQty = (prodId: string, delta: number) => {
    setBoxItems((prev) =>
      prev
        .map((it) =>
          it.product.id === prodId
            ? { ...it, quantity: Math.min(it.product.stock, it.quantity + delta) }
            : it
        )
        .filter((it) => it.quantity > 0)
    );
  };

  const boxPrice = selectedBox ? selectedBox.price : 0;
  const productsTotal = boxItems.reduce(
    (sum, it) => sum + (it.product.salePrice ?? it.product.price) * it.quantity,
    0
  );
  const totalBoxPrice = boxPrice + productsTotal;

  const buildBox = (): CustomGiftBox | null => {
    if (!selectedBox) return null;
    return {
      id: `custom_box_${Date.now()}`,
      box: selectedBox,
      items: boxItems,
      ribbonColor,
      giftMessage: { recipient: recipientName, sender: senderName, message: giftMessage },
      boxTotal: totalBoxPrice,
    };
  };

  const validateReady = () => {
    if (!selectedBox) {
      showToast('Please select a keepsake box first.', 'warning');
      return false;
    }
    if (boxItems.length === 0) {
      showToast('Add at least one gift item inside your box.', 'warning');
      return false;
    }
    return true;
  };

  const handleAddToCart = () => {
    if (!validateReady()) return;
    const customBox = buildBox();
    if (!customBox) return;
    addCustomBoxToCart(customBox);
    confetti({ particleCount: 70, spread: 65, origin: { y: 0.6 }, colors: ['#E85D88', '#F284A5', '#FCE4EC'] });
    showToast('Custom gift box added to your cart!', 'success');
    setCurrentView('cart');
  };

  return (
    <div className="bg-white min-h-screen">
      <div className="bg-[#FFF5F8] text-[#1F1F1F] border-b border-[#FCE4EC] py-14 sm:py-16">
        <div className="max-w-3xl mx-auto px-4 text-center space-y-2.5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.26em] text-[#D94A77]">
            Interactive Atelier
          </p>
          <h1 className="font-display text-3xl sm:text-5xl font-bold text-[#1F1F1F]">
            Build Your Own Gift Box
          </h1>
          <div className="mk-gold-rule w-20 mx-auto" />
          <p className="text-xs sm:text-sm text-[#4A4A4A] leading-relaxed">
            Select luxury packaging, curate items from our catalog, pick satin ribbon styling, and include a complimentary calligraphy note card.
          </p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-8 space-y-8">
          {/* Step 1 */}
          <section className="bg-white p-6 rounded-2xl border border-[#FCE4EC] space-y-4">
            <h2 className="font-display text-lg font-bold text-[#1F1F1F] flex items-center gap-2.5">
              <span className="w-7 h-7 rounded-full bg-[#E85D88] text-white text-xs font-bold flex items-center justify-center">
                1
              </span>
              <span>Choose Your Keepsake Box</span>
            </h2>

            {activeBoxes.length === 0 ? (
              <p className="text-xs text-stone-500 py-6 text-center">
                No gift boxes are configured yet. Add packaging options inside the Admin Panel.
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {activeBoxes.map((box) => {
                  const selected = selectedBox?.id === box.id;
                  return (
                    <button
                      key={box.id}
                      type="button"
                      onClick={() => setSelectedBox(box)}
                      className={`p-4 rounded-xl border-2 text-left transition-all cursor-pointer ${
                        selected
                          ? 'border-[#E85D88] bg-[#FFF5F8] shadow-md'
                          : 'border-[#FCE4EC] hover:border-stone-400 bg-white'
                      }`}
                    >
                      <div className="flex gap-3">
                        <div className="w-20 h-20 rounded-lg overflow-hidden bg-[#FFF5F8] border border-[#FCE4EC] shrink-0">
                          {box.imageUrl ? (
                            <img src={box.imageUrl} alt={box.name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-[#E85D88]">
                              <Gift className="w-6 h-6" />
                            </div>
                          )}
                        </div>
                        <div className="flex-1 min-w-0 space-y-1">
                          <div className="flex items-start justify-between gap-2">
                            <h3 className="font-display text-sm font-bold text-[#1F1F1F] leading-snug">
                              {box.name}
                            </h3>
                            {selected && <CheckCircle2 className="w-4 h-4 text-[#D94A77] shrink-0" />}
                          </div>
                          <p className="text-xs font-bold text-[#D94A77] tabular-nums">
                            Rs. {box.price.toLocaleString()}
                          </p>
                          {box.dimensions && (
                            <p className="text-[11px] text-stone-500">{box.dimensions}</p>
                          )}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </section>

          {/* Step 2 */}
          <section className="bg-white p-6 rounded-2xl border border-[#FCE4EC] space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-lg font-bold text-[#1F1F1F] flex items-center gap-2.5">
                <span className="w-7 h-7 rounded-full bg-[#E85D88] text-white text-xs font-bold flex items-center justify-center">
                  2
                </span>
                <span>Select Gifts to Include</span>
              </h2>
              <span className="text-xs font-semibold text-[#D94A77] tabular-nums">
                {boxItems.reduce((a, i) => a + i.quantity, 0)} selected
              </span>
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search items..."
                className="px-3 py-2 text-xs rounded-lg bg-[#FFF5F8] border border-[#FCE4EC] outline-none focus:border-[#E85D88] sm:w-56"
              />
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar text-xs">
                <button
                  type="button"
                  onClick={() => setCategoryFilter('All')}
                  className={`px-3 py-1.5 rounded-md font-semibold cursor-pointer ${
                    categoryFilter === 'All' ? 'bg-[#E85D88] text-white' : 'bg-[#FFF5F8] text-[#4A4A4A] border border-[#FCE4EC]'
                  }`}
                >
                  All
                </button>
                {productCategories.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setCategoryFilter(c)}
                    className={`px-3 py-1.5 rounded-md font-semibold whitespace-nowrap cursor-pointer ${
                      categoryFilter === c ? 'bg-[#E85D88] text-white' : 'bg-[#FFF5F8] text-[#4A4A4A] border border-[#FCE4EC]'
                    }`}
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>

            {availableProducts.length === 0 ? (
              <p className="text-xs text-stone-500 text-center py-8">No available items match your filter.</p>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 max-h-[460px] overflow-y-auto pr-1">
                {availableProducts.map((prod) => {
                  const existing = boxItems.find((i) => i.product.id === prod.id);
                  const price = prod.salePrice ?? prod.price;
                  return (
                    <div
                      key={prod.id}
                      className="p-3 rounded-xl bg-[#FFF5F8] border border-[#FCE4EC] flex flex-col justify-between gap-2"
                    >
                      <div className="aspect-square rounded-lg overflow-hidden bg-white">
                        {prod.imageUrl ? (
                          <img src={prod.imageUrl} alt={prod.name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-[#E85D88]">
                            <Gift className="w-6 h-6" />
                          </div>
                        )}
                      </div>
                      <div>
                        <p className="text-[10px] uppercase tracking-wider text-[#D94A77] font-semibold">
                          {prod.category}
                        </p>
                        <h4 className="font-bold text-xs text-[#1F1F1F] line-clamp-1">{prod.name}</h4>
                        <p className="text-xs font-bold text-stone-700 tabular-nums">Rs. {price.toLocaleString()}</p>
                      </div>
                      {existing ? (
                        <div className="flex items-center justify-between pt-1">
                          <button
                            type="button"
                            onClick={() => handleUpdateQty(prod.id, -1)}
                            className="p-1.5 rounded bg-stone-200 cursor-pointer"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="text-xs font-bold tabular-nums">{existing.quantity}</span>
                          <button
                            type="button"
                            onClick={() => handleUpdateQty(prod.id, 1)}
                            disabled={existing.quantity >= prod.stock}
                            className="p-1.5 rounded bg-[#E85D88] text-white disabled:opacity-40 cursor-pointer"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleAddProductToBox(prod)}
                          className="w-full py-1.5 rounded-lg bg-[#E85D88] hover:bg-[#D94A77] text-white text-[11px] font-bold uppercase tracking-wider cursor-pointer transition-colors"
                        >
                          Add to Box
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Step 3 */}
          <section className="bg-white p-6 rounded-2xl border border-[#FCE4EC] space-y-4">
            <h2 className="font-display text-lg font-bold text-[#1F1F1F] flex items-center gap-2.5">
              <span className="w-7 h-7 rounded-full bg-[#E85D88] text-white text-xs font-bold flex items-center justify-center">
                3
              </span>
              <span>Ribbon & Calligraphy Card</span>
            </h2>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
              {RIBBONS.map((r) => (
                <button
                  key={r.name}
                  type="button"
                  onClick={() => setRibbonColor(r.name)}
                  className={`p-2.5 rounded-lg border flex items-center gap-2 text-left cursor-pointer ${
                    ribbonColor === r.name ? 'border-[#E85D88] bg-[#FFF5F8] font-bold' : 'border-[#FCE4EC]'
                  }`}
                >
                  <span className={`w-3.5 h-3.5 rounded-full ${r.colorBg} shrink-0 border border-black/15`} />
                  <span className="truncate">{r.name}</span>
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <input
                type="text"
                value={recipientName}
                onChange={(e) => setRecipientName(e.target.value)}
                placeholder="Recipient Name (To)"
                className="px-3 py-2.5 rounded-lg bg-[#FFF5F8] border border-[#FCE4EC] outline-none focus:border-[#E85D88]"
              />
              <input
                type="text"
                value={senderName}
                onChange={(e) => setSenderName(e.target.value)}
                placeholder="Your Name (From)"
                className="px-3 py-2.5 rounded-lg bg-[#FFF5F8] border border-[#FCE4EC] outline-none focus:border-[#E85D88]"
              />
              <textarea
                rows={3}
                value={giftMessage}
                onChange={(e) => setGiftMessage(e.target.value)}
                placeholder="Personal handwritten note message..."
                className="sm:col-span-2 px-3 py-2.5 rounded-lg bg-[#FFF5F8] border border-[#FCE4EC] outline-none focus:border-[#E85D88]"
              />
            </div>
          </section>
        </div>

        {/* Live Summary */}
        <aside className="lg:col-span-4 bg-white rounded-2xl border border-[#FCE4EC] p-6 space-y-5 lg:sticky lg:top-24 shadow-xs">
          <div className="border-b border-[#FFF0F5] pb-3">
            <h3 className="font-display text-base font-bold text-[#1F1F1F]">Your Custom Hamper</h3>
            <p className="text-[11px] text-[#D94A77] font-medium">{ribbonColor}</p>
          </div>

          <div className="space-y-2.5 max-h-52 overflow-y-auto text-xs">
            {boxItems.length === 0 ? (
              <p className="text-stone-400 italic text-center py-4">Add gifts to preview your hamper.</p>
            ) : (
              boxItems.map((it) => (
                <div key={it.product.id} className="flex items-center justify-between gap-2 bg-[#FFF5F8] p-2.5 rounded-lg">
                  <div className="min-w-0">
                    <p className="font-semibold text-[#1F1F1F] truncate">{it.product.name}</p>
                    <p className="text-[10px] text-stone-500 tabular-nums">
                      {it.quantity} × Rs. {(it.product.salePrice ?? it.product.price).toLocaleString()}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleUpdateQty(it.product.id, -it.quantity)}
                    className="text-stone-400 hover:text-rose-600 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>

          {(recipientName || giftMessage) && (
            <div className="p-3 rounded-lg bg-[#FFF5F8] border border-[#E85D88]/30 text-[11px] space-y-1">
              <p className="inline-flex items-center gap-1 font-bold text-[#D94A77] uppercase">
                <FileText className="w-3 h-3" /> Card Note
              </p>
              {recipientName && <p>To: {recipientName}</p>}
              {giftMessage && <p className="italic text-stone-600">“{giftMessage}”</p>}
            </div>
          )}

          <div className="space-y-2 pt-3 border-t border-[#FFF0F5] text-xs tabular-nums">
            <div className="flex justify-between text-stone-600">
              <span>Box Packaging</span>
              <span>Rs. {boxPrice.toLocaleString()}</span>
            </div>
            <div className="flex justify-between text-stone-600">
              <span>Selected Gifts</span>
              <span>Rs. {productsTotal.toLocaleString()}</span>
            </div>
            <div className="flex justify-between text-stone-600">
              <span>Ribbon & Card</span>
              <span className="text-emerald-700 font-semibold">Complimentary</span>
            </div>
            <div className="flex justify-between text-base font-bold text-[#1F1F1F] pt-3 border-t border-[#FCE4EC]">
              <span>Total</span>
              <span>Rs. {totalBoxPrice.toLocaleString()}</span>
            </div>
          </div>

          <div className="space-y-2.5">
            <button
              type="button"
              onClick={handleAddToCart}
              disabled={!selectedBox || boxItems.length === 0}
              className="btn-gold-shimmer w-full py-3.5 rounded-lg text-xs font-bold uppercase tracking-[0.14em] flex items-center justify-center gap-2 disabled:opacity-45 cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4" />
              <span>Add Box to Cart</span>
            </button>
            <button
              type="button"
              onClick={() => {
                if (!validateReady()) return;
                const b = buildBox();
                if (b) onOpenWhatsAppBoxOrder(b);
              }}
              disabled={!selectedBox || boxItems.length === 0}
              className="w-full py-3 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold uppercase tracking-[0.14em] disabled:opacity-45 cursor-pointer transition-colors"
            >
              Confirm on WhatsApp
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
};
