import React, { useState } from 'react';
import { Calendar, Clock, ArrowLeft, ArrowRight, User } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { BlogPost } from '../types';

interface BlogsPageProps {
  setCurrentView: (view: string) => void;
}

export const BlogsPage: React.FC<BlogsPageProps> = ({ setCurrentView }) => {
  const { blogs } = useStore();
  const [selectedPost, setSelectedPost] = useState<BlogPost | null>(null);

  if (selectedPost) {
    return (
      <div className="bg-[#FFF5F8] min-h-screen py-12">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 space-y-7">
          <button
            type="button"
            onClick={() => setSelectedPost(null)}
            className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-stone-600 hover:text-[#1F1F1F] cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4 text-[#E85D88]" />
            <span>Back to Journal</span>
          </button>

          <div className="space-y-3">
            <span className="text-[11px] uppercase tracking-[0.2em] font-bold text-[#D94A77]">
              {selectedPost.category}
            </span>
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#1F1F1F] leading-tight">
              {selectedPost.title}
            </h1>
            <div className="flex flex-wrap items-center gap-4 text-xs text-stone-500 border-b border-[#FCE4EC] pb-4">
              <span className="inline-flex items-center gap-1.5">
                <User className="w-3.5 h-3.5 text-[#E85D88]" />
                {selectedPost.author}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-[#E85D88]" />
                {selectedPost.date}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-[#E85D88]" />
                {selectedPost.readTime}
              </span>
            </div>
          </div>

          <div className="rounded-2xl overflow-hidden bg-[#FFF5F8] border border-[#FCE4EC] h-72 sm:h-96">
            <img
              src={selectedPost.imageUrl || '/images/og-minal-khan.jpg'}
              alt={selectedPost.title}
              className="w-full h-full object-cover"
              referrerPolicy="no-referrer"
            />
          </div>

          <div className="bg-white rounded-2xl border border-[#FCE4EC] p-7 sm:p-9 space-y-5 text-sm text-stone-700 leading-relaxed">
            <p className="font-serif italic text-base text-[#1F1F1F] pb-4 border-b border-[#FFF0F5]">
              “{selectedPost.excerpt}”
            </p>
            <p className="whitespace-pre-line">{selectedPost.content}</p>
          </div>

          <button
            type="button"
            onClick={() => setCurrentView('shop')}
            className="btn-gold-shimmer px-7 py-3 rounded-lg text-xs font-bold uppercase tracking-[0.14em] cursor-pointer"
          >
            Explore MINAL KHAN Gifts
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white min-h-screen">
      <div className="bg-[#FFF5F8] text-[#1F1F1F] border-b border-[#FCE4EC] py-14 sm:py-16">
        <div className="max-w-3xl mx-auto px-4 text-center space-y-2.5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.26em] text-[#D94A77]">
            Editorial
          </p>
          <h1 className="font-display text-3xl sm:text-5xl font-bold text-[#1F1F1F]">The Gifting Journal</h1>
          <div className="mk-gold-rule w-20 mx-auto" />
          <p className="text-xs sm:text-sm text-[#4A4A4A]">
            Guides, etiquette, and inspiration for memorable gifting across Pakistan.
          </p>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {blogs.map((post) => (
          <button
            key={post.id}
            type="button"
            onClick={() => setSelectedPost(post)}
            className="group bg-white rounded-2xl border border-[#FCE4EC] hover:border-[#E85D88] overflow-hidden text-left flex flex-col cursor-pointer transition-colors"
          >
            <div className="h-48 bg-[#FFF5F8] overflow-hidden">
              <img
                src={post.imageUrl || '/images/og-minal-khan.jpg'}
                alt={post.title}
                className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                referrerPolicy="no-referrer"
              />
            </div>
            <div className="p-6 flex-1 flex flex-col justify-between gap-4">
              <div className="space-y-2">
                <p className="text-[10px] uppercase tracking-[0.18em] font-semibold text-[#D94A77]">
                  {post.category} · {post.readTime}
                </p>
                <h2 className="font-display text-lg font-bold text-[#1F1F1F] group-hover:text-[#D94A77] transition-colors leading-snug">
                  {post.title}
                </h2>
                <p className="text-xs text-stone-600 line-clamp-2">{post.excerpt}</p>
              </div>
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1F1F1F]">
                <span>Read Story</span>
                <ArrowRight className="w-3.5 h-3.5 text-[#E85D88] group-hover:translate-x-1 transition-transform" />
              </span>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
};
