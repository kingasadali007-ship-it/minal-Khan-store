import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  LayoutDashboard,
  Package,
  Warehouse,
  FolderTree,
  CalendarHeart,
  Gift,
  ShoppingBag,
  Users,
  TicketPercent,
  Layers,
  CreditCard,
  MessageSquareQuote,
  BookOpen,
  HelpCircle,
  FileText,
  PhoneCall,
  ShieldCheck,
  Plus,
  Trash2,
  Edit2,
  X,
  Upload,
  Search,
  ExternalLink,
  LogOut,
  Loader2,
  WifiOff,
  Receipt,
  Menu,
  AlertTriangle,
  Crown,
  Globe,
  Mail,
} from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../components/ToastProvider';
import { BrandLogo } from '../../components/BrandLogo';
import { ErrorBoundary } from '../../components/ErrorBoundary';
import { processAndCompressImage } from '../../utils/imageUtils';
import {
  Product,
  Category,
  Occasion,
  GiftBox,
  Order,
  OrderStatus,
  StoreSettings,
  AnnouncementItem,
} from '../../types';
import { AdminSecurityGate } from './components/AdminSecurityGate';
import { AdminHomepageTab } from './components/AdminHomepageTab';
import { AdminCouponsTab } from './components/AdminCouponsTab';
import { AdminPoliciesTab } from './components/AdminPoliciesTab';
import { AdminPaymentsTab } from './components/AdminPaymentsTab';
import { AdminSecurityTab } from './components/AdminSecurityTab';
import { AdminReviewsTab } from './components/AdminReviewsTab';
import { AdminBlogsTab } from './components/AdminBlogsTab';
import { AdminFaqsTab } from './components/AdminFaqsTab';
import { AdminBrandThemeTab } from './components/AdminBrandThemeTab';
import { AdminNavSeoTab } from './components/AdminNavSeoTab';
import { AdminContactMessagesTab } from './components/AdminContactMessagesTab';

type AdminTabId =
  | 'overview'
  | 'products'
  | 'inventory'
  | 'categories'
  | 'occasions'
  | 'giftboxes'
  | 'orders'
  | 'customers'
  | 'messages'
  | 'coupons'
  | 'brand'
  | 'homepage'
  | 'navseo'
  | 'payments'
  | 'reviews'
  | 'blogs'
  | 'faqs'
  | 'policies'
  | 'whatsapp'
  | 'security';

interface AdminDashboardProps {
  onExitAdmin: () => void;
}

const ORDER_STATUS_OPTIONS: OrderStatus[] = [
  'New',
  'Pending',
  'Payment Pending',
  'Payment Verified',
  'Confirmed',
  'Preparing',
  'Ready',
  'Dispatched',
  'Out for Delivery',
  'Delivered',
  'Cancelled',
];

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function sanitizePhoneForWa(raw: string): string {
  const digits = (raw || '').replace(/\D/g, '');
  if (digits.startsWith('0')) return `92${digits.slice(1)}`;
  return digits;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({ onExitAdmin }) => {
  const {
    products,
    categories,
    occasions,
    giftBoxes,
    orders,
    customers,
    loadCustomersDirectory,
    coupons,
    reviews,
    blogs,
    faqs,
    storeSettings,
    firestoreError,
    isTemporarilyUnavailable,
    connectionNotice,
    saveProduct,
    deleteProductItem,
    updateStock,
    saveCategory,
    deleteCategoryItem,
    saveOccasion,
    deleteOccasionItem,
    saveGiftBox,
    deleteGiftBoxItem,
    updateOrderStatus,
    updateOrderPayment,
    updateSettings,
  } = useStore();

  const { user, isFirebaseAdmin, adminPinVerified, adminAuthStatus, exitAdminKeyMode, signInWithGoogle } = useAuth();
  const { showToast, confirmAction } = useToast();

  const [activeTab, setActiveTab] = useState<AdminTabId>('overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Products state
  const [productSearch, setProductSearch] = useState('');
  const [editingProduct, setEditingProduct] = useState<Partial<Product> | null>(null);
  const [tagsInput, setTagsInput] = useState('');
  const [includedItemsInput, setIncludedItemsInput] = useState('');
  const [sizesInput, setSizesInput] = useState('');
  const [colorsInput, setColorsInput] = useState('');
  const [specsInput, setSpecsInput] = useState('');
  const [galleryUrlInput, setGalleryUrlInput] = useState('');
  const [productSaving, setProductSaving] = useState(false);
  const [imageUploading, setImageUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Categories / Occasions / Gift Boxes
  const [editingCategory, setEditingCategory] = useState<Partial<Category> | null>(null);
  const [subcategoriesInput, setSubcategoriesInput] = useState('');
  const [editingOccasion, setEditingOccasion] = useState<Partial<Occasion> | null>(null);
  const [editingBox, setEditingBox] = useState<Partial<GiftBox> | null>(null);
  const [deletingBoxId, setDeletingBoxId] = useState<string | null>(null);
  const [savingBox, setSavingBox] = useState(false);
  const boxImageInputRef = useRef<HTMLInputElement | null>(null);

  // Orders state
  const [orderStatusFilter, setOrderStatusFilter] = useState<string>('All');
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [orderStatusDraft, setOrderStatusDraft] = useState<OrderStatus>('Payment Pending');
  const [trackingDraft, setTrackingDraft] = useState('');
  const [courierDraft, setCourierDraft] = useState('TCS');
  const [adminNotesDraft, setAdminNotesDraft] = useState('');
  const [paymentNoteDraft, setPaymentNoteDraft] = useState('');
  const [updatingPayment, setUpdatingPayment] = useState(false);
  const [receiptPreview, setReceiptPreview] = useState<string | null>(null);

  // Customers on-demand fetch tracker
  const [customersLoading, setCustomersLoading] = useState(false);
  const customersLoadedRef = useRef(false);

  // Inventory inline draft stocks
  const [stockDrafts, setStockDrafts] = useState<Record<string, number>>({});

  // WhatsApp & General Settings form
  const [settingsForm, setSettingsForm] = useState<StoreSettings>(storeSettings);
  const [savingSettings, setSavingSettings] = useState(false);

  useEffect(() => {
    setSettingsForm(storeSettings);
  }, [storeSettings]);

  // One-time customers directory fetch when user visits Customers tab
  useEffect(() => {
    if (activeTab === 'customers' && !customersLoadedRef.current && isFirebaseAdmin && adminPinVerified) {
      customersLoadedRef.current = true;
      setCustomersLoading(true);
      loadCustomersDirectory().finally(() => setCustomersLoading(false));
    }
  }, [activeTab, isFirebaseAdmin, adminPinVerified, loadCustomersDirectory]);

  // Safe fallbacks so empty or missing Firestore collections never crash the UI
  const safeProducts = useMemo(() => (Array.isArray(products) ? products : []), [products]);
  const safeCategories = useMemo(() => (Array.isArray(categories) ? categories : []), [categories]);
  const safeOrders = useMemo(() => (Array.isArray(orders) ? orders : []), [orders]);
  const safeCustomers = useMemo(() => (Array.isArray(customers) ? customers : []), [customers]);
  const safeCoupons = useMemo(() => (Array.isArray(coupons) ? coupons : []), [coupons]);

  // Derived metrics (ALL hooks MUST run before any early return)
  const kpis = useMemo(() => {
    const totalRevenue = safeOrders
      .filter((o) => o && o.orderStatus !== 'Cancelled')
      .reduce((sum, o) => sum + (Number(o.totalAmount) || 0), 0);
    const pendingOrders = safeOrders.filter(
      (o) => o && ['Pending', 'Payment Pending', 'New', 'Confirmed', 'Preparing'].includes(o.orderStatus)
    ).length;
    const lowStock = safeProducts.filter(
      (p) => p && (Number(p.stock) || 0) <= (p.lowStockThreshold ?? 5)
    ).length;
    return { totalRevenue, pendingOrders, lowStock };
  }, [safeOrders, safeProducts]);

  const filteredProducts = useMemo(() => {
    const q = productSearch.trim().toLowerCase();
    if (!q) return safeProducts;
    return safeProducts.filter(
      (p) =>
        p &&
        ((p.name || '').toLowerCase().includes(q) ||
          (p.category || '').toLowerCase().includes(q) ||
          (p.subcategory || '').toLowerCase().includes(q) ||
          (p.sku || '').toLowerCase().includes(q))
    );
  }, [safeProducts, productSearch]);

  const filteredOrders = useMemo(() => {
    if (orderStatusFilter === 'All') return safeOrders;
    return safeOrders.filter((o) => o && o.orderStatus === orderStatusFilter);
  }, [safeOrders, orderStatusFilter]);

  const activeCategorySubcategories = useMemo(() => {
    if (!editingProduct?.category) return [];
    const matched = safeCategories.find((c) => c && c.name === editingProduct.category);
    return Array.isArray(matched?.subcategories) ? matched.subcategories : [];
  }, [safeCategories, editingProduct?.category]);

  // Enforce Admin Password + separate Security PIN gate (plus verified Google Admin in static Firebase mode)
  const needsGoogleInStaticMode = adminAuthStatus?.mode === 'firebase' && !isFirebaseAdmin;
  if (!adminPinVerified || needsGoogleInStaticMode) {
    return <AdminSecurityGate onExitAdmin={onExitAdmin} />;
  }

  // Open product editor with derived comma/newline text fields
  const openProductEditor = (prod?: Product) => {
    if (prod) {
      setEditingProduct({ ...prod, images: prod.images ? [...prod.images] : [] });
      setTagsInput((prod.tags || []).join(', '));
      setIncludedItemsInput((prod.includedItems || []).join('\n'));
      setSizesInput((prod.sizes || []).join(', '));
      setColorsInput((prod.colors || []).join(', '));
      setSpecsInput(
        (prod.specifications || []).map((s) => `${s.label}: ${s.value}`).join('\n')
      );
    } else {
      setEditingProduct({
        name: '',
        price: 0,
        salePrice: undefined,
        stock: 10,
        lowStockThreshold: 5,
        sku: '',
        category: categories[0]?.name || 'Perfumes',
        subcategory: '',
        occasion: '',
        seasonalCollection: '',
        badge: '',
        description: '',
        imageUrl: '',
        images: [],
        isActive: true,
        isFeatured: false,
        isBestSeller: false,
        isNewArrival: false,
        isTrending: false,
        isRecommended: false,
        isPersonalized: false,
        isGiftBoxEligible: true,
        isOnSale: false,
      });
      setTagsInput('');
      setIncludedItemsInput('');
      setSizesInput('');
      setColorsInput('');
      setSpecsInput('');
    }
    setGalleryUrlInput('');
  };

  const handleProductImageUpload = async (file: File) => {
    setImageUploading(true);
    try {
      const result = await processAndCompressImage(file, 900, 900, 0.8);
      if (result.dataUrl.length > 450_000) {
        showToast('Image is quite large; please use a smaller file or image URL.', 'warning');
      }
      setEditingProduct((prev) => (prev ? { ...prev, imageUrl: result.dataUrl } : prev));
      showToast('Image compressed and attached.', 'success');
    } catch (err: any) {
      showToast(err?.message || 'Failed to process image.', 'error');
    } finally {
      setImageUploading(false);
    }
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProduct?.name || !editingProduct.price || Number(editingProduct.price) <= 0) {
      showToast('Provide a product name and valid price.', 'error');
      return;
    }

    const totalEncodedSize =
      (editingProduct.imageUrl?.length || 0) +
      (editingProduct.images || []).reduce((acc, u) => acc + u.length, 0);
    if (totalEncodedSize > 850_000) {
      showToast('Total image data is too large for Firestore (max ~850KB). Use image URLs for extra gallery shots.', 'error');
      return;
    }

    const tags = tagsInput
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);
    const includedItems = includedItemsInput
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);
    const sizes = sizesInput
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const colors = colorsInput
      .split(',')
      .map((c) => c.trim())
      .filter(Boolean);
    const specifications = specsInput
      .split('\n')
      .map((line) => {
        const idx = line.indexOf(':');
        if (idx === -1) return null;
        const label = line.slice(0, idx).trim();
        const value = line.slice(idx + 1).trim();
        return label && value ? { label, value } : null;
      })
      .filter((s): s is { label: string; value: string } => Boolean(s));

    const payload: Omit<Product, 'id'> = {
      name: editingProduct.name.trim(),
      price: Number(editingProduct.price),
      salePrice:
        editingProduct.salePrice && Number(editingProduct.salePrice) > 0
          ? Number(editingProduct.salePrice)
          : undefined,
      description: editingProduct.description?.trim() || '',
      category: editingProduct.category || categories[0]?.name || 'Perfumes',
      subcategory: editingProduct.subcategory?.trim() || '',
      occasion: editingProduct.occasion?.trim() || '',
      seasonalCollection: editingProduct.seasonalCollection?.trim() || '',
      stock: Math.max(0, Number(editingProduct.stock ?? 0)),
      lowStockThreshold: Math.max(0, Number(editingProduct.lowStockThreshold ?? 5)),
      sku: editingProduct.sku?.trim() || '',
      imageUrl: editingProduct.imageUrl?.trim() || '/images/hero-luxury-atelier.jpg',
      images: (editingProduct.images || []).filter(Boolean),
      isActive: editingProduct.isActive !== false,
      isFeatured: Boolean(editingProduct.isFeatured),
      isBestSeller: Boolean(editingProduct.isBestSeller),
      isNewArrival: Boolean(editingProduct.isNewArrival),
      isTrending: Boolean(editingProduct.isTrending),
      isRecommended: Boolean(editingProduct.isRecommended),
      isPersonalized: Boolean(editingProduct.isPersonalized),
      isGiftBoxEligible: editingProduct.isGiftBoxEligible !== false,
      isOnSale: Boolean(editingProduct.isOnSale),
      badge: editingProduct.badge?.trim() || '',
      tags,
      includedItems,
      sizes,
      colors,
      specifications,
      seoTitle: editingProduct.seoTitle?.trim() || '',
      seoDescription: editingProduct.seoDescription?.trim() || '',
      imageAlt: editingProduct.imageAlt?.trim() || '',
    };

    setProductSaving(true);
    try {
      await saveProduct(payload, editingProduct.id);
      showToast(
        editingProduct.id ? 'Product updated.' : 'Product added to catalog.',
        'success'
      );
      setEditingProduct(null);
    } catch (err: any) {
      showToast(err?.message || 'Failed to save product.', 'error');
    } finally {
      setProductSaving(false);
    }
  };

  const handleDeleteProduct = async (prod: Product) => {
    const ok = await confirmAction({
      title: `Delete "${prod.name}"?`,
      message: 'This product will be permanently removed from the store catalog.',
      confirmText: 'Delete',
      danger: true,
    });
    if (!ok) return;
    try {
      await deleteProductItem(prod.id);
      showToast('Product deleted.', 'success');
    } catch (err: any) {
      showToast(err?.message || 'Failed to delete product.', 'error');
    }
  };

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCategory?.name) {
      showToast('Category name is required.', 'error');
      return;
    }
    const subcategories = subcategoriesInput
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    try {
      await saveCategory(
        {
          name: editingCategory.name.trim(),
          slug: editingCategory.slug?.trim() || slugify(editingCategory.name),
          description: editingCategory.description?.trim() || '',
          imageUrl: editingCategory.imageUrl?.trim() || '/images/hero-luxury-atelier.jpg',
          subcategories,
          order: Number(editingCategory.order ?? categories.length + 1),
          isActive: editingCategory.isActive !== false,
          isFeatured: Boolean(editingCategory.isFeatured),
          seoTitle: editingCategory.seoTitle?.trim() || '',
          seoDescription: editingCategory.seoDescription?.trim() || '',
          imageAlt: editingCategory.imageAlt?.trim() || '',
        },
        editingCategory.id
      );
      showToast('Category saved.', 'success');
      setEditingCategory(null);
    } catch (err: any) {
      showToast(err?.message || 'Failed to save category.', 'error');
    }
  };

  const handleSaveOccasion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingOccasion?.name) {
      showToast('Occasion name is required.', 'error');
      return;
    }
    try {
      await saveOccasion(
        {
          name: editingOccasion.name.trim(),
          slug: editingOccasion.slug?.trim() || slugify(editingOccasion.name),
          description: editingOccasion.description?.trim() || '',
          badge: editingOccasion.badge?.trim() || '',
          imageUrl: editingOccasion.imageUrl?.trim() || '/images/hero-celebration-gifts.jpg',
          order: editingOccasion.order ?? occasions.length + 1,
          isActive: editingOccasion.isActive !== false,
        },
        editingOccasion.id
      );
      showToast('Occasion saved.', 'success');
      setEditingOccasion(null);
    } catch (err: any) {
      showToast(err?.message || 'Failed to save occasion.', 'error');
    }
  };

  const handleSaveGiftBox = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingBox?.name || editingBox.price === undefined) {
      showToast('Gift box name and price are required.', 'error');
      return;
    }
    setSavingBox(true);
    try {
      await saveGiftBox(
        {
          name: editingBox.name.trim(),
          price: Number(editingBox.price),
          description: editingBox.description?.trim() || '',
          color: editingBox.color?.trim() || 'Obsidian Gold',
          dimensions: editingBox.dimensions?.trim() || '',
          imageUrl: editingBox.imageUrl?.trim() || '/images/hero-custom-giftbox.jpg',
          isActive: editingBox.isActive !== false,
          order: editingBox.order ?? giftBoxes.length + 1,
        },
        editingBox.id
      );
      showToast('Gift box saved.', 'success');
      setEditingBox(null);
    } catch (err: any) {
      showToast(err?.message || 'Failed to save gift box.', 'error');
    } finally {
      setSavingBox(false);
    }
  };

  const handleDeleteGiftBox = async (box: GiftBox) => {
    if (!box?.id) return;
    const ok = await confirmAction({
      title: `Delete gift box "${box.name}"?`,
      message: 'This packaging option will be permanently deleted from Firestore.',
      confirmText: 'Delete',
      danger: true,
    });
    if (!ok) return;
    setDeletingBoxId(box.id);
    try {
      await deleteGiftBoxItem(box.id);
      showToast('Gift box deleted successfully.', 'success');
    } catch (err: any) {
      showToast(err?.message || 'Failed to delete gift box.', 'error');
    } finally {
      setDeletingBoxId(null);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      await updateSettings({
        storeName: settingsForm.storeName,
        tagline: settingsForm.tagline,
        whatsappNumber: settingsForm.whatsappNumber,
        whatsappHelpEnabled: settingsForm.whatsappHelpEnabled,
        whatsappHelpButtonText: settingsForm.whatsappHelpButtonText,
        whatsappHelpMessage: settingsForm.whatsappHelpMessage,
        deliveryCharges: Number(settingsForm.deliveryCharges) || 0,
        freeDeliveryThreshold: Number(settingsForm.freeDeliveryThreshold) || 0,
        estimatedDeliveryDays: settingsForm.estimatedDeliveryDays,
        address: settingsForm.address,
        announcement: settingsForm.announcement,
        announcements: settingsForm.announcements,
      });
      showToast('Store & WhatsApp settings saved.', 'success');
    } catch (err: any) {
      showToast(err?.message || 'Failed to save settings.', 'error');
    } finally {
      setSavingSettings(false);
    }
  };

  const navGroups: { label: string; items: { id: AdminTabId; label: string; icon: React.ReactNode; badge?: number }[] }[] = [
    {
      label: 'Operations',
      items: [
        { id: 'overview', label: 'Overview', icon: <LayoutDashboard className="w-4 h-4" /> },
        { id: 'orders', label: 'Orders', icon: <ShoppingBag className="w-4 h-4" />, badge: kpis.pendingOrders || undefined },
        { id: 'customers', label: 'Customers', icon: <Users className="w-4 h-4" /> },
        { id: 'messages', label: 'Contact Messages', icon: <Mail className="w-4 h-4" /> },
      ],
    },
    {
      label: 'Catalog',
      items: [
        { id: 'products', label: 'Products', icon: <Package className="w-4 h-4" />, badge: safeProducts.length || undefined },
        { id: 'inventory', label: 'Inventory', icon: <Warehouse className="w-4 h-4" />, badge: kpis.lowStock || undefined },
        { id: 'categories', label: 'Categories', icon: <FolderTree className="w-4 h-4" /> },
        { id: 'occasions', label: 'Occasions', icon: <CalendarHeart className="w-4 h-4" /> },
        { id: 'giftboxes', label: 'Gift Boxes', icon: <Gift className="w-4 h-4" /> },
      ],
    },
    {
      label: 'Growth & Design',
      items: [
        { id: 'brand', label: 'Brand & Theme', icon: <Crown className="w-4 h-4" /> },
        { id: 'homepage', label: 'Homepage & Motion', icon: <Layers className="w-4 h-4" /> },
        { id: 'navseo', label: 'Navigation, SEO & Mail', icon: <Globe className="w-4 h-4" /> },
        { id: 'coupons', label: 'Coupons', icon: <TicketPercent className="w-4 h-4" />, badge: safeCoupons.length || undefined },
      ],
    },
    {
      label: 'Content',
      items: [
        { id: 'reviews', label: 'Reviews', icon: <MessageSquareQuote className="w-4 h-4" /> },
        { id: 'blogs', label: 'Journal', icon: <BookOpen className="w-4 h-4" /> },
        { id: 'faqs', label: 'FAQs', icon: <HelpCircle className="w-4 h-4" /> },
        { id: 'policies', label: 'Policies & Story', icon: <FileText className="w-4 h-4" /> },
      ],
    },
    {
      label: 'Settings',
      items: [
        { id: 'payments', label: 'Payments & Gateways', icon: <CreditCard className="w-4 h-4" /> },
        { id: 'whatsapp', label: 'WhatsApp & Store', icon: <PhoneCall className="w-4 h-4" /> },
        { id: 'security', label: 'Security & PIN', icon: <ShieldCheck className="w-4 h-4" /> },
      ],
    },
  ];

  const announcements: AnnouncementItem[] = Array.isArray(settingsForm?.announcements)
    ? settingsForm.announcements
    : [];

  return (
    <div className="min-h-screen bg-[#f6f3ed] text-[#0A0A0A] flex">
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/60 z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* SIDEBAR */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-50 h-screen w-64 bg-[#0A0A0A] text-[#faf7f2] border-r border-[#D89682]/20 flex flex-col transition-transform duration-200 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="px-5 py-5 border-b border-white/10 flex items-center justify-between">
          <BrandLogo variant="light" size="sm" showWordmark showTagline />
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden text-stone-400 hover:text-[#D89682] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
          {navGroups.map((group) => (
            <div key={group.label} className="space-y-1">
              <p className="px-3 text-[10px] font-bold uppercase tracking-[0.2em] text-stone-500 mb-1.5">
                {group.label}
              </p>
              {group.items.map((item) => {
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveTab(item.id);
                      setSidebarOpen(false);
                    }}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                      isActive
                        ? 'bg-gold-gradient text-[#0A0A0A] shadow-sm'
                        : 'text-stone-300 hover:bg-white/5 hover:text-[#D89682]'
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      {item.icon}
                      <span>{item.label}</span>
                    </span>
                    {item.badge !== undefined && (
                      <span
                        className={`text-[10px] font-bold px-1.5 py-0.5 rounded tabular-nums ${
                          isActive
                            ? 'bg-[#0A0A0A]/15 text-[#0A0A0A]'
                            : 'bg-white/10 text-[#D89682]'
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="p-3 border-t border-white/10 space-y-2">
          <button
            type="button"
            onClick={onExitAdmin}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-xs font-semibold text-stone-200 transition-colors cursor-pointer"
          >
            <ExternalLink className="w-3.5 h-3.5 text-[#D89682]" />
            <span>View Storefront</span>
          </button>
          <button
            type="button"
            onClick={async () => {
              await exitAdminKeyMode();
              onExitAdmin();
            }}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-stone-400 hover:text-rose-400 transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Lock Session</span>
          </button>
        </div>
      </aside>

      {/* MAIN CONTENT */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 bg-[#0A0A0A]/95 backdrop-blur-md text-[#faf7f2] border-b border-[#D89682]/20 px-4 sm:px-6 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg bg-white/5 text-[#D89682] cursor-pointer"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div>
              <h1 className="font-display text-sm sm:text-base font-bold tracking-wider uppercase text-[#faf7f2]">
                Admin Control Panel
              </h1>
              <p className="text-[11px] text-stone-400">
                {user?.email ? `Signed in: ${user.email}` : 'PIN session unlocked'}
              </p>
            </div>
          </div>

          {!isFirebaseAdmin && (
            <button
              type="button"
              onClick={() => signInWithGoogle()}
              className="px-3 py-1.5 rounded-lg bg-[#D89682] text-[#0A0A0A] text-[11px] font-bold uppercase tracking-wider cursor-pointer shrink-0"
            >
              Sign in Google Admin
            </button>
          )}
        </header>

        {/* Connection Notice (Admin only — public storefront stays clean) */}
        {(isTemporarilyUnavailable || firestoreError) && (
          <div className="px-4 sm:px-6 pt-4">
            <div className="p-3 rounded-xl bg-amber-50 border border-amber-300 text-amber-900 text-xs flex items-center gap-2">
              {isTemporarilyUnavailable ? (
                <WifiOff className="w-4 h-4 text-amber-600 shrink-0" />
              ) : (
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
              )}
              <span>{firestoreError || connectionNotice}</span>
            </div>
          </div>
        )}

        {/* Workspace */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1400px] w-full mx-auto">
          <ErrorBoundary
            resetKey={activeTab}
            fallbackTitle="Admin Section Unavailable"
            fallbackDescription="This dashboard tab ran into an unexpected display error. Try again or switch to another section."
            onReturnHome={onExitAdmin}
          >
          {/* OVERVIEW */}
          {activeTab === 'overview' && (
            <div className="space-y-8">
              <div>
                <h2 className="font-display text-2xl font-bold text-[#0A0A0A]">
                  Welcome back to MINAL KHAN
                </h2>
                <p className="text-xs text-stone-500 mt-1">
                  Manage products, bespoke gift boxes, orders, promotions, animations, payments, and WhatsApp concierge from one place.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="p-5 rounded-2xl bg-[#0A0A0A] text-[#faf7f2] border border-[#D89682]/30 space-y-1">
                  <span className="text-[11px] uppercase tracking-widest text-[#D89682]">Revenue</span>
                  <p className="font-display text-2xl font-bold tabular-nums">
                    PKR {kpis.totalRevenue.toLocaleString()}
                  </p>
                  <p className="text-[11px] text-stone-400">Excludes cancelled orders</p>
                </div>
                <div className="p-5 rounded-2xl bg-white border border-stone-200 space-y-1">
                  <span className="text-[11px] uppercase tracking-widest text-stone-500">Orders</span>
                  <p className="font-display text-2xl font-bold text-[#0A0A0A] tabular-nums">
                    {safeOrders.length} <span className="text-sm font-medium text-amber-700">({kpis.pendingOrders} pending)</span>
                  </p>
                  <p className="text-[11px] text-stone-500">Website COD, Online & WhatsApp orders</p>
                </div>
                <div className="p-5 rounded-2xl bg-white border border-stone-200 space-y-1">
                  <span className="text-[11px] uppercase tracking-widest text-stone-500">Catalog Products</span>
                  <p className="font-display text-2xl font-bold text-[#0A0A0A] tabular-nums">
                    {products.length}
                  </p>
                  <p className="text-[11px] text-stone-500">{kpis.lowStock} low stock alert(s)</p>
                </div>
                <div className="p-5 rounded-2xl bg-white border border-stone-200 space-y-1">
                  <span className="text-[11px] uppercase tracking-widest text-stone-500">Content Items</span>
                  <p className="font-display text-2xl font-bold text-[#0A0A0A] tabular-nums">
                    {reviews.length + blogs.length + faqs.length}
                  </p>
                  <p className="text-[11px] text-stone-500">
                    {reviews.length} reviews · {blogs.length} posts · {faqs.length} FAQs
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                {[
                  { label: 'Add New Product', action: () => { setActiveTab('products'); openProductEditor(); } },
                  { label: 'Manage Homepage & Motion', action: () => setActiveTab('homepage') },
                  { label: 'View Orders & WhatsApp', action: () => setActiveTab('orders') },
                  { label: 'Payments & Gateways', action: () => setActiveTab('payments') },
                ].map((q) => (
                  <button
                    key={q.label}
                    type="button"
                    onClick={q.action}
                    className="p-4 rounded-xl bg-white border border-stone-200 hover:border-[#D89682] text-left font-bold text-[#0A0A0A] transition-colors cursor-pointer"
                  >
                    {q.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* PRODUCTS */}
          {activeTab === 'products' && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-stone-200">
                <div>
                  <h2 className="font-display text-xl font-bold text-[#0A0A0A]">
                    Products ({products.length})
                  </h2>
                  <p className="text-xs text-stone-500">
                    Manage catalog items, pricing, sale prices, subcategories, galleries, stock, and tags.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => openProductEditor()}
                  className="px-4 py-2.5 bg-[#0A0A0A] text-[#D89682] text-xs font-bold uppercase tracking-wider rounded-xl flex items-center gap-1.5 hover:bg-[#1b1814] cursor-pointer self-start sm:self-auto"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Product</span>
                </button>
              </div>

              <div className="relative max-w-md">
                <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={productSearch}
                  onChange={(e) => setProductSearch(e.target.value)}
                  placeholder="Search by name, category, subcategory, or SKU…"
                  className="w-full pl-10 pr-4 py-2.5 bg-white border border-stone-200 rounded-xl text-xs outline-none focus:border-[#D89682]"
                />
              </div>

              {filteredProducts.length === 0 ? (
                <div className="p-10 bg-white rounded-2xl border border-stone-200 text-center text-xs text-stone-500">
                  No products found.
                </div>
              ) : (
                <div className="bg-white rounded-2xl border border-stone-200 overflow-x-auto">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-[#0A0A0A] text-[#D89682] uppercase tracking-wider text-[10px]">
                      <tr>
                        <th className="px-4 py-3">Product</th>
                        <th className="px-4 py-3">Category</th>
                        <th className="px-4 py-3">Price</th>
                        <th className="px-4 py-3">Stock</th>
                        <th className="px-4 py-3">Status</th>
                        <th className="px-4 py-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-100">
                      {filteredProducts.map((p) => (
                        <tr key={p.id} className="hover:bg-[#faf7f2]">
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-3">
                              <img
                                src={p.imageUrl}
                                alt={p.name}
                                className="w-11 h-11 rounded-lg object-cover bg-stone-100 shrink-0"
                              />
                              <div>
                                <p className="font-bold text-[#0A0A0A] line-clamp-1">{p.name}</p>
                                <p className="text-[11px] text-stone-400">
                                  {p.sku || 'No SKU'}
                                  {p.badge ? ` · ${p.badge}` : ''}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <span className="font-medium text-stone-800">{p.category}</span>
                            {p.subcategory && (
                              <span className="block text-[11px] text-stone-400">
                                {p.subcategory}
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-3 tabular-nums">
                            {Number(p.salePrice) > 0 ? (
                              <div>
                                <span className="font-bold text-[#0A0A0A]">
                                  PKR {Number(p.salePrice || 0).toLocaleString()}
                                </span>
                                <span className="block text-[10px] text-stone-400 line-through">
                                  PKR {Number(p.price || 0).toLocaleString()}
                                </span>
                              </div>
                            ) : (
                              <span className="font-bold text-[#0A0A0A]">
                                PKR {Number(p.price || 0).toLocaleString()}
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-3 tabular-nums">
                            <span
                              className={`px-2 py-0.5 rounded text-[11px] font-bold ${
                                p.stock <= (p.lowStockThreshold ?? 5)
                                  ? 'bg-rose-50 text-rose-700'
                                  : 'bg-stone-100 text-stone-700'
                              }`}
                            >
                              {p.stock}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <span
                              className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                                p.isActive
                                  ? 'bg-[#0A0A0A] text-[#D89682]'
                                  : 'bg-stone-200 text-stone-600'
                              }`}
                            >
                              {p.isActive ? 'Active' : 'Hidden'}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-right">
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => openProductEditor(p)}
                                className="p-1.5 text-stone-600 hover:text-[#0A0A0A] rounded-lg hover:bg-stone-100 cursor-pointer"
                                title="Edit product"
                              >
                                <Edit2 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteProduct(p)}
                                className="p-1.5 text-rose-500 hover:text-rose-700 rounded-lg hover:bg-rose-50 cursor-pointer"
                                title="Delete product"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* INVENTORY */}
          {activeTab === 'inventory' && (
            <div className="space-y-6">
              <div className="pb-4 border-b border-stone-200">
                <h2 className="font-display text-xl font-bold text-[#0A0A0A]">
                  Inventory & Stock Alerts
                </h2>
                <p className="text-xs text-stone-500">
                  Update individual product stock quantities directly with minimal database writes.
                </p>
              </div>

              <div className="bg-white rounded-2xl border border-stone-200 divide-y divide-stone-100 overflow-hidden">
                {products.map((p) => {
                  const draft = stockDrafts[p.id] ?? p.stock;
                  const isLow = p.stock <= (p.lowStockThreshold ?? 5);
                  return (
                    <div
                      key={p.id}
                      className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3">
                        <img
                          src={p.imageUrl}
                          alt={p.name}
                          className="w-10 h-10 rounded-lg object-cover bg-stone-100 shrink-0"
                        />
                        <div>
                          <p className="font-bold text-xs text-[#0A0A0A]">{p.name}</p>
                          <p className="text-[11px] text-stone-500">
                            {p.category} ·{' '}
                            <span className={isLow ? 'text-rose-600 font-semibold' : ''}>
                              {isLow ? 'Low Stock' : 'In Stock'} ({p.stock})
                            </span>
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 self-end sm:self-center">
                        <input
                          type="number"
                          min={0}
                          value={draft}
                          onChange={(e) =>
                            setStockDrafts((prev) => ({
                              ...prev,
                              [p.id]: Math.max(0, Number(e.target.value)),
                            }))
                          }
                          className="w-20 px-2.5 py-1.5 bg-[#faf7f2] border border-stone-300 rounded-lg text-xs font-mono tabular-nums outline-none"
                        />
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              await updateStock(p.id, draft);
                              showToast(`Stock updated for ${p.name}.`, 'success');
                            } catch (err: any) {
                              showToast(err?.message || 'Failed to update stock.', 'error');
                            }
                          }}
                          className="px-3.5 py-1.5 bg-[#0A0A0A] text-[#D89682] rounded-lg text-xs font-bold cursor-pointer"
                        >
                          Update
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* CATEGORIES */}
          {activeTab === 'categories' && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-stone-200">
                <div>
                  <h2 className="font-display text-xl font-bold text-[#0A0A0A]">
                    Categories & Subcategories ({categories.length})
                  </h2>
                  <p className="text-xs text-stone-500">
                    Organize your catalog with parent categories and comma-separated subcategories.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setEditingCategory({
                      name: '',
                      slug: '',
                      description: '',
                      imageUrl: '/images/hero-luxury-atelier.jpg',
                      subcategories: [],
                      isActive: true,
                    });
                    setSubcategoriesInput('');
                  }}
                  className="px-4 py-2 bg-[#0A0A0A] text-[#D89682] text-xs font-bold uppercase tracking-wider rounded-xl flex items-center gap-1.5 cursor-pointer self-start sm:self-auto"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Category</span>
                </button>
              </div>

              {editingCategory && (
                <form
                  onSubmit={handleSaveCategory}
                  className="p-5 bg-[#faf7f2] rounded-2xl border border-[#D89682]/40 space-y-4 text-xs"
                >
                  <div className="flex items-center justify-between pb-2 border-b border-[#e5dfd3]">
                    <span className="font-bold uppercase tracking-wider text-[#0A0A0A]">
                      {editingCategory.id ? 'Edit Category' : 'New Category'}
                    </span>
                    <button
                      type="button"
                      onClick={() => setEditingCategory(null)}
                      className="text-stone-400 hover:text-stone-700 cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block font-semibold mb-1">Name *</label>
                      <input
                        type="text"
                        required
                        value={editingCategory.name || ''}
                        onChange={(e) =>
                          setEditingCategory({ ...editingCategory, name: e.target.value })
                        }
                        className="w-full px-3 py-2 bg-white border border-stone-300 rounded-xl outline-none"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold mb-1">Image URL</label>
                      <input
                        type="text"
                        value={editingCategory.imageUrl || ''}
                        onChange={(e) =>
                          setEditingCategory({ ...editingCategory, imageUrl: e.target.value })
                        }
                        className="w-full px-3 py-2 bg-white border border-stone-300 rounded-xl outline-none"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block font-semibold mb-1">
                        Subcategories (comma-separated)
                      </label>
                      <input
                        type="text"
                        value={subcategoriesInput}
                        onChange={(e) => setSubcategoriesInput(e.target.value)}
                        placeholder="e.g. Oud & Attars, Eau de Parfum, Gift Sets"
                        className="w-full px-3 py-2 bg-white border border-stone-300 rounded-xl outline-none"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block font-semibold mb-1">Description</label>
                      <textarea
                        rows={2}
                        value={editingCategory.description || ''}
                        onChange={(e) =>
                          setEditingCategory({ ...editingCategory, description: e.target.value })
                        }
                        className="w-full px-3 py-2 bg-white border border-stone-300 rounded-xl outline-none"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold mb-1">Display Order</label>
                      <input
                        type="number"
                        min={1}
                        value={editingCategory.order ?? categories.length + 1}
                        onChange={(e) =>
                          setEditingCategory({ ...editingCategory, order: Number(e.target.value) })
                        }
                        className="w-full px-3 py-2 bg-white border border-stone-300 rounded-xl outline-none"
                      />
                    </div>
                    <div className="flex flex-wrap items-center gap-4 pt-4">
                      <label className="inline-flex items-center gap-2 font-semibold text-stone-700 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={editingCategory.isActive !== false}
                          onChange={(e) =>
                            setEditingCategory({ ...editingCategory, isActive: e.target.checked })
                          }
                          className="accent-[#0A0A0A]"
                        />
                        <span>Visible in Store</span>
                      </label>
                      <label className="inline-flex items-center gap-2 font-semibold text-stone-700 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={Boolean(editingCategory.isFeatured)}
                          onChange={(e) =>
                            setEditingCategory({ ...editingCategory, isFeatured: e.target.checked })
                          }
                          className="accent-[#0A0A0A]"
                        />
                        <span>Featured</span>
                      </label>
                    </div>
                    <div className="sm:col-span-2 pt-3 border-t border-stone-200/80 grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block font-semibold text-stone-700 mb-1">SEO Title (Optional)</label>
                        <input
                          type="text"
                          value={editingCategory.seoTitle || ''}
                          onChange={(e) =>
                            setEditingCategory({ ...editingCategory, seoTitle: e.target.value })
                          }
                          placeholder={`${editingCategory.name || 'Category'} | MINAL KHAN`}
                          className="w-full px-3 py-2 bg-white border border-stone-300 rounded-xl outline-none"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-stone-700 mb-1">Image Alt Text (SEO)</label>
                        <input
                          type="text"
                          value={editingCategory.imageAlt || ''}
                          onChange={(e) =>
                            setEditingCategory({ ...editingCategory, imageAlt: e.target.value })
                          }
                          placeholder={`Describe ${editingCategory.name || 'category'} banner image`}
                          className="w-full px-3 py-2 bg-white border border-stone-300 rounded-xl outline-none"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block font-semibold text-stone-700 mb-1">SEO Meta Description (Optional)</label>
                        <input
                          type="text"
                          value={editingCategory.seoDescription || ''}
                          onChange={(e) =>
                            setEditingCategory({ ...editingCategory, seoDescription: e.target.value })
                          }
                          placeholder="Concise 120-160 character summary for Google search results"
                          className="w-full px-3 py-2 bg-white border border-stone-300 rounded-xl outline-none"
                        />
                      </div>
                    </div>
                  </div>
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setEditingCategory(null)}
                      className="px-4 py-2 bg-stone-200 rounded-xl font-semibold cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="px-5 py-2 bg-[#0A0A0A] text-[#D89682] rounded-xl font-bold uppercase tracking-wider cursor-pointer"
                    >
                      Save Category
                    </button>
                  </div>
                </form>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {categories.map((cat) => (
                  <div
                    key={cat.id}
                    className={`bg-white rounded-2xl border p-4 flex flex-col justify-between gap-3 ${
                      cat.isActive === false ? 'border-stone-200 opacity-60' : 'border-stone-200'
                    }`}
                  >
                    <div className="flex gap-3">
                      <img
                        src={cat.imageUrl || '/images/hero-luxury-atelier.jpg'}
                        alt={cat.name}
                        className="w-14 h-14 rounded-xl object-cover shrink-0 bg-stone-100"
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <h4 className="font-bold text-sm text-[#0A0A0A] truncate">{cat.name}</h4>
                          {cat.isFeatured && (
                            <span className="text-[9px] px-1.5 py-0.5 rounded bg-[#0A0A0A] text-[#D89682] font-bold uppercase">
                              Featured
                            </span>
                          )}
                          {cat.isActive === false && (
                            <span className="text-[9px] px-1.5 py-0.5 rounded bg-stone-200 text-stone-600 font-bold uppercase">
                              Hidden
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-stone-500 line-clamp-2">{cat.description}</p>
                        {cat.subcategories && cat.subcategories.length > 0 && (
                          <div className="flex flex-wrap gap-1 mt-2">
                            {cat.subcategories.map((sub) => (
                              <span
                                key={sub}
                                className="text-[10px] px-2 py-0.5 rounded bg-[#faf7f2] border border-stone-200 text-stone-600"
                              >
                                {sub}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="flex justify-end gap-1 pt-2 border-t border-stone-100">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingCategory(cat);
                          setSubcategoriesInput((cat.subcategories || []).join(', '));
                        }}
                        className="p-1.5 text-stone-600 hover:text-[#0A0A0A] rounded-lg hover:bg-stone-100 cursor-pointer"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          const ok = await confirmAction({
                            title: `Delete category "${cat.name}"?`,
                            message: 'Existing products will keep their category text until edited.',
                            confirmText: 'Delete',
                            danger: true,
                          });
                          if (!ok) return;
                          await deleteCategoryItem(cat.id);
                          showToast('Category deleted.', 'success');
                        }}
                        className="p-1.5 text-rose-500 hover:text-rose-700 rounded-lg hover:bg-rose-50 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* OCCASIONS */}
          {activeTab === 'occasions' && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-stone-200">
                <div>
                  <h2 className="font-display text-xl font-bold text-[#0A0A0A]">
                    Occasions ({occasions.length})
                  </h2>
                  <p className="text-xs text-stone-500">
                    Manage gifting occasions such as Anniversaries, Weddings, Birthdays, and Eid.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setEditingOccasion({
                      name: '',
                      slug: '',
                      description: '',
                      badge: '',
                      imageUrl: '/images/hero-celebration-gifts.jpg',
                      isActive: true,
                    })
                  }
                  className="px-4 py-2 bg-[#0A0A0A] text-[#D89682] text-xs font-bold uppercase tracking-wider rounded-xl flex items-center gap-1.5 cursor-pointer self-start sm:self-auto"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Occasion</span>
                </button>
              </div>

              {editingOccasion && (
                <form
                  onSubmit={handleSaveOccasion}
                  className="p-5 bg-[#faf7f2] rounded-2xl border border-[#D89682]/40 space-y-4 text-xs"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block font-semibold mb-1">Name *</label>
                      <input
                        type="text"
                        required
                        value={editingOccasion.name || ''}
                        onChange={(e) =>
                          setEditingOccasion({ ...editingOccasion, name: e.target.value })
                        }
                        className="w-full px-3 py-2 bg-white border border-stone-300 rounded-xl outline-none"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold mb-1">Badge (Optional)</label>
                      <input
                        type="text"
                        value={editingOccasion.badge || ''}
                        onChange={(e) =>
                          setEditingOccasion({ ...editingOccasion, badge: e.target.value })
                        }
                        className="w-full px-3 py-2 bg-white border border-stone-300 rounded-xl outline-none"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block font-semibold mb-1">Image URL</label>
                      <input
                        type="text"
                        value={editingOccasion.imageUrl || ''}
                        onChange={(e) =>
                          setEditingOccasion({ ...editingOccasion, imageUrl: e.target.value })
                        }
                        className="w-full px-3 py-2 bg-white border border-stone-300 rounded-xl outline-none"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block font-semibold mb-1">Description</label>
                      <textarea
                        rows={2}
                        value={editingOccasion.description || ''}
                        onChange={(e) =>
                          setEditingOccasion({ ...editingOccasion, description: e.target.value })
                        }
                        className="w-full px-3 py-2 bg-white border border-stone-300 rounded-xl outline-none"
                      />
                    </div>
                  </div>
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setEditingOccasion(null)}
                      className="px-4 py-2 bg-stone-200 rounded-xl font-semibold cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="px-5 py-2 bg-[#0A0A0A] text-[#D89682] rounded-xl font-bold uppercase tracking-wider cursor-pointer"
                    >
                      Save Occasion
                    </button>
                  </div>
                </form>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {occasions.map((occ) => (
                  <div
                    key={occ.id}
                    className="bg-white rounded-2xl border border-stone-200 p-4 flex flex-col justify-between gap-3"
                  >
                    <div className="flex gap-3">
                      <img
                        src={occ.imageUrl || '/images/hero-celebration-gifts.jpg'}
                        alt={occ.name}
                        className="w-14 h-14 rounded-xl object-cover shrink-0 bg-stone-100"
                      />
                      <div>
                        <h4 className="font-bold text-sm text-[#0A0A0A]">{occ.name}</h4>
                        <p className="text-[11px] text-stone-500 line-clamp-2">{occ.description}</p>
                      </div>
                    </div>
                    <div className="flex justify-end gap-1 pt-2 border-t border-stone-100">
                      <button
                        type="button"
                        onClick={() => setEditingOccasion(occ)}
                        className="p-1.5 text-stone-600 hover:text-[#0A0A0A] rounded-lg hover:bg-stone-100 cursor-pointer"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          const ok = await confirmAction({
                            title: `Delete occasion "${occ.name}"?`,
                            message: 'This occasion will be removed from navigation and filters.',
                            confirmText: 'Delete',
                            danger: true,
                          });
                          if (!ok) return;
                          await deleteOccasionItem(occ.id);
                          showToast('Occasion deleted.', 'success');
                        }}
                        className="p-1.5 text-rose-500 hover:text-rose-700 rounded-lg hover:bg-rose-50 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* GIFT BOXES */}
          {activeTab === 'giftboxes' && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-stone-200">
                <div>
                  <h2 className="font-display text-xl font-bold text-[#0A0A0A]">
                    Keepsake Gift Boxes ({giftBoxes.length})
                  </h2>
                  <p className="text-xs text-stone-500">
                    Packaging options available inside the bespoke Gift Box Builder.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setEditingBox({
                      name: '',
                      price: 1200,
                      color: 'Obsidian Gold',
                      dimensions: '12 x 9 x 4 in',
                      description: '',
                      imageUrl: '/images/hero-custom-giftbox.jpg',
                      isActive: true,
                    })
                  }
                  className="px-4 py-2 bg-[#0A0A0A] text-[#D89682] text-xs font-bold uppercase tracking-wider rounded-xl flex items-center gap-1.5 cursor-pointer self-start sm:self-auto"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Gift Box</span>
                </button>
              </div>

              {editingBox && (
                <form
                  onSubmit={handleSaveGiftBox}
                  className="p-5 bg-[#faf7f2] rounded-2xl border border-[#D89682]/40 space-y-4 text-xs"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block font-semibold mb-1">Box Name *</label>
                      <input
                        type="text"
                        required
                        value={editingBox.name || ''}
                        onChange={(e) => setEditingBox({ ...editingBox, name: e.target.value })}
                        className="w-full px-3 py-2 bg-white border border-stone-300 rounded-xl outline-none"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold mb-1">Price (PKR) *</label>
                      <input
                        type="number"
                        required
                        min={0}
                        value={editingBox.price ?? 0}
                        onChange={(e) =>
                          setEditingBox({ ...editingBox, price: Number(e.target.value) })
                        }
                        className="w-full px-3 py-2 bg-white border border-stone-300 rounded-xl outline-none"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold mb-1">Color / Finish</label>
                      <input
                        type="text"
                        value={editingBox.color || ''}
                        onChange={(e) => setEditingBox({ ...editingBox, color: e.target.value })}
                        className="w-full px-3 py-2 bg-white border border-stone-300 rounded-xl outline-none"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold mb-1">Dimensions</label>
                      <input
                        type="text"
                        value={editingBox.dimensions || ''}
                        onChange={(e) =>
                          setEditingBox({ ...editingBox, dimensions: e.target.value })
                        }
                        className="w-full px-3 py-2 bg-white border border-stone-300 rounded-xl outline-none"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block font-semibold mb-1">Image URL or Upload</label>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={editingBox.imageUrl || ''}
                          onChange={(e) =>
                            setEditingBox({ ...editingBox, imageUrl: e.target.value })
                          }
                          className="flex-1 px-3 py-2 bg-white border border-stone-300 rounded-xl outline-none"
                        />
                        <input
                          ref={boxImageInputRef}
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          className="hidden"
                          onChange={async (e) => {
                            const file = e.target.files?.[0];
                            if (!file) return;
                            try {
                              const res = await processAndCompressImage(file, 800, 800, 0.8);
                              setEditingBox((prev) =>
                                prev ? { ...prev, imageUrl: res.dataUrl } : prev
                              );
                            } catch (err: any) {
                              showToast(err?.message || 'Upload failed.', 'error');
                            }
                          }}
                        />
                        <button
                          type="button"
                          onClick={() => boxImageInputRef.current?.click()}
                          className="px-3 py-2 rounded-xl bg-white border border-stone-300 font-semibold flex items-center gap-1 cursor-pointer"
                        >
                          <Upload className="w-3.5 h-3.5" />
                          <span>Upload</span>
                        </button>
                      </div>
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block font-semibold mb-1">Description</label>
                      <textarea
                        rows={2}
                        value={editingBox.description || ''}
                        onChange={(e) =>
                          setEditingBox({ ...editingBox, description: e.target.value })
                        }
                        className="w-full px-3 py-2 bg-white border border-stone-300 rounded-xl outline-none"
                      />
                    </div>
                  </div>
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setEditingBox(null)}
                      className="px-4 py-2 bg-stone-200 rounded-xl font-semibold cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={savingBox}
                      className="px-5 py-2 bg-[#0A0A0A] text-[#D89682] rounded-xl font-bold uppercase tracking-wider flex items-center gap-1.5 cursor-pointer"
                    >
                      {savingBox && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                      <span>Save Gift Box</span>
                    </button>
                  </div>
                </form>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {giftBoxes.map((box) => (
                  <div
                    key={box.id}
                    className="bg-white rounded-2xl border border-stone-200 overflow-hidden flex flex-col justify-between"
                  >
                    <div>
                      <img
                        src={box.imageUrl || '/images/hero-custom-giftbox.jpg'}
                        alt={box.name}
                        className="w-full h-36 object-cover bg-stone-100"
                      />
                      <div className="p-4 space-y-1">
                        <h4 className="font-bold text-sm text-[#0A0A0A]">{box.name}</h4>
                        <p className="text-xs font-bold text-[#9E5B49] tabular-nums">
                          PKR {Number(box.price).toLocaleString()}
                        </p>
                        <p className="text-[11px] text-stone-500 line-clamp-2">{box.description}</p>
                      </div>
                    </div>
                    <div className="p-3 border-t border-stone-100 flex justify-end gap-1">
                      <button
                        type="button"
                        onClick={() => setEditingBox(box)}
                        className="p-1.5 text-stone-600 hover:text-[#0A0A0A] rounded-lg hover:bg-stone-100 cursor-pointer"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={deletingBoxId === box.id}
                        onClick={() => handleDeleteGiftBox(box)}
                        className="p-1.5 text-rose-500 hover:text-rose-700 rounded-lg hover:bg-rose-50 cursor-pointer disabled:opacity-40"
                      >
                        {deletingBoxId === box.id ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Trash2 className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ORDERS */}
          {activeTab === 'orders' && (
            <div className="space-y-6">
              <div className="pb-4 border-b border-stone-200">
                <h2 className="font-display text-xl font-bold text-[#0A0A0A]">
                  Orders & Payments ({orders.length})
                </h2>
                <p className="text-xs text-stone-500">
                  Review advance transfer receipts, verify online payments, update tracking numbers, and message customers on WhatsApp.
                </p>
              </div>

              <div className="flex flex-wrap gap-2 text-xs">
                {['All', 'New', 'Pending', 'Payment Pending', 'Confirmed', 'Dispatched', 'Delivered', 'Cancelled'].map(
                  (st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setOrderStatusFilter(st)}
                      className={`px-3 py-1.5 rounded-lg font-semibold cursor-pointer ${
                        orderStatusFilter === st
                          ? 'bg-[#0A0A0A] text-[#D89682]'
                          : 'bg-white border border-stone-200 text-stone-600'
                      }`}
                    >
                      {st}
                    </button>
                  )
                )}
              </div>

              {filteredOrders.length === 0 ? (
                <div className="p-10 bg-white rounded-2xl border border-stone-200 text-center text-xs text-stone-500">
                  No orders in this filter.
                </div>
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                  <div className="lg:col-span-2 space-y-3">
                    {filteredOrders.map((ord) => (
                      <div
                        key={ord.id}
                        onClick={() => {
                          setSelectedOrder(ord);
                          setOrderStatusDraft(ord.orderStatus);
                          setTrackingDraft(ord.trackingNumber || '');
                          setCourierDraft(ord.courierPartner || 'TCS');
                          setAdminNotesDraft(ord.adminNotes || '');
                          setPaymentNoteDraft(ord.paymentNote || '');
                        }}
                        className={`p-4 bg-white rounded-2xl border cursor-pointer transition-colors ${
                          selectedOrder?.id === ord.id
                            ? 'border-[#D89682] bg-[#faf7f2]'
                            : 'border-stone-200 hover:border-stone-300'
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <span className="font-mono font-bold text-xs text-[#0A0A0A]">
                              {ord.orderNumber}
                            </span>
                            <span className="ml-2 text-xs text-stone-600">{ord.customerName}</span>
                          </div>
                          <div className="flex items-center gap-1.5 flex-wrap">
                            {(() => {
                              const ps = ord.paymentStatus || 'Pending Verification';
                              const badgeClass =
                                ps === 'Paid' || ps === 'Payment Verified'
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                  : ps === 'Rejected' || ps === 'Payment Rejected'
                                  ? 'bg-rose-50 text-rose-700 border-rose-200'
                                  : 'bg-amber-50 text-amber-800 border-amber-200';
                              return (
                                <span
                                  className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded border ${badgeClass}`}
                                >
                                  {ps}
                                </span>
                              );
                            })()}
                            <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-[#0A0A0A] text-[#D89682]">
                              {ord.orderStatus}
                            </span>
                          </div>
                        </div>
                        <div className="flex flex-wrap items-center justify-between gap-2 mt-2 text-[11px] text-stone-500">
                          <span>
                            {ord.city} · {ord.paymentMethod}
                            {ord.couponCode ? ` · Code: ${ord.couponCode}` : ''}
                          </span>
                          <div className="flex items-center gap-2.5">
                            <a
                              href={`https://wa.me/${sanitizePhoneForWa(
                                ord.whatsappNumber || ord.customerPhone
                              )}?text=${encodeURIComponent(
                                `Assalam-o-Alaikum ${ord.customerName}, update on your MINAL KHAN order ${ord.orderNumber}: Status is now "${ord.orderStatus}".${
                                  ord.trackingNumber
                                    ? ` Tracking (${ord.courierPartner || 'TCS'}): ${ord.trackingNumber}.`
                                    : ''
                                } Thank you for shopping with MINAL KHAN!`
                              )}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              onClick={(e) => e.stopPropagation()}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[10px] font-bold transition-colors"
                              title="Send WhatsApp Update"
                            >
                              <PhoneCall className="w-3 h-3" />
                              <span>Send WhatsApp Update</span>
                            </a>
                            <span className="font-bold text-[#0A0A0A] tabular-nums">
                              PKR {Number(ord.totalAmount).toLocaleString()}
                            </span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Order Inspector */}
                  <div className="bg-white rounded-2xl border border-stone-200 p-5 h-fit space-y-4">
                    {!selectedOrder ? (
                      <p className="text-xs text-stone-500 text-center py-8">
                        Select an order to view items, receipt, tracking, and WhatsApp link.
                      </p>
                    ) : (
                      <>
                        <div className="pb-3 border-b border-stone-100">
                          <h3 className="font-display text-base font-bold text-[#0A0A0A]">
                            {selectedOrder.orderNumber}
                          </h3>
                          <p className="text-xs text-stone-500">
                            {selectedOrder.customerName} · {selectedOrder.customerPhone}
                          </p>
                          <p className="text-[11px] text-stone-400 mt-0.5">
                            {selectedOrder.address}, {selectedOrder.city}
                          </p>
                        </div>

                        <div className="space-y-1.5 text-xs">
                          <p className="font-bold text-stone-700 uppercase tracking-wider text-[10px]">
                            Items ({Array.isArray(selectedOrder.items) ? selectedOrder.items.length : 0})
                          </p>
                          {(Array.isArray(selectedOrder.items) ? selectedOrder.items : []).map((item, idx) => (
                            <div key={idx} className="flex justify-between gap-2 text-stone-700">
                              <span className="line-clamp-1">
                                {item?.quantity || 0}× {item?.name || 'Item'}
                              </span>
                              <span className="tabular-nums font-medium shrink-0">
                                PKR {Number(item?.subtotal || 0).toLocaleString()}
                              </span>
                            </div>
                          ))}
                        </div>

                        {/* Payment Verification Panel */}
                        <div className="p-3.5 rounded-xl bg-[#faf7f2] border border-[#D89682]/35 space-y-3 text-xs">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold text-[#0A0A0A] uppercase tracking-wider text-[10px]">
                              Payment Verification
                            </span>
                            {(() => {
                              const ps = selectedOrder.paymentStatus || 'Pending Verification';
                              const badgeClass =
                                ps === 'Paid' || ps === 'Payment Verified'
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                  : ps === 'Rejected' || ps === 'Payment Rejected'
                                  ? 'bg-rose-50 text-rose-700 border-rose-200'
                                  : 'bg-amber-50 text-amber-800 border-amber-200';
                              return (
                                <span
                                  className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded border ${badgeClass}`}
                                >
                                  {ps}
                                </span>
                              );
                            })()}
                          </div>

                          <div className="flex justify-between text-[11px] text-stone-600">
                            <span>Method: <strong className="text-[#0A0A0A]">{selectedOrder.paymentMethod}</strong></span>
                            <span className="font-bold text-[#0A0A0A] tabular-nums">
                              PKR {Number(selectedOrder.totalAmount).toLocaleString()}
                            </span>
                          </div>

                          {selectedOrder.paymentReceiptUrl ? (
                            <button
                              type="button"
                              onClick={() => setReceiptPreview(selectedOrder.paymentReceiptUrl!)}
                              className="w-full py-2 px-3 rounded-xl bg-white border border-[#D89682]/50 text-xs font-semibold text-[#0A0A0A] flex items-center justify-center gap-1.5 hover:bg-[#fffaf0] cursor-pointer"
                            >
                              <Receipt className="w-3.5 h-3.5 text-[#9E5B49]" />
                              <span>View Payment Receipt</span>
                            </button>
                          ) : (
                            <p className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5">
                              No receipt screenshot attached yet.
                            </p>
                          )}

                          <div>
                            <label className="block font-semibold text-stone-700 mb-1 text-[11px]">
                              Internal Payment Note
                            </label>
                            <textarea
                              rows={2}
                              value={paymentNoteDraft}
                              onChange={(e) => setPaymentNoteDraft(e.target.value)}
                              placeholder="e.g., TID #123456 confirmed on Easypaisa app"
                              className="w-full px-2.5 py-1.5 bg-white border border-stone-300 rounded-lg outline-none text-[11px]"
                            />
                          </div>

                          <div className="grid grid-cols-2 gap-2">
                            <button
                              type="button"
                              disabled={updatingPayment}
                              onClick={async () => {
                                setUpdatingPayment(true);
                                try {
                                  const nextStatus =
                                    selectedOrder.orderStatus === 'Payment Pending'
                                      ? ('Confirmed' as OrderStatus)
                                      : undefined;
                                  const actor = user?.email || 'Admin';
                                  await updateOrderPayment(
                                    selectedOrder.id,
                                    'Paid',
                                    paymentNoteDraft.trim() || 'Payment verified and approved by admin.',
                                    actor,
                                    nextStatus
                                  );
                                  const entry = {
                                    status: 'Paid' as const,
                                    note: paymentNoteDraft.trim() || 'Payment verified and approved by admin.',
                                    at: new Date().toISOString(),
                                    by: actor,
                                  };
                                  setSelectedOrder({
                                    ...selectedOrder,
                                    paymentStatus: 'Paid',
                                    paymentNote: entry.note,
                                    orderStatus: nextStatus || selectedOrder.orderStatus,
                                    paymentHistory: [...(selectedOrder.paymentHistory || []), entry],
                                  });
                                  if (nextStatus) setOrderStatusDraft(nextStatus);
                                  showToast(`Payment approved for ${selectedOrder.orderNumber}.`, 'success');
                                } catch (err: any) {
                                  showToast(err?.message || 'Could not approve payment.', 'error');
                                } finally {
                                  setUpdatingPayment(false);
                                }
                              }}
                              className="py-2 rounded-lg bg-emerald-700 hover:bg-emerald-600 text-white text-[11px] font-bold cursor-pointer disabled:opacity-50"
                            >
                              Approve & Mark Paid
                            </button>
                            <button
                              type="button"
                              disabled={updatingPayment}
                              onClick={async () => {
                                setUpdatingPayment(true);
                                try {
                                  const actor = user?.email || 'Admin';
                                  const note =
                                    paymentNoteDraft.trim() || 'Payment receipt could not be verified.';
                                  await updateOrderPayment(
                                    selectedOrder.id,
                                    'Rejected',
                                    note,
                                    actor
                                  );
                                  const entry = {
                                    status: 'Rejected' as const,
                                    note,
                                    at: new Date().toISOString(),
                                    by: actor,
                                  };
                                  setSelectedOrder({
                                    ...selectedOrder,
                                    paymentStatus: 'Rejected',
                                    paymentNote: note,
                                    paymentHistory: [...(selectedOrder.paymentHistory || []), entry],
                                  });
                                  showToast(`Payment rejected for ${selectedOrder.orderNumber}.`, 'warning');
                                } catch (err: any) {
                                  showToast(err?.message || 'Could not reject payment.', 'error');
                                } finally {
                                  setUpdatingPayment(false);
                                }
                              }}
                              className="py-2 rounded-lg bg-rose-700 hover:bg-rose-600 text-white text-[11px] font-bold cursor-pointer disabled:opacity-50"
                            >
                              Reject Payment
                            </button>
                          </div>

                          {Array.isArray(selectedOrder.paymentHistory) && selectedOrder.paymentHistory.length > 0 && (
                            <div className="pt-2 border-t border-[#e5dfd3] space-y-1.5">
                              <p className="text-[10px] font-bold uppercase tracking-wider text-stone-500">
                                Payment History
                              </p>
                              <div className="space-y-1.5 max-h-32 overflow-y-auto pr-1">
                                {[...selectedOrder.paymentHistory].reverse().map((h, i) => (
                                  <div
                                    key={i}
                                    className="text-[10px] bg-white rounded-lg border border-stone-200 px-2.5 py-1.5"
                                  >
                                    <div className="flex items-center justify-between gap-2 font-bold text-[#0A0A0A]">
                                      <span>{h?.status || 'Updated'}</span>
                                      <span className="text-stone-400 font-normal">
                                        {h?.at ? new Date(h.at).toLocaleDateString() : '—'}
                                      </span>
                                    </div>
                                    <p className="text-stone-600 mt-0.5">{h?.note || ''}</p>
                                    {h?.by && (
                                      <p className="text-stone-400 text-[9px]">By {h.by}</p>
                                    )}
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>

                        <div className="space-y-3 text-xs pt-2 border-t border-stone-100">
                          <div>
                            <label className="block font-semibold text-stone-700 mb-1">Status</label>
                            <select
                              value={orderStatusDraft}
                              onChange={(e) => setOrderStatusDraft(e.target.value as OrderStatus)}
                              className="w-full px-3 py-2 bg-[#faf7f2] border border-stone-300 rounded-xl outline-none"
                            >
                              {ORDER_STATUS_OPTIONS.map((st) => (
                                <option key={st} value={st}>
                                  {st}
                                </option>
                              ))}
                            </select>
                          </div>
                          <div>
                            <label className="block font-semibold text-stone-700 mb-1">Courier</label>
                            <input
                              type="text"
                              value={courierDraft}
                              onChange={(e) => setCourierDraft(e.target.value)}
                              className="w-full px-3 py-2 bg-[#faf7f2] border border-stone-300 rounded-xl outline-none"
                            />
                          </div>
                          <div>
                            <label className="block font-semibold text-stone-700 mb-1">Tracking Number</label>
                            <input
                              type="text"
                              value={trackingDraft}
                              onChange={(e) => setTrackingDraft(e.target.value)}
                              className="w-full px-3 py-2 bg-[#faf7f2] border border-stone-300 rounded-xl font-mono outline-none"
                            />
                          </div>
                          <div>
                            <label className="block font-semibold text-stone-700 mb-1">Admin Notes</label>
                            <textarea
                              rows={2}
                              value={adminNotesDraft}
                              onChange={(e) => setAdminNotesDraft(e.target.value)}
                              className="w-full px-3 py-2 bg-[#faf7f2] border border-stone-300 rounded-xl outline-none"
                            />
                          </div>
                          <button
                            type="button"
                            onClick={async () => {
                              await updateOrderStatus(
                                selectedOrder.id,
                                orderStatusDraft,
                                trackingDraft,
                                courierDraft,
                                adminNotesDraft
                              );
                              setSelectedOrder({
                                ...selectedOrder,
                                orderStatus: orderStatusDraft,
                                trackingNumber: trackingDraft,
                                courierPartner: courierDraft,
                                adminNotes: adminNotesDraft,
                              });
                              showToast(`Order ${selectedOrder.orderNumber} updated.`, 'success');
                            }}
                            className="w-full py-2.5 bg-[#0A0A0A] text-[#D89682] rounded-xl font-bold uppercase tracking-wider cursor-pointer"
                          >
                            Save Order Update
                          </button>

                          <a
                            href={`https://wa.me/${sanitizePhoneForWa(
                              selectedOrder.whatsappNumber || selectedOrder.customerPhone
                            )}?text=${encodeURIComponent(
                              `Assalam-o-Alaikum ${selectedOrder.customerName}, update on your MINAL KHAN order ${selectedOrder.orderNumber}: Status is now "${orderStatusDraft}".${
                                trackingDraft
                                  ? ` Tracking (${courierDraft}): ${trackingDraft}.`
                                  : ''
                              }`
                            )}`}
                            target="_blank"
                            rel="noreferrer"
                            className="w-full py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white font-bold flex items-center justify-center gap-1.5"
                          >
                            <PhoneCall className="w-3.5 h-3.5" />
                            <span>Send WhatsApp Update</span>
                          </a>
                        </div>
                      </>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* CUSTOMERS */}
          {activeTab === 'customers' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between pb-4 border-b border-stone-200">
                <div>
                  <h2 className="font-display text-xl font-bold text-[#0A0A0A]">
                    Customer Directory ({customers.length})
                  </h2>
                  <p className="text-xs text-stone-500">
                    Loaded once on demand to protect your daily Firestore read quota.
                  </p>
                </div>
              </div>

              {customersLoading ? (
                <div className="p-10 text-center text-xs text-stone-500 flex items-center justify-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin text-[#9E5B49]" />
                  <span>Loading customer directory…</span>
                </div>
              ) : customers.length === 0 ? (
                <div className="p-10 bg-white rounded-2xl border border-stone-200 text-center text-xs text-stone-500">
                  No registered customer profiles found yet.
                </div>
              ) : (
                <div className="bg-white rounded-2xl border border-stone-200 overflow-x-auto">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-[#0A0A0A] text-[#D89682] uppercase tracking-wider text-[10px]">
                      <tr>
                        <th className="px-4 py-3">Customer</th>
                        <th className="px-4 py-3">City / Phone</th>
                        <th className="px-4 py-3">Orders</th>
                        <th className="px-4 py-3">Total Spend</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-100">
                      {safeCustomers.map((c) => {
                        const custOrders = safeOrders.filter(
                          (o) =>
                            o.userId === c.id ||
                            (c.email && (o.customerEmail || '').toLowerCase() === c.email.toLowerCase())
                        );
                        const spend = custOrders.reduce(
                          (sum, o) => sum + (Number(o.totalAmount) || 0),
                          0
                        );
                        return (
                          <tr key={c.id} className="hover:bg-[#faf7f2]">
                            <td className="px-4 py-3">
                              <p className="font-bold text-[#0A0A0A]">{c.name || 'Customer'}</p>
                              <p className="text-[11px] text-stone-500">{c.email || '—'}</p>
                            </td>
                            <td className="px-4 py-3 text-stone-600">
                              {c.city || '—'} · {c.phone || '—'}
                            </td>
                            <td className="px-4 py-3 tabular-nums font-semibold">
                              {custOrders.length}
                            </td>
                            <td className="px-4 py-3 tabular-nums font-bold text-[#0A0A0A]">
                              PKR {spend.toLocaleString()}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* CONTACT MESSAGES */}
          {activeTab === 'messages' && <AdminContactMessagesTab />}

          {/* COUPONS */}
          {activeTab === 'coupons' && <AdminCouponsTab />}

          {/* BRAND & THEME */}
          {activeTab === 'brand' && <AdminBrandThemeTab />}

          {/* HOMEPAGE & ANIMATIONS */}
          {activeTab === 'homepage' && <AdminHomepageTab />}

          {/* NAVIGATION, SEO & NEWSLETTER */}
          {activeTab === 'navseo' && <AdminNavSeoTab />}

          {/* PAYMENTS & GATEWAYS */}
          {activeTab === 'payments' && <AdminPaymentsTab />}

          {/* REVIEWS / BLOGS / FAQS / POLICIES */}
          {activeTab === 'reviews' && <AdminReviewsTab />}
          {activeTab === 'blogs' && <AdminBlogsTab />}
          {activeTab === 'faqs' && <AdminFaqsTab />}
          {activeTab === 'policies' && <AdminPoliciesTab />}

          {/* WHATSAPP & GENERAL */}
          {activeTab === 'whatsapp' && (
            <form onSubmit={handleSaveSettings} className="space-y-6 max-w-3xl">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-stone-200">
                <div>
                  <h2 className="font-display text-xl font-bold text-[#0A0A0A]">
                    WhatsApp Concierge & Store Settings
                  </h2>
                  <p className="text-xs text-stone-500">
                    All customer support and order tracking run through WhatsApp.
                  </p>
                </div>
                <button
                  type="submit"
                  disabled={savingSettings}
                  className="px-5 py-2.5 bg-[#0A0A0A] text-[#D89682] text-xs font-bold uppercase tracking-wider rounded-xl flex items-center gap-2 cursor-pointer self-start sm:self-auto"
                >
                  {savingSettings && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Save Settings</span>
                </button>
              </div>

              <div className="bg-white rounded-2xl border border-stone-200 p-5 sm:p-6 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <label className="block font-semibold text-stone-700 mb-1">Store Name</label>
                  <input
                    type="text"
                    value={settingsForm.storeName}
                    onChange={(e) => setSettingsForm({ ...settingsForm, storeName: e.target.value })}
                    className="w-full px-3 py-2 bg-[#faf7f2] border border-stone-300 rounded-xl outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-stone-700 mb-1">Tagline</label>
                  <input
                    type="text"
                    value={settingsForm.tagline}
                    onChange={(e) => setSettingsForm({ ...settingsForm, tagline: e.target.value })}
                    className="w-full px-3 py-2 bg-[#faf7f2] border border-stone-300 rounded-xl outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-stone-700 mb-1">
                    WhatsApp Number (with country code, e.g. 923001234567)
                  </label>
                  <input
                    type="text"
                    value={settingsForm.whatsappNumber}
                    onChange={(e) =>
                      setSettingsForm({ ...settingsForm, whatsappNumber: e.target.value })
                    }
                    className="w-full px-3 py-2 bg-[#faf7f2] border border-stone-300 rounded-xl font-mono outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-stone-700 mb-1">
                    Floating Button Text
                  </label>
                  <input
                    type="text"
                    value={settingsForm.whatsappHelpButtonText || ''}
                    onChange={(e) =>
                      setSettingsForm({ ...settingsForm, whatsappHelpButtonText: e.target.value })
                    }
                    className="w-full px-3 py-2 bg-[#faf7f2] border border-stone-300 rounded-xl outline-none"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block font-semibold text-stone-700 mb-1">
                    Default WhatsApp Concierge Message
                  </label>
                  <input
                    type="text"
                    value={settingsForm.whatsappHelpMessage || ''}
                    onChange={(e) =>
                      setSettingsForm({ ...settingsForm, whatsappHelpMessage: e.target.value })
                    }
                    className="w-full px-3 py-2 bg-[#faf7f2] border border-stone-300 rounded-xl outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-stone-700 mb-1">
                    Standard Delivery Charges (PKR)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={settingsForm.deliveryCharges}
                    onChange={(e) =>
                      setSettingsForm({ ...settingsForm, deliveryCharges: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 bg-[#faf7f2] border border-stone-300 rounded-xl outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-stone-700 mb-1">
                    Free Delivery Threshold (PKR)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={settingsForm.freeDeliveryThreshold}
                    onChange={(e) =>
                      setSettingsForm({
                        ...settingsForm,
                        freeDeliveryThreshold: Number(e.target.value),
                      })
                    }
                    className="w-full px-3 py-2 bg-[#faf7f2] border border-stone-300 rounded-xl outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-stone-700 mb-1">
                    Estimated Delivery Days
                  </label>
                  <input
                    type="text"
                    value={settingsForm.estimatedDeliveryDays || ''}
                    onChange={(e) =>
                      setSettingsForm({ ...settingsForm, estimatedDeliveryDays: e.target.value })
                    }
                    className="w-full px-3 py-2 bg-[#faf7f2] border border-stone-300 rounded-xl outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-stone-700 mb-1">Atelier Address</label>
                  <input
                    type="text"
                    value={settingsForm.address || ''}
                    onChange={(e) => setSettingsForm({ ...settingsForm, address: e.target.value })}
                    className="w-full px-3 py-2 bg-[#faf7f2] border border-stone-300 rounded-xl outline-none"
                  />
                </div>
                <label className="sm:col-span-2 flex items-center gap-2 font-semibold text-stone-800 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={settingsForm.whatsappHelpEnabled !== false}
                    onChange={(e) =>
                      setSettingsForm({ ...settingsForm, whatsappHelpEnabled: e.target.checked })
                    }
                    className="accent-[#0A0A0A]"
                  />
                  <span>Show floating WhatsApp concierge button on storefront</span>
                </label>
              </div>

              {/* Top Announcement Bar */}
              <div className="bg-white rounded-2xl border border-stone-200 p-5 space-y-3 text-xs">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-sm text-[#0A0A0A]">Top Announcement Messages</h3>
                  <button
                    type="button"
                    onClick={() =>
                      setSettingsForm({
                        ...settingsForm,
                        announcements: [
                          ...announcements,
                          {
                            id: `ann_${Date.now()}`,
                            text: 'Complimentary gift wrapping on all orders',
                            isActive: true,
                            order: announcements.length + 1,
                          },
                        ],
                      })
                    }
                    className="px-3 py-1 bg-[#0A0A0A] text-[#D89682] rounded-lg font-bold cursor-pointer"
                  >
                    + Add Line
                  </button>
                </div>
                {announcements.map((a, idx) => (
                  <div key={a.id} className="flex items-center gap-2">
                    <input
                      type="text"
                      value={a.text}
                      onChange={(e) => {
                        const next = [...announcements];
                        next[idx] = { ...a, text: e.target.value };
                        setSettingsForm({ ...settingsForm, announcements: next });
                      }}
                      className="flex-1 px-3 py-2 bg-[#faf7f2] border border-stone-300 rounded-xl outline-none"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setSettingsForm({
                          ...settingsForm,
                          announcements: announcements.filter((_, i) => i !== idx),
                        })
                      }
                      className="p-2 text-rose-500 hover:bg-rose-50 rounded-lg cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </form>
          )}

          {/* SECURITY */}
          {activeTab === 'security' && <AdminSecurityTab onExitAdmin={onExitAdmin} />}
          </ErrorBoundary>
        </main>
      </div>

      {/* PRODUCT EDITOR MODAL */}
      {editingProduct && (
        <div
          className="fixed inset-0 z-[90] bg-black/70 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setEditingProduct(null)}
        >
          <form
            onSubmit={handleSaveProduct}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-3xl max-h-[90vh] overflow-y-auto bg-[#faf7f2] rounded-3xl border border-[#D89682]/40 shadow-2xl p-5 sm:p-7 space-y-5 text-xs"
          >
            <div className="flex items-center justify-between pb-3 border-b border-[#e5dfd3]">
              <h3 className="font-display text-lg font-bold text-[#0A0A0A]">
                {editingProduct.id ? 'Edit Product' : 'Add New Product'}
              </h3>
              <button
                type="button"
                onClick={() => setEditingProduct(null)}
                className="text-stone-500 hover:text-[#0A0A0A] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="block font-semibold text-stone-700 mb-1">Product Name *</label>
                <input
                  type="text"
                  required
                  value={editingProduct.name || ''}
                  onChange={(e) => setEditingProduct({ ...editingProduct, name: e.target.value })}
                  className="w-full px-3 py-2 bg-white border border-stone-300 rounded-xl outline-none focus:border-[#D89682]"
                />
              </div>

              <div>
                <label className="block font-semibold text-stone-700 mb-1">Regular Price (PKR) *</label>
                <input
                  type="number"
                  min={1}
                  required
                  value={editingProduct.price ?? ''}
                  onChange={(e) =>
                    setEditingProduct({ ...editingProduct, price: Number(e.target.value) })
                  }
                  className="w-full px-3 py-2 bg-white border border-stone-300 rounded-xl outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-stone-700 mb-1">Sale Price (Optional)</label>
                <input
                  type="number"
                  min={0}
                  value={editingProduct.salePrice ?? ''}
                  onChange={(e) =>
                    setEditingProduct({
                      ...editingProduct,
                      salePrice: e.target.value ? Number(e.target.value) : undefined,
                    })
                  }
                  className="w-full px-3 py-2 bg-white border border-stone-300 rounded-xl outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-stone-700 mb-1">Stock Quantity</label>
                <input
                  type="number"
                  min={0}
                  value={editingProduct.stock ?? 0}
                  onChange={(e) =>
                    setEditingProduct({ ...editingProduct, stock: Number(e.target.value) })
                  }
                  className="w-full px-3 py-2 bg-white border border-stone-300 rounded-xl outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-stone-700 mb-1">SKU</label>
                <input
                  type="text"
                  value={editingProduct.sku || ''}
                  onChange={(e) => setEditingProduct({ ...editingProduct, sku: e.target.value })}
                  className="w-full px-3 py-2 bg-white border border-stone-300 rounded-xl font-mono outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-stone-700 mb-1">Category</label>
                <select
                  value={editingProduct.category || ''}
                  onChange={(e) =>
                    setEditingProduct({
                      ...editingProduct,
                      category: e.target.value,
                      subcategory: '',
                    })
                  }
                  className="w-full px-3 py-2 bg-white border border-stone-300 rounded-xl outline-none"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.name}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-stone-700 mb-1">Subcategory</label>
                {activeCategorySubcategories.length > 0 ? (
                  <select
                    value={editingProduct.subcategory || ''}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, subcategory: e.target.value })
                    }
                    className="w-full px-3 py-2 bg-white border border-stone-300 rounded-xl outline-none"
                  >
                    <option value="">None</option>
                    {activeCategorySubcategories.map((sub) => (
                      <option key={sub} value={sub}>
                        {sub}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type="text"
                    value={editingProduct.subcategory || ''}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, subcategory: e.target.value })
                    }
                    placeholder="Optional subcategory"
                    className="w-full px-3 py-2 bg-white border border-stone-300 rounded-xl outline-none"
                  />
                )}
              </div>

              <div>
                <label className="block font-semibold text-stone-700 mb-1">Occasion</label>
                <select
                  value={editingProduct.occasion || ''}
                  onChange={(e) =>
                    setEditingProduct({ ...editingProduct, occasion: e.target.value })
                  }
                  className="w-full px-3 py-2 bg-white border border-stone-300 rounded-xl outline-none"
                >
                  <option value="">All Occasions</option>
                  {occasions.map((o) => (
                    <option key={o.id} value={o.name}>
                      {o.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-stone-700 mb-1">Badge (Optional)</label>
                <input
                  type="text"
                  value={editingProduct.badge || ''}
                  onChange={(e) => setEditingProduct({ ...editingProduct, badge: e.target.value })}
                  placeholder="e.g. Best Seller, Limited"
                  className="w-full px-3 py-2 bg-white border border-stone-300 rounded-xl outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block font-semibold text-stone-700 mb-1">Description</label>
                <textarea
                  rows={3}
                  value={editingProduct.description || ''}
                  onChange={(e) =>
                    setEditingProduct({ ...editingProduct, description: e.target.value })
                  }
                  className="w-full px-3 py-2 bg-white border border-stone-300 rounded-xl outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block font-semibold text-stone-700 mb-1">
                  Primary Image URL or Upload
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={editingProduct.imageUrl || ''}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, imageUrl: e.target.value })
                    }
                    placeholder="https://... or upload image"
                    className="flex-1 px-3 py-2 bg-white border border-stone-300 rounded-xl outline-none"
                  />
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleProductImageUpload(f);
                    }}
                  />
                  <button
                    type="button"
                    disabled={imageUploading}
                    onClick={() => fileInputRef.current?.click()}
                    className="px-3.5 py-2 rounded-xl bg-[#0A0A0A] text-[#D89682] font-semibold flex items-center gap-1.5 cursor-pointer"
                  >
                    {imageUploading ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Upload className="w-3.5 h-3.5" />
                    )}
                    <span>Upload</span>
                  </button>
                </div>
              </div>

              {/* Extra Gallery Images */}
              <div className="sm:col-span-2 space-y-2">
                <label className="block font-semibold text-stone-700">
                  Additional Gallery Images (URLs)
                </label>
                <div className="flex gap-2">
                  <input
                    type="url"
                    value={galleryUrlInput}
                    onChange={(e) => setGalleryUrlInput(e.target.value)}
                    placeholder="https://..."
                    className="flex-1 px-3 py-2 bg-white border border-stone-300 rounded-xl outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const trimmed = galleryUrlInput.trim();
                      if (!trimmed) return;
                      setEditingProduct((prev) =>
                        prev ? { ...prev, images: [...(prev.images || []), trimmed] } : prev
                      );
                      setGalleryUrlInput('');
                    }}
                    className="px-3.5 py-2 rounded-xl bg-white border border-stone-300 font-semibold cursor-pointer"
                  >
                    + Add
                  </button>
                </div>
                {(editingProduct.images || []).length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {(editingProduct.images || []).map((url, idx) => (
                      <div
                        key={`${url}_${idx}`}
                        className="relative w-14 h-14 rounded-lg overflow-hidden border border-stone-300"
                      >
                        <img src={url} alt="" className="w-full h-full object-cover" />
                        <button
                          type="button"
                          onClick={() =>
                            setEditingProduct((prev) =>
                              prev
                                ? {
                                    ...prev,
                                    images: (prev.images || []).filter((_, i) => i !== idx),
                                  }
                                : prev
                            )
                          }
                          className="absolute top-0.5 right-0.5 w-4 h-4 rounded-full bg-black/80 text-white flex items-center justify-center cursor-pointer"
                        >
                          <X className="w-2.5 h-2.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <label className="block font-semibold text-stone-700 mb-1">
                  Tags (comma-separated)
                </label>
                <input
                  type="text"
                  value={tagsInput}
                  onChange={(e) => setTagsInput(e.target.value)}
                  placeholder="oud, luxury, gift for him"
                  className="w-full px-3 py-2 bg-white border border-stone-300 rounded-xl outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-stone-700 mb-1">
                  Included Items (one per line)
                </label>
                <textarea
                  rows={2}
                  value={includedItemsInput}
                  onChange={(e) => setIncludedItemsInput(e.target.value)}
                  placeholder={'50ml Eau de Parfum\nRigid Keepsake Box'}
                  className="w-full px-3 py-2 bg-white border border-stone-300 rounded-xl outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-stone-700 mb-1">
                  Sizes (comma-separated, optional)
                </label>
                <input
                  type="text"
                  value={sizesInput}
                  onChange={(e) => setSizesInput(e.target.value)}
                  placeholder="Small, Medium, Large or 50ml, 100ml"
                  className="w-full px-3 py-2 bg-white border border-stone-300 rounded-xl outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-stone-700 mb-1">
                  Colors (comma-separated, optional)
                </label>
                <input
                  type="text"
                  value={colorsInput}
                  onChange={(e) => setColorsInput(e.target.value)}
                  placeholder="Obsidian Black, Champagne Gold, Ivory"
                  className="w-full px-3 py-2 bg-white border border-stone-300 rounded-xl outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-stone-700 mb-1">
                  Seasonal Collection (optional)
                </label>
                <input
                  type="text"
                  value={editingProduct.seasonalCollection || ''}
                  onChange={(e) =>
                    setEditingProduct({ ...editingProduct, seasonalCollection: e.target.value })
                  }
                  placeholder="e.g. Eid Edit, Winter Collection"
                  className="w-full px-3 py-2 bg-white border border-stone-300 rounded-xl outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-stone-700 mb-1">
                  Specifications (Label: Value, one per line)
                </label>
                <textarea
                  rows={2}
                  value={specsInput}
                  onChange={(e) => setSpecsInput(e.target.value)}
                  placeholder={'Material: Full-Grain Leather\nOrigin: Handcrafted'}
                  className="w-full px-3 py-2 bg-white border border-stone-300 rounded-xl outline-none"
                />
              </div>

              {/* Flags */}
              <div className="sm:col-span-2 grid grid-cols-2 sm:grid-cols-3 gap-2 pt-2">
                {[
                  { key: 'isActive', label: 'Visible in Store' },
                  { key: 'isFeatured', label: 'Featured' },
                  { key: 'isBestSeller', label: 'Best Seller' },
                  { key: 'isNewArrival', label: 'New Arrival' },
                  { key: 'isTrending', label: 'Trending Now' },
                  { key: 'isRecommended', label: 'Recommended' },
                  { key: 'isOnSale', label: 'On Sale' },
                  { key: 'isPersonalized', label: 'Personalized' },
                  { key: 'isGiftBoxEligible', label: 'Gift Box Eligible' },
                ].map((flag) => (
                  <label
                    key={flag.key}
                    className="flex items-center gap-2 p-2.5 rounded-xl bg-white border border-stone-200 cursor-pointer font-semibold text-stone-700"
                  >
                    <input
                      type="checkbox"
                      checked={Boolean((editingProduct as Record<string, any>)[flag.key])}
                      onChange={(e) =>
                        setEditingProduct({ ...editingProduct, [flag.key]: e.target.checked })
                      }
                      className="accent-[#0A0A0A]"
                    />
                    <span>{flag.label}</span>
                  </label>
                ))}
              </div>

              {/* Per-Product SEO Fields */}
              <div className="sm:col-span-2 pt-3 border-t border-stone-200 grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-stone-700 mb-1">
                    SEO Page Title (Optional)
                  </label>
                  <input
                    type="text"
                    value={editingProduct.seoTitle || ''}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, seoTitle: e.target.value })
                    }
                    placeholder={`${editingProduct.name || 'Product'} | MINAL KHAN`}
                    className="w-full px-3 py-2 bg-white border border-stone-300 rounded-xl outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-stone-700 mb-1">
                    Product Image Alt Text (SEO)
                  </label>
                  <input
                    type="text"
                    value={editingProduct.imageAlt || ''}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, imageAlt: e.target.value })
                    }
                    placeholder={`Descriptive alt text for ${editingProduct.name || 'product'}`}
                    className="w-full px-3 py-2 bg-white border border-stone-300 rounded-xl outline-none"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block font-semibold text-stone-700 mb-1">
                    SEO Meta Description (Optional)
                  </label>
                  <input
                    type="text"
                    value={editingProduct.seoDescription || ''}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, seoDescription: e.target.value })
                    }
                    placeholder="Concise 120–160 character description for Google search snippets"
                    className="w-full px-3 py-2 bg-white border border-stone-300 rounded-xl outline-none"
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-[#e5dfd3]">
              <button
                type="button"
                onClick={() => setEditingProduct(null)}
                className="px-4 py-2 bg-stone-200 text-stone-700 rounded-xl font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={productSaving}
                className="px-6 py-2 bg-[#0A0A0A] text-[#D89682] rounded-xl font-bold uppercase tracking-wider flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                {productSaving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>Save Product</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* RECEIPT PREVIEW MODAL */}
      {receiptPreview && (
        <div
          className="fixed inset-0 z-[100] bg-black/80 flex items-center justify-center p-4"
          onClick={() => setReceiptPreview(null)}
        >
          <div
            className="max-w-lg w-full bg-[#141210] rounded-2xl border border-[#D89682]/30 p-3 space-y-2"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between items-center px-1 text-[#faf7f2]">
              <span className="text-xs font-bold uppercase tracking-wider text-[#D89682]">
                Payment Receipt
              </span>
              <button
                type="button"
                onClick={() => setReceiptPreview(null)}
                className="text-stone-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <img src={receiptPreview} alt="Payment receipt" className="w-full rounded-xl" />
          </div>
        </div>
      )}
    </div>
  );
};
