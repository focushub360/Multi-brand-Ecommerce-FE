import React, { useState, useEffect, useCallback } from 'react';
import AdminLayout from '../../components/admin/AdminLayout';
import AdminPageHeader from '../../components/admin/AdminPageHeader';

import {
  getAdminCategories,
  updateAdminCategory,
  addSubcategory,
  updateSubcategory,
  syncAdminDataFromApi,
  fetchAdminCategoriesFromApi
} from '../../services/adminService';

import {
  Layers,
  Plus,
  CheckCircle2,
  X,
  ChevronDown,
  ChevronRight,
  Tag,
  Pencil,
  Power,
  Upload,
  Sprout,
  Smartphone,
  Cog,
  ShoppingBasket,
  Package,
  Wheat,
  Cpu,
  Car,
  Wrench,
  Shield,
  Zap,
  Sparkles,
  Heart,
  Shirt,
  Sun
} from 'lucide-react';

const ICON_COMPONENTS = {
  Sprout,
  Smartphone,
  Cog,
  ShoppingBasket,
  Package,
  Wheat,
  Cpu,
  Car,
  Wrench,
  Shield,
  Zap,
  Sparkles,
  Heart,
  Shirt,
  Sun,
  Layers
};

const ICON_PRESETS = [
  'Sprout',
  'Smartphone',
  'Cog',
  'ShoppingBasket',
  'Package',
  'Wheat',
  'Cpu',
  'Car',
  'Wrench',
  'Shield',
  'Zap',
  'Sparkles',
  'Heart',
  'Shirt',
  'Sun',
  'Layers'
];

function renderCategoryIcon(iconName, className = 'w-4 h-4 text-[#0E5138]') {
  if (!iconName) return <Layers className={className} />;
  const key = Object.keys(ICON_COMPONENTS).find(
    (k) => k.toLowerCase() === String(iconName).trim().toLowerCase()
  );
  const IconComp = key ? ICON_COMPONENTS[key] : Layers;
  return <IconComp className={className} />;
}

const generateSlug = (val = '') =>
  String(val)
    .toLowerCase()
    .trim()
    .replace(/ & /g, '-')
    .replace(/\s+/g, '-')
    .replace(/[^a-z0-9-]/g, '');

const getErrorMessage = (error, fallback) => {
  if (error?.data?.errors?.length) {
    return error.data.errors.map((e) => e.message || String(e)).join(', ');
  }
  return error?.message || fallback;
};

const initialEditCategoryForm = {
  id: '',
  name: '',
  slug: '',
  description: '',
  image: '',
  icon: 'Layers',
  commissionRate: 5,
  status: 'Active'
};

const initialSubcategoryForm = {
  subId: '',
  name: '',
  slug: '',
  description: '',
  image: '',
  status: 'Active'
};

export default function AdminCategoriesPage() {
  const [categories, setCategories] = useState([]);
  const [expandedCat, setExpandedCat] = useState(null);
  const [toastMessage, setToastMessage] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Modal states
  const [isEditCatModalOpen, setIsEditCatModalOpen] = useState(false);
  const [isSubModalOpen, setIsSubModalOpen] = useState(false);
  const [isEditingSub, setIsEditingSub] = useState(false);
  const [targetCatId, setTargetCatId] = useState(null);

  // Form states
  const [catForm, setCatForm] = useState(initialEditCategoryForm);
  const [subForm, setSubForm] = useState(initialSubcategoryForm);

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 3500);
  };

  const loadData = useCallback(async () => {
    setIsLoading(true);
    try {
      const fresh = await fetchAdminCategoriesFromApi();
      setCategories(Array.isArray(fresh) ? fresh : getAdminCategories());
    } catch {
      setCategories(getAdminCategories());
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    document.title = 'Category Governance | GROVE Admin';
    window.scrollTo(0, 0);
    setCategories(getAdminCategories());
    syncAdminDataFromApi()
      .then(() => {
        setCategories(getAdminCategories());
      })
      .catch(() => {})
      .finally(() => setIsLoading(false));
  }, []);

  // Open Edit Built-In Primary Category modal
  const handleOpenEditCategory = (category, e) => {
    if (e) e.stopPropagation();
    setCatForm({
      id: category.id,
      name: category.name || '',
      slug: category.slug || '',
      description: category.description || '',
      image: category.image || '',
      icon: category.icon || 'Layers',
      commissionRate: Number(category.commissionRate ?? 5),
      status: category.status || 'Active'
    });
    setIsEditCatModalOpen(true);
  };

  // Device image upload for Category or Subcategory Picture
  const handleDeviceImageUpload = (e, target = 'category') => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      showToast('Please select a valid image file (PNG, JPG, WEBP).');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      showToast('Image must be under 2 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        if (target === 'subcategory') {
          setSubForm((prev) => ({ ...prev, image: reader.result }));
        } else {
          setCatForm((prev) => ({ ...prev, image: reader.result }));
        }
      }
    };
    reader.readAsDataURL(file);
  };

  // Save edited built-in category
  const handleSaveCategory = async (e) => {
    e.preventDefault();
    if (!catForm.id || !catForm.name.trim()) return;
    setIsSubmitting(true);
    try {
      await updateAdminCategory(catForm.id, {
        name: catForm.name.trim(),
        slug: generateSlug(catForm.slug || catForm.name),
        description: catForm.description.trim(),
        image: catForm.image.trim(),
        images: catForm.image.trim() ? [catForm.image.trim()] : [],
        icon: catForm.icon || 'Layers',
        commissionRate: Number(catForm.commissionRate ?? 5),
        status: catForm.status || 'Active'
      });
      await loadData();
      setIsEditCatModalOpen(false);
      showToast('Primary category updated successfully.');
    } catch (error) {
      showToast(getErrorMessage(error, 'Unable to update category.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  // Activate or deactivate category
  const handleToggleCategory = async (category, e) => {
    e.stopPropagation();
    const newStatus = category.status === 'Inactive' ? 'Active' : 'Inactive';
    try {
      await updateAdminCategory(category.id, { status: newStatus });
      await loadData();
      showToast(`Category ${newStatus.toLowerCase()} successfully.`);
    } catch (error) {
      showToast(getErrorMessage(error, 'Unable to update category status.'));
    }
  };

  // Open Add Subcategory modal
  const openAddSubcategoryModal = (categoryId, e) => {
    e.stopPropagation();
    setIsEditingSub(false);
    setTargetCatId(categoryId);
    setSubForm({ ...initialSubcategoryForm });
    setIsSubModalOpen(true);
  };

  // Open Edit Subcategory modal
  const openEditSubcategoryModal = (categoryId, sub, e) => {
    e.stopPropagation();
    setIsEditingSub(true);
    setTargetCatId(categoryId);
    setSubForm({
      subId: sub._id || sub.id || sub.slug,
      name: sub.name || '',
      slug: sub.slug || '',
      description: sub.description || '',
      image: sub.image || '',
      status: sub.status || 'Active'
    });
    setIsSubModalOpen(true);
  };

  // Save Add or Edit Subcategory
  const handleSaveSubcategory = async (e) => {
    e.preventDefault();
    if (!targetCatId || !subForm.name.trim()) return;
    setIsSubmitting(true);
    try {
      if (isEditingSub && subForm.subId) {
        await updateSubcategory(targetCatId, subForm.subId, {
          name: subForm.name.trim(),
          slug: generateSlug(subForm.slug || subForm.name),
          description: subForm.description.trim(),
          image: subForm.image.trim(),
          status: subForm.status || 'Active'
        });
        showToast('Subcategory updated successfully.');
      } else {
        await addSubcategory(targetCatId, {
          name: subForm.name.trim(),
          slug: generateSlug(subForm.slug || subForm.name),
          description: subForm.description.trim(),
          image: subForm.image.trim()
        });
        showToast('Subcategory added successfully.');
      }
      await loadData();
      setIsSubModalOpen(false);
      setExpandedCat(targetCatId);
    } catch (error) {
      showToast(getErrorMessage(error, 'Unable to save subcategory.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AdminLayout>
      {/* Toast notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2.5 px-4 py-3 rounded-2xl bg-[#012D1D] text-white text-xs font-semibold shadow-xl border border-[#AEEECB]/40">
          <CheckCircle2 className="w-4 h-4 text-[#AEEECB] shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Page header (No Create Primary Category button — built-in categories are edit-only) */}
      <AdminPageHeader
        title="Category Taxonomy Management"
        subtitle="Edit built-in primary categories, pictures, subcategories, and activation status."
        badge={`${categories.length} Built-In Categories`}
        breadcrumbs={[{ label: 'Categories' }]}
      />

      {/* Category list */}
      <div className="space-y-4">
        {isLoading ? (
          <div className="bg-white rounded-3xl border p-8 text-center text-sm text-gray-500">
            Loading categories...
          </div>
        ) : categories.length === 0 ? (
          <div className="bg-white rounded-3xl border p-8 text-center">
            <Layers className="w-10 h-10 mx-auto mb-3 text-gray-400" />
            <h3 className="font-bold text-[#012D1D]">No built-in categories found</h3>
            <p className="text-sm text-gray-500 mt-1">
              Built-in marketplace categories will appear here once seeded.
            </p>
          </div>
        ) : (
          categories.map((cat) => {
            const isExpanded = expandedCat === cat.id;

            return (
              <div
                key={cat.id}
                className="bg-white rounded-3xl border border-[#C1C8C2]/60 shadow-xs overflow-hidden"
              >
                {/* Category header */}
                <div
                  onClick={() => setExpandedCat(isExpanded ? null : cat.id)}
                  className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 cursor-pointer hover:bg-[#F8FAF8]"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="w-12 h-12 rounded-xl overflow-hidden bg-[#012D1D] shrink-0 flex items-center justify-center">
                      {cat.image ? (
                        <img
                          src={cat.image}
                          alt={cat.name}
                          className="w-full h-full object-cover"
                          onError={(e) => {
                            e.currentTarget.style.display = 'none';
                          }}
                        />
                      ) : (
                        <Layers className="w-5 h-5 text-[#AEEECB]" />
                      )}
                    </div>

                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <div
                          className="w-6 h-6 rounded-lg bg-[#E8F5E9] flex items-center justify-center shrink-0"
                          title={`Icon: ${cat.icon || 'Layers'}`}
                        >
                          {renderCategoryIcon(cat.icon, 'w-3.5 h-3.5 text-[#0E5138]')}
                        </div>

                        <h3 className="font-extrabold text-base text-[#012D1D]">
                          {cat.name}
                        </h3>

                        <span className="px-2 py-0.5 rounded-full bg-[#AEEECB] text-[#0E5138] font-bold text-[10px]">
                          {cat.productCount || 0} SKUs
                        </span>

                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            cat.status === 'Active'
                              ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                              : 'bg-amber-100 text-amber-800 border border-amber-300'
                          }`}
                        >
                          {cat.status || 'Active'}
                        </span>
                      </div>

                      <p className="text-xs text-[#717973] mt-1 line-clamp-1">
                        {cat.description || 'No description'}
                      </p>

                      <p className="text-[10px] text-gray-400 mt-1">
                        Slug: {cat.slug}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 self-end sm:self-center flex-wrap">
                    <div className="text-right mr-2">
                      <span className="text-[10px] uppercase text-[#717973] block">
                        Platform Commission
                      </span>
                      <span className="font-mono text-xs font-bold text-[#0E5138] bg-[#F3FCF3] px-2 py-1 rounded border">
                        {cat.commissionRate ?? 0}%
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={(e) => openAddSubcategoryModal(cat.id, e)}
                      className="px-2.5 py-1.5 rounded-xl bg-white border text-xs font-bold text-[#012D1D] hover:bg-[#F3FCF3] flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3 h-3" />
                      Add Subcategory
                    </button>

                    <button
                      type="button"
                      title="Edit category name, picture & details"
                      onClick={(e) => handleOpenEditCategory(cat, e)}
                      className="p-2 rounded-lg border hover:bg-[#F3FCF3] cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>

                    <button
                      type="button"
                      title={
                        cat.status === 'Inactive'
                          ? 'Activate category'
                          : 'Deactivate category'
                      }
                      onClick={(e) => handleToggleCategory(cat, e)}
                      className={`p-2 rounded-lg border cursor-pointer ${
                        cat.status === 'Inactive'
                          ? 'border-amber-200 bg-amber-50 text-amber-700 hover:bg-amber-100'
                          : 'hover:bg-[#F3FCF3] text-[#012D1D]'
                      }`}
                    >
                      <Power className="w-3.5 h-3.5" />
                    </button>

                    {isExpanded ? (
                      <ChevronDown className="w-5 h-5 text-gray-500" />
                    ) : (
                      <ChevronRight className="w-5 h-5 text-gray-500" />
                    )}
                  </div>
                </div>

                {/* Subcategory accordion */}
                {isExpanded && (
                  <div className="p-5 bg-[#F8FAF8] border-t border-[#C1C8C2]/40 space-y-3">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#717973] block">
                      Subcategories ({cat.subcategories?.length || 0})
                    </span>

                    {cat.subcategories?.length > 0 ? (
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                        {cat.subcategories.map((sub) => (
                          <div
                            key={sub.id || sub._id || sub.slug}
                            className="p-3.5 rounded-2xl bg-white border border-[#C1C8C2]/40 flex items-center justify-between gap-2"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              {sub.image ? (
                                <img
                                  src={sub.image}
                                  alt={sub.name}
                                  className="w-8 h-8 rounded-lg object-cover border border-gray-200 shrink-0"
                                  onError={(e) => {
                                    e.currentTarget.style.display = 'none';
                                  }}
                                />
                              ) : (
                                <Tag className="w-4 h-4 text-[#2C694E] shrink-0" />
                              )}

                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5">
                                  <span className="font-bold text-xs text-[#151D18] truncate">
                                    {sub.name}
                                  </span>
                                  {sub.status === 'Inactive' && (
                                    <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 text-[9px] font-bold">
                                      Inactive
                                    </span>
                                  )}
                                </div>
                                <span className="text-[10px] text-[#717973] block truncate">
                                  slug: {sub.slug}
                                </span>
                              </div>
                            </div>

                            <div className="flex items-center gap-1.5 shrink-0">
                              <span className="font-mono text-[11px] font-bold text-[#012D1D] bg-[#F3FCF3] px-2 py-1 rounded">
                                {sub.productCount || 0} items
                              </span>
                              <button
                                type="button"
                                title="Edit subcategory"
                                onClick={(e) => openEditSubcategoryModal(cat.id, sub, e)}
                                className="p-1.5 rounded-lg border border-gray-200 hover:bg-[#F3FCF3] text-[#012D1D] cursor-pointer"
                              >
                                <Pencil className="w-3 h-3" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-gray-500">
                        No subcategories added yet.
                      </p>
                    )}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Edit Built-In Primary Category Modal */}
      {isEditCatModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-[#012D1D]/50 backdrop-blur-xs"
            onClick={() => !isSubmitting && setIsEditCatModalOpen(false)}
          />

          <div className="relative w-full max-w-lg max-h-[90vh] overflow-y-auto bg-white rounded-3xl border border-[#C1C8C2]/70 shadow-2xl p-6 z-10">
            <div className="flex items-center justify-between pb-3 mb-4 border-b">
              <div>
                <h3 className="font-extrabold text-base text-[#012D1D]">
                  Edit Built-In Category
                </h3>
                <p className="text-[11px] text-[#717973]">
                  Update primary category name, picture, icon, status, and commission.
                </p>
              </div>

              <button
                type="button"
                onClick={() => !isSubmitting && setIsEditCatModalOpen(false)}
                className="p-1 rounded-xl text-[#717973] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveCategory} className="space-y-4 text-xs">
              {/* Primary Category Name */}
              <div>
                <label className="block font-bold text-[#3F4943] mb-1">
                  Primary Category Name *
                </label>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={100}
                  value={catForm.name}
                  onChange={(e) => {
                    const name = e.target.value;
                    setCatForm((prev) => ({
                      ...prev,
                      name,
                      slug: generateSlug(name)
                    }));
                  }}
                  placeholder="e.g. Agriculture & Farming"
                  className="w-full h-10 px-3 rounded-xl bg-[#F8FAF8] border border-[#C1C8C2]/60"
                />
              </div>

              {/* Slug */}
              <div>
                <label className="block font-bold text-[#3F4943] mb-1">
                  Category Slug *
                </label>
                <input
                  type="text"
                  required
                  value={catForm.slug}
                  onChange={(e) =>
                    setCatForm((prev) => ({
                      ...prev,
                      slug: generateSlug(e.target.value)
                    }))
                  }
                  className="w-full h-10 px-3 rounded-xl bg-[#F8FAF8] border border-[#C1C8C2]/60"
                />
              </div>

              {/* Category Picture (Device Upload + URL) */}
              <div className="space-y-2">
                <label className="block font-bold text-[#3F4943]">
                  Category Picture (Upload from Device or Paste URL)
                </label>

                <div className="flex items-center gap-2">
                  <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#E9F3ED] hover:bg-[#d8ecdf] text-[#012D1D] font-bold text-xs cursor-pointer border border-[#c4e3cf] shrink-0">
                    <Upload className="w-3.5 h-3.5" />
                    <span>Upload from Device</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleDeviceImageUpload}
                      className="hidden"
                    />
                  </label>
                  <input
                    type="text"
                    value={catForm.image}
                    onChange={(e) =>
                      setCatForm((prev) => ({ ...prev, image: e.target.value }))
                    }
                    placeholder="https://... or /images/..."
                    className="flex-1 h-9 px-3 rounded-xl bg-[#F8FAF8] border border-[#C1C8C2]/60"
                  />
                </div>

                {catForm.image && (
                  <div className="mt-2 w-full h-32 rounded-xl overflow-hidden bg-gray-100 border relative">
                    <img
                      src={catForm.image}
                      alt="Category preview"
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        e.currentTarget.style.display = 'none';
                      }}
                    />
                  </div>
                )}
              </div>

              {/* Description */}
              <div>
                <label className="block font-bold text-[#3F4943] mb-1">
                  Description
                </label>
                <textarea
                  rows={2}
                  maxLength={1000}
                  value={catForm.description}
                  onChange={(e) =>
                    setCatForm((prev) => ({ ...prev, description: e.target.value }))
                  }
                  placeholder="Short description of this marketplace category..."
                  className="w-full p-3 rounded-xl bg-[#F8FAF8] border border-[#C1C8C2]/60"
                />
              </div>

              {/* Status & Commission */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-[#3F4943] mb-1">
                    Status
                  </label>
                  <select
                    value={catForm.status}
                    onChange={(e) =>
                      setCatForm((prev) => ({ ...prev, status: e.target.value }))
                    }
                    className="w-full h-10 px-3 rounded-xl bg-[#F8FAF8] border border-[#C1C8C2]/60"
                  >
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-[#3F4943] mb-1">
                    Commission (%)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    step="0.5"
                    value={catForm.commissionRate}
                    onChange={(e) =>
                      setCatForm((prev) => ({
                        ...prev,
                        commissionRate: Number(e.target.value)
                      }))
                    }
                    className="w-full h-10 px-3 rounded-xl bg-[#F8FAF8] border border-[#C1C8C2]/60"
                  />
                </div>
              </div>

              {/* Icon Picker */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block font-bold text-[#3F4943]">
                    Category Icon
                  </label>
                  <span className="text-[10px] text-gray-500 flex items-center gap-1.5">
                    Selected:{' '}
                    <span className="font-semibold text-[#0E5138]">
                      {catForm.icon || 'Layers'}
                    </span>
                    <span className="w-5 h-5 rounded-md bg-[#E8F5E9] inline-flex items-center justify-center">
                      {renderCategoryIcon(catForm.icon, 'w-3 h-3 text-[#0E5138]')}
                    </span>
                  </span>
                </div>

                <div className="grid grid-cols-8 gap-1.5 p-2 bg-[#F8FAF8] rounded-xl border border-[#C1C8C2]/60">
                  {ICON_PRESETS.map((iconName) => {
                    const isSelected =
                      (catForm.icon || '').toLowerCase() === iconName.toLowerCase();
                    return (
                      <button
                        key={iconName}
                        type="button"
                        onClick={() =>
                          setCatForm((prev) => ({ ...prev, icon: iconName }))
                        }
                        title={iconName}
                        className={`p-1.5 rounded-lg flex flex-col items-center justify-center transition-all cursor-pointer ${
                          isSelected
                            ? 'bg-[#012D1D] text-[#AEEECB] shadow-xs'
                            : 'bg-white hover:bg-[#E8F5E9] text-[#2C694E] border border-gray-100'
                        }`}
                      >
                        {renderCategoryIcon(
                          iconName,
                          `w-4 h-4 ${isSelected ? 'text-[#AEEECB]' : 'text-[#2C694E]'}`
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t">
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => setIsEditCatModalOpen(false)}
                  className="px-4 py-2 rounded-xl border text-xs font-bold text-gray-600 hover:bg-gray-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 rounded-xl bg-[#012D1D] hover:bg-[#1B4332] text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                >
                  {isSubmitting ? 'Saving...' : 'Save Category Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add / Edit Subcategory Modal */}
      {isSubModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-[#012D1D]/50 backdrop-blur-xs"
            onClick={() => !isSubmitting && setIsSubModalOpen(false)}
          />

          <div className="relative w-full max-w-md bg-white rounded-3xl border border-[#C1C8C2]/70 shadow-2xl p-6 z-10">
            <div className="flex items-center justify-between pb-3 mb-4 border-b">
              <h3 className="font-extrabold text-base text-[#012D1D]">
                {isEditingSub ? 'Edit Subcategory' : 'Add Subcategory'}
              </h3>
              <button
                type="button"
                onClick={() => !isSubmitting && setIsSubModalOpen(false)}
                className="p-1 rounded-xl text-[#717973] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveSubcategory} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-[#3F4943] mb-1">
                  Subcategory Name *
                </label>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={100}
                  value={subForm.name}
                  onChange={(e) => {
                    const name = e.target.value;
                    setSubForm((prev) => ({
                      ...prev,
                      name,
                      slug: generateSlug(name)
                    }));
                  }}
                  placeholder="e.g. Organic Seeds"
                  className="w-full h-10 px-3 rounded-xl bg-[#F8FAF8] border border-[#C1C8C2]/60"
                />
              </div>

              <div>
                <label className="block font-bold text-[#3F4943] mb-1">
                  Subcategory Slug *
                </label>
                <input
                  type="text"
                  required
                  value={subForm.slug}
                  onChange={(e) =>
                    setSubForm((prev) => ({
                      ...prev,
                      slug: generateSlug(e.target.value)
                    }))
                  }
                  className="w-full h-10 px-3 rounded-xl bg-[#F8FAF8] border border-[#C1C8C2]/60"
                />
              </div>

              {/* Subcategory Banner Photo */}
              <div className="space-y-2">
                <label className="block font-bold text-[#3F4943]">
                  Subcategory Banner Photo (Upload from Device or Paste URL)
                </label>

                <div className="flex items-center gap-2">
                  <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#E9F3ED] hover:bg-[#d8ecdf] text-[#012D1D] font-bold text-xs cursor-pointer border border-[#c4e3cf] shrink-0">
                    <Upload className="w-3.5 h-3.5" />
                    <span>Upload Photo</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => handleDeviceImageUpload(e, 'subcategory')}
                      className="hidden"
                    />
                  </label>
                  <input
                    type="text"
                    value={subForm.image}
                    onChange={(e) =>
                      setSubForm((prev) => ({ ...prev, image: e.target.value }))
                    }
                    placeholder="https://... or /images/..."
                    className="flex-1 h-9 px-3 rounded-xl bg-[#F8FAF8] border border-[#C1C8C2]/60"
                  />
                </div>

                {subForm.image && (
                  <div className="mt-2 w-full h-28 rounded-xl overflow-hidden bg-gray-100 border relative">
                    <img
                      src={subForm.image}
                      alt="Subcategory banner preview"
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        e.currentTarget.style.display = 'none';
                      }}
                    />
                  </div>
                )}
              </div>

              <div>
                <label className="block font-bold text-[#3F4943] mb-1">
                  Description
                </label>
                <textarea
                  rows={2}
                  maxLength={1000}
                  value={subForm.description}
                  onChange={(e) =>
                    setSubForm((prev) => ({ ...prev, description: e.target.value }))
                  }
                  placeholder="Optional subcategory description..."
                  className="w-full p-3 rounded-xl bg-[#F8FAF8] border border-[#C1C8C2]/60"
                />
              </div>

              {isEditingSub && (
                <div>
                  <label className="block font-bold text-[#3F4943] mb-1">
                    Status
                  </label>
                  <select
                    value={subForm.status}
                    onChange={(e) =>
                      setSubForm((prev) => ({ ...prev, status: e.target.value }))
                    }
                    className="w-full h-10 px-3 rounded-xl bg-[#F8FAF8] border border-[#C1C8C2]/60"
                  >
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>
                  </select>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-3 border-t">
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => setIsSubModalOpen(false)}
                  className="px-4 py-2 rounded-xl border text-xs font-bold text-gray-600 hover:bg-gray-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 rounded-xl bg-[#012D1D] hover:bg-[#1B4332] text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                >
                  {isSubmitting
                    ? 'Saving...'
                    : isEditingSub
                    ? 'Update Subcategory'
                    : 'Add Subcategory'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
