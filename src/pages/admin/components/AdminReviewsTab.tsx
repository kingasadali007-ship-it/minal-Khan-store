import React, { useState } from 'react';
import { Star, Check, X, Trash2, Plus, Sparkles, MapPin, Calendar } from 'lucide-react';
import { useStore } from '../../../context/StoreContext';
import { useToast } from '../../../components/ToastProvider';
import { CustomerReview } from '../../../types';

export const AdminReviewsTab: React.FC = () => {
  const {
    reviews,
    addCustomerReview,
    updateReviewStatus,
    toggleFeatureReview,
    deleteCustomerReview,
  } = useStore();
  const { showToast, confirmAction } = useToast();

  const [filter, setFilter] = useState<'All' | 'Approved' | 'Pending' | 'Featured'>('All');
  const [showAddModal, setShowAddModal] = useState(false);
  const [newReview, setNewReview] = useState<Partial<CustomerReview>>({
    customerName: '',
    city: 'Lahore',
    rating: 5,
    comment: '',
    productName: '',
  });

  const handleAddReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newReview.customerName || !newReview.comment) {
      showToast('Please provide customer name and review comment.', 'error');
      return;
    }

    try {
      await addCustomerReview({
        customerName: newReview.customerName,
        city: newReview.city || 'Pakistan',
        rating: Number(newReview.rating) || 5,
        comment: newReview.comment,
        productName: newReview.productName || 'Signature Gift Set',
      });
      setShowAddModal(false);
      setNewReview({ customerName: '', city: 'Lahore', rating: 5, comment: '', productName: '' });
      showToast('Review added successfully.', 'success');
    } catch (err: any) {
      showToast(err?.message || 'Failed to add review.', 'error');
    }
  };

  const filteredReviews = reviews.filter((r) => {
    if (filter === 'Approved') return r.isApproved === true;
    if (filter === 'Pending') return r.isApproved === false;
    if (filter === 'Featured') return r.isFeatured === true;
    return true;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-stone-200">
        <div>
          <h2 className="font-display text-xl font-bold text-[#0A0A0A]">
            Customer Reviews & Testimonials ({reviews.length})
          </h2>
          <p className="text-xs text-stone-500">
            Moderate, approve, and feature customer feedback displayed across the storefront.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowAddModal(true)}
          className="px-4 py-2 bg-[#0A0A0A] text-[#D89682] text-xs font-bold uppercase tracking-wider rounded-xl flex items-center gap-1.5 hover:bg-[#1b1814] self-start sm:self-auto cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add Review</span>
        </button>
      </div>

      <div className="flex items-center gap-2 overflow-x-auto pb-1 text-xs">
        {(['All', 'Approved', 'Pending', 'Featured'] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setFilter(tab)}
            className={`px-3.5 py-1.5 rounded-lg font-semibold transition-colors cursor-pointer ${
              filter === tab
                ? 'bg-[#0A0A0A] text-[#D89682]'
                : 'bg-white border border-stone-200 text-stone-600 hover:bg-stone-50'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {showAddModal && (
        <form
          onSubmit={handleAddReviewSubmit}
          className="p-5 bg-[#faf7f2] rounded-2xl border border-[#D89682]/40 space-y-4 shadow-sm"
        >
          <div className="flex items-center justify-between border-b border-[#e5dfd3] pb-3">
            <h4 className="font-bold text-xs text-[#0A0A0A] uppercase tracking-wider">
              Add Customer Review
            </h4>
            <button
              type="button"
              onClick={() => setShowAddModal(false)}
              className="text-stone-400 hover:text-stone-700 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="block font-semibold text-stone-700 mb-1">Customer Name *</label>
              <input
                type="text"
                required
                value={newReview.customerName || ''}
                onChange={(e) => setNewReview({ ...newReview, customerName: e.target.value })}
                placeholder="e.g. Dr. Areeba Malik"
                className="w-full px-3 py-2 bg-white border border-stone-300 rounded-xl outline-none focus:border-[#D89682]"
              />
            </div>
            <div>
              <label className="block font-semibold text-stone-700 mb-1">City *</label>
              <input
                type="text"
                required
                value={newReview.city || ''}
                onChange={(e) => setNewReview({ ...newReview, city: e.target.value })}
                className="w-full px-3 py-2 bg-white border border-stone-300 rounded-xl outline-none focus:border-[#D89682]"
              />
            </div>
            <div>
              <label className="block font-semibold text-stone-700 mb-1">Rating</label>
              <select
                value={newReview.rating || 5}
                onChange={(e) => setNewReview({ ...newReview, rating: Number(e.target.value) })}
                className="w-full px-3 py-2 bg-white border border-stone-300 rounded-xl outline-none"
              >
                <option value={5}>5 Stars — Excellent</option>
                <option value={4}>4 Stars — Good</option>
                <option value={3}>3 Stars — Average</option>
                <option value={2}>2 Stars</option>
                <option value={1}>1 Star</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold text-stone-700 mb-1">Product</label>
              <input
                type="text"
                value={newReview.productName || ''}
                onChange={(e) => setNewReview({ ...newReview, productName: e.target.value })}
                placeholder="e.g. Signature Keepsake Gift Box"
                className="w-full px-3 py-2 bg-white border border-stone-300 rounded-xl outline-none focus:border-[#D89682]"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block font-semibold text-stone-700 mb-1">Review Comment *</label>
              <textarea
                rows={3}
                required
                value={newReview.comment || ''}
                onChange={(e) => setNewReview({ ...newReview, comment: e.target.value })}
                className="w-full px-3 py-2 bg-white border border-stone-300 rounded-xl outline-none focus:border-[#D89682]"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-[#e5dfd3]">
            <button
              type="button"
              onClick={() => setShowAddModal(false)}
              className="px-4 py-2 bg-stone-200 text-stone-700 rounded-xl text-xs font-semibold cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-[#0A0A0A] text-[#D89682] rounded-xl text-xs font-bold uppercase tracking-wider cursor-pointer"
            >
              Publish Review
            </button>
          </div>
        </form>
      )}

      <div className="space-y-3">
        {filteredReviews.length === 0 ? (
          <div className="p-8 bg-white rounded-2xl border border-stone-200 text-center text-xs text-stone-500">
            No reviews found matching "{filter}".
          </div>
        ) : (
          filteredReviews.map((rev) => (
            <div
              key={rev.id}
              className="p-5 bg-white rounded-2xl border border-stone-200 shadow-2xs space-y-3"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full bg-[#0A0A0A] text-[#D89682] flex items-center justify-center font-bold text-xs shrink-0">
                    {rev.customerName.charAt(0)}
                  </div>
                  <div>
                    <h4 className="font-bold text-xs text-[#0A0A0A] flex items-center gap-1.5 flex-wrap">
                      <span>{rev.customerName}</span>
                      {rev.isApproved && (
                        <span className="text-[10px] text-[#0A0A0A] bg-[#D89682]/20 font-bold px-1.5 py-0.5 rounded">
                          Approved
                        </span>
                      )}
                      {rev.isFeatured && (
                        <span className="text-[10px] text-[#D89682] bg-[#0A0A0A] font-bold px-1.5 py-0.5 rounded">
                          Featured
                        </span>
                      )}
                    </h4>
                    <div className="flex flex-wrap items-center gap-2 text-[11px] text-stone-400 mt-0.5">
                      <span className="flex items-center gap-1">
                        <MapPin className="w-3 h-3" />
                        {rev.city}
                      </span>
                      <span>•</span>
                      <span className="flex items-center gap-1">
                        <Calendar className="w-3 h-3" />
                        {rev.date}
                      </span>
                      {rev.productName && (
                        <>
                          <span>•</span>
                          <span className="text-stone-600 font-medium">{rev.productName}</span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-0.5 text-[#D89682]">
                  {[...Array(rev.rating || 5)].map((_, i) => (
                    <Star key={i} className="w-4 h-4 fill-current" />
                  ))}
                </div>
              </div>

              <p className="text-xs text-stone-700 italic bg-[#faf7f2] p-3 rounded-xl border border-stone-100 leading-relaxed">
                "{rev.comment}"
              </p>

              <div className="flex items-center justify-between pt-2 border-t border-stone-100 text-xs">
                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick={() => updateReviewStatus(rev.id, !rev.isApproved)}
                    className={`px-3 py-1.5 rounded-lg font-semibold flex items-center gap-1.5 cursor-pointer ${
                      rev.isApproved
                        ? 'bg-[#0A0A0A] text-[#D89682]'
                        : 'bg-stone-200 text-stone-700 hover:bg-stone-300'
                    }`}
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>{rev.isApproved ? 'Approved' : 'Approve'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleFeatureReview(rev.id, !rev.isFeatured)}
                    className={`px-3 py-1.5 rounded-lg font-semibold flex items-center gap-1.5 cursor-pointer ${
                      rev.isFeatured
                        ? 'bg-[#D89682]/25 text-[#0A0A0A]'
                        : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
                    }`}
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>{rev.isFeatured ? 'Featured' : 'Feature'}</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={async () => {
                    const ok = await confirmAction({
                      title: `Delete review from ${rev.customerName}?`,
                      message: 'This testimonial will be removed permanently.',
                      confirmText: 'Delete',
                      danger: true,
                    });
                    if (!ok) return;
                    try {
                      await deleteCustomerReview(rev.id);
                      showToast('Review deleted.', 'success');
                    } catch (err: any) {
                      showToast(err?.message || 'Failed to delete review.', 'error');
                    }
                  }}
                  className="p-1.5 text-rose-500 hover:text-rose-700 rounded-lg hover:bg-rose-50 cursor-pointer"
                  title="Delete review"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
