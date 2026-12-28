import React, { useState } from 'react';
import { Plus, Trash2, Edit2, X, Calendar, Clock } from 'lucide-react';
import { useStore } from '../../../context/StoreContext';
import { useToast } from '../../../components/ToastProvider';
import { BlogPost } from '../../../types';

function slugify(title: string): string {
  return title
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export const AdminBlogsTab: React.FC = () => {
  const { blogs, addBlogPost, updateBlogPost, deleteBlogPost } = useStore();
  const { showToast, confirmAction } = useToast();

  const [editingBlog, setEditingBlog] = useState<Partial<BlogPost> | null>(null);

  const handleSaveBlog = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingBlog?.title || !editingBlog?.content) {
      showToast('Please provide an article title and body content.', 'error');
      return;
    }

    try {
      if (editingBlog.id) {
        await updateBlogPost(editingBlog.id, {
          ...editingBlog,
          slug: editingBlog.slug || slugify(editingBlog.title),
        });
        showToast('Journal article updated.', 'success');
      } else {
        await addBlogPost({
          title: editingBlog.title,
          slug: editingBlog.slug || slugify(editingBlog.title),
          excerpt: editingBlog.excerpt || editingBlog.content.slice(0, 140),
          content: editingBlog.content,
          category: editingBlog.category || 'Gifting Etiquette',
          readTime: editingBlog.readTime || '4 min read',
          author: editingBlog.author || 'MINAL KHAN Editorial',
          published: editingBlog.published !== false,
          imageUrl: editingBlog.imageUrl || '/images/og-minal-khan.jpg',
        });
        showToast('Journal article published.', 'success');
      }
      setEditingBlog(null);
    } catch (err: any) {
      showToast(err?.message || 'Failed to save journal post.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-stone-200">
        <div>
          <h2 className="font-display text-xl font-bold text-[#0A0A0A]">
            Gifting Journal & Articles ({blogs.length})
          </h2>
          <p className="text-xs text-stone-500">
            Publish luxury gift guides, fragrance notes, anniversary ideas, and presentation etiquette.
          </p>
        </div>

        <button
          type="button"
          onClick={() =>
            setEditingBlog({
              title: '',
              excerpt: '',
              content: '',
              category: 'Gifting Etiquette',
              readTime: '4 min read',
              author: 'MINAL KHAN Editorial',
              imageUrl: '/images/og-minal-khan.jpg',
              published: true,
            })
          }
          className="px-4 py-2 bg-[#0A0A0A] text-[#D89682] text-xs font-bold uppercase tracking-wider rounded-xl flex items-center gap-1.5 hover:bg-[#1b1814] self-start sm:self-auto cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Write Article</span>
        </button>
      </div>

      {editingBlog && (
        <form
          onSubmit={handleSaveBlog}
          className="p-5 bg-[#faf7f2] rounded-2xl border border-[#D89682]/40 space-y-4 shadow-sm"
        >
          <div className="flex items-center justify-between border-b border-[#e5dfd3] pb-3">
            <h4 className="font-bold text-xs text-[#0A0A0A] uppercase tracking-wider">
              {editingBlog.id ? 'Edit Journal Article' : 'New Journal Article'}
            </h4>
            <button
              type="button"
              onClick={() => setEditingBlog(null)}
              className="text-stone-400 hover:text-stone-700 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div className="sm:col-span-2">
              <label className="block font-semibold text-stone-700 mb-1">Article Title *</label>
              <input
                type="text"
                required
                value={editingBlog.title || ''}
                onChange={(e) => setEditingBlog({ ...editingBlog, title: e.target.value })}
                className="w-full px-3 py-2 bg-white border border-stone-300 rounded-xl outline-none focus:border-[#D89682]"
              />
            </div>
            <div>
              <label className="block font-semibold text-stone-700 mb-1">Category</label>
              <input
                type="text"
                value={editingBlog.category || ''}
                onChange={(e) => setEditingBlog({ ...editingBlog, category: e.target.value })}
                className="w-full px-3 py-2 bg-white border border-stone-300 rounded-xl outline-none focus:border-[#D89682]"
              />
            </div>
            <div>
              <label className="block font-semibold text-stone-700 mb-1">Read Time</label>
              <input
                type="text"
                value={editingBlog.readTime || ''}
                onChange={(e) => setEditingBlog({ ...editingBlog, readTime: e.target.value })}
                className="w-full px-3 py-2 bg-white border border-stone-300 rounded-xl outline-none focus:border-[#D89682]"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block font-semibold text-stone-700 mb-1">Cover Image URL</label>
              <input
                type="text"
                value={editingBlog.imageUrl || ''}
                onChange={(e) => setEditingBlog({ ...editingBlog, imageUrl: e.target.value })}
                placeholder="/images/og-minal-khan.jpg"
                className="w-full px-3 py-2 bg-white border border-stone-300 rounded-xl outline-none focus:border-[#D89682]"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block font-semibold text-stone-700 mb-1">Short Excerpt</label>
              <textarea
                rows={2}
                value={editingBlog.excerpt || ''}
                onChange={(e) => setEditingBlog({ ...editingBlog, excerpt: e.target.value })}
                className="w-full px-3 py-2 bg-white border border-stone-300 rounded-xl outline-none focus:border-[#D89682]"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block font-semibold text-stone-700 mb-1">Article Body *</label>
              <textarea
                rows={6}
                required
                value={editingBlog.content || ''}
                onChange={(e) => setEditingBlog({ ...editingBlog, content: e.target.value })}
                className="w-full px-3 py-2 bg-white border border-stone-300 rounded-xl outline-none leading-relaxed focus:border-[#D89682]"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-[#e5dfd3]">
            <button
              type="button"
              onClick={() => setEditingBlog(null)}
              className="px-4 py-2 bg-stone-200 text-stone-700 rounded-xl text-xs font-semibold cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-[#0A0A0A] text-[#D89682] rounded-xl text-xs font-bold uppercase tracking-wider cursor-pointer"
            >
              Publish Article
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {blogs.map((post) => (
          <div
            key={post.id}
            className="bg-white rounded-2xl border border-stone-200 overflow-hidden shadow-2xs flex flex-col justify-between"
          >
            <div>
              <div className="relative h-44 bg-[#0A0A0A] overflow-hidden">
                <img src={post.imageUrl} alt={post.title} className="w-full h-full object-cover" />
                <span className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded bg-[#0A0A0A]/90 text-[#D89682] text-[10px] font-bold">
                  {post.category}
                </span>
              </div>
              <div className="p-4 space-y-2">
                <div className="flex items-center gap-3 text-[11px] text-stone-400">
                  <span className="flex items-center gap-1">
                    <Calendar className="w-3 h-3" />
                    {post.date}
                  </span>
                  <span>•</span>
                  <span className="flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    {post.readTime}
                  </span>
                </div>
                <h3 className="font-bold text-sm text-[#0A0A0A] leading-snug line-clamp-2">
                  {post.title}
                </h3>
                <p className="text-xs text-stone-500 line-clamp-2 leading-relaxed">
                  {post.excerpt}
                </p>
              </div>
            </div>

            <div className="p-4 pt-2 border-t border-stone-100 flex items-center justify-between text-xs">
              <span className="text-[11px] text-stone-400">{post.author}</span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setEditingBlog(post)}
                  className="p-1.5 text-stone-600 hover:text-[#0A0A0A] rounded-lg hover:bg-stone-100 cursor-pointer"
                  title="Edit article"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    const ok = await confirmAction({
                      title: `Delete article "${post.title}"?`,
                      message: 'This journal post will be permanently deleted.',
                      confirmText: 'Delete',
                      danger: true,
                    });
                    if (!ok) return;
                    try {
                      await deleteBlogPost(post.id);
                      showToast('Article deleted.', 'success');
                    } catch (err: any) {
                      showToast(err?.message || 'Failed to delete article.', 'error');
                    }
                  }}
                  className="p-1.5 text-rose-500 hover:text-rose-700 rounded-lg hover:bg-rose-50 cursor-pointer"
                  title="Delete article"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
