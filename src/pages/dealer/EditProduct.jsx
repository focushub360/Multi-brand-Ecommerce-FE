import React, { useState, useEffect, useRef } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { 
  ArrowLeft, 
  Save, 
  Trash2, 
  Sparkles, 
  ChevronDown, 
  ChevronUp, 
  Eye, 
  AlertCircle,
  Lock,
  Upload
} from 'lucide-react';
import DealerLayout from '../../components/dealer/DealerLayout';
import DealerProductExtraSections, { buildSpecsRecord, extractFormFieldsFromSpecs, normalizeVariantsForPayload, getVariantPricingSummary } from '../../components/dealer/DealerProductExtraSections';
import { getDealerProductById, fetchDealerProductById, updateDealerProduct, deleteDealerProduct, getDealerStoreSettings } from '../../services/dealerService';
import { getActiveDealerId, getStoredDealer } from '../../utils/auth';
import { RETURNABLE_TYPE_OPTIONS, RETURN_WINDOW_OPTIONS, GENERAL_RETURN_REASONS, DAMAGE_ONLY_RETURN_REASONS, normalizeReturnPolicy } from '../../utils/returnPolicy';
import { fetchLiveSubcategoriesForKey } from '../../utils/categoryRouting';
import { resolveDirectImageUrl, verifyImageLoadable } from '../../utils/imageUrl';

const SUBCATEGORIES_BY_CATEGORY = {
  'Agriculture & Farming': [
    'Hybrid Seeds',
    'Fertilizers & Soil Nutrition',
    'Crop Protection & Spraying',
    'Irrigation & Drip Systems',
    'Solar & Sustainable Energy',
    'Farm Machinery & Heavy Equipment'
  ],
  'Electronics & Gadgets': [
    'Smart Ag Tech & Sensors',
    'Solar Pumps & Inverters',
    'Field Surveillance Cameras',
    'Battery Packs & Power Backup',
    'Testing & Measuring Meters',
    'Communication & Telemetry'
  ],
  'Automotive & Spare Parts': [
    'Tractor Engine Components',
    'Hydraulic Pumps & Cylinders',
    'Transmission & Gearboxes',
    'Braking & Clutch Systems',
    'Commercial Farm Tires',
    'Filters, Belts & Bearings'
  ],
  'Groceries': [
    'Fresh Produce & Vegetables',
    'Grains, Pulses & Rice',
    'Cold-Pressed Oils & Ghee',
    'Spices & Condiments',
    'Dairy & Pantry Staples'
  ]
};

export default function EditProduct() {
  const { id } = useParams();
  const navigate = useNavigate();
  const activeId = getActiveDealerId();
  const dealerSettings = getDealerStoreSettings(activeId);
  const storedDealer = getStoredDealer();

  const authorizedCategory = 
    storedDealer?.primaryCategoryName ||
    storedDealer?.primaryCategory ||
    dealerSettings?.businessCategory || 
    dealerSettings?.primaryCategory ||
    (storedDealer?.email?.includes('hub') ? 'Electronics & Gadgets' : 'Agriculture & Farming');

  const fallbackSubcategories =
    SUBCATEGORIES_BY_CATEGORY[authorizedCategory] || SUBCATEGORIES_BY_CATEGORY['Agriculture & Farming'];
  const [availableSubcategories, setAvailableSubcategories] = useState(fallbackSubcategories);

  useEffect(() => {
    let mounted = true;
    fetchLiveSubcategoriesForKey(authorizedCategory)
      .then(({ subcategories }) => {
        if (mounted && subcategories.length > 0) {
          setAvailableSubcategories(subcategories);
        }
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, [authorizedCategory]);

  const [product, setProduct] = useState(null);
  const [formData, setFormData] = useState(null);
  const [specsOpen, setSpecsOpen] = useState(true);
  const [errors, setErrors] = useState({});
  const [saveError, setSaveError] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const fileInputRef = useRef(null);
  const [isDragging, setIsDragging] = useState(false);
  const [imageUrlInput, setImageUrlInput] = useState('');
  const [imageUrlError, setImageUrlError] = useState('');
  const [isCheckingImageUrl, setIsCheckingImageUrl] = useState(false);
  const [failedPreviewUrls, setFailedPreviewUrls] = useState({});

  const handleAddImageUrl = async () => {
    const resolved = resolveDirectImageUrl(imageUrlInput);
    if (!resolved) return;
    setImageUrlError('');
    setIsCheckingImageUrl(true);
    try {
      await verifyImageLoadable(resolved);
      setFormData((prev) => ({
        ...prev,
        images: prev.images.includes(resolved) ? prev.images : [...prev.images, resolved]
      }));
      setFailedPreviewUrls((prev) => {
        const next = { ...prev };
        delete next[resolved];
        return next;
      });
      setImageUrlInput('');
    } catch (err) {
      setImageUrlError(err.message || 'Could not load image from this link.');
    } finally {
      setIsCheckingImageUrl(false);
    }
  };

  const populateForm = (found) => {
    setProduct(found);
    const extracted = extractFormFieldsFromSpecs(found.specs || found.specifications || {});
    const resolvedWarranty = found.warranty && String(found.warranty).trim() ? String(found.warranty).trim() : '';
    setFormData({
      name: found.name || '',
      description: found.description || '',
      category: found.category || 'Agriculture & Farming',
      subcategory: found.subcategory || 'Micro-Irrigation & Tubing',
      sellingPrice: found.price || 0,
      mrpPrice: found.mrp || found.originalPrice || found.price || 0,
      gstRate: String(found.gstRate || '12'),
      sku: found.sku || '',
      stock: found.stock || 0,
      threshold: found.threshold || 10,
      status: found.status || 'active',
      isAcceptingOrders: found.isAcceptingOrders !== false,
      brand: found.brand || '',
      highlights: Array.isArray(found.highlights) ? found.highlights : [],
      variants: Array.isArray(found.variants) ? found.variants : [],
      deliveryDays: found.deliveryInfo?.standardDays || '3 - 5 Business Days',
      dispatchTime: found.deliveryInfo?.dispatchTime || 'Dispatched within 24 Hours',
      shippingFee: found.deliveryInfo?.shippingFee || 'FREE Delivery',
      hasWarranty: Boolean(resolvedWarranty),
      warranty: resolvedWarranty,
      ...extracted,
      returnType: normalizeReturnPolicy(found.returnPolicy).returnType,
      allowedReturnTypes: normalizeReturnPolicy(found.returnPolicy).allowedReturnTypes,
      allowedReturnReasons: normalizeReturnPolicy(found.returnPolicy).allowedReturnReasons.length > 0
        ? normalizeReturnPolicy(found.returnPolicy).allowedReturnReasons
        : DAMAGE_ONLY_RETURN_REASONS,
      returnWindowDays: normalizeReturnPolicy(found.returnPolicy).returnWindowDays,
      images: found.images && found.images.length > 0 ? found.images : [found.image || '/images/card-agri-clean.png']
    });
  };

  useEffect(() => {
    document.title = 'Edit Product | GROVE Dealer Portal';
    window.scrollTo(0, 0);

    let isMounted = true;
    const activeId = getActiveDealerId();
    const found = getDealerProductById(activeId, id);
    if (found) {
      populateForm(found);
    }

    fetchDealerProductById(id, activeId).then((live) => {
      if (!isMounted) return;
      if (live) {
        populateForm(live);
      }
    }).catch(() => {});

    return () => { isMounted = false; };
  }, [id]);

  if (!formData && !product) {
    return (
      <DealerLayout>
        <div className="max-w-xl mx-auto py-16 text-center">
          <AlertCircle className="w-10 h-10 text-neutral-400 mx-auto mb-3" />
          <h2 className="text-xl font-bold text-[#151D18]">Product Not Found</h2>
          <p className="text-xs text-[#717973] mt-1 mb-6">
            The requested product (ID: {id}) could not be located in your dealer catalog.
          </p>
          <Link
            to="/dealer/products"
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#012D1D] text-white text-xs font-bold rounded-xl"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Return to Products</span>
          </Link>
        </div>
      </DealerLayout>
    );
  }

  const handleRemoveImage = (index) => {
    setFormData((prev) => ({
      ...prev,
      images: prev.images.filter((_, i) => i !== index)
    }));
  };

  const handleSetPrimaryImage = (index) => {
    setFormData((prev) => {
      const target = prev.images[index];
      if (!target || index === 0) return prev;
      return {
        ...prev,
        images: [target, ...prev.images.filter((_, i) => i !== index)]
      };
    });
  };

  const compressImage = (file) => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (event) => {
        const rawDataUrl = event.target.result;
        const img = new Image();
        img.onload = () => {
          try {
            const canvas = document.createElement('canvas');
            let width = img.width;
            let height = img.height;
            const maxDim = 800;

            if (width > maxDim || height > maxDim) {
              if (width > height) {
                height = Math.round((height * maxDim) / width);
                width = maxDim;
              } else {
                width = Math.round((width * maxDim) / height);
                height = maxDim;
              }
            }

            canvas.width = width;
            canvas.height = height;
            const ctx = canvas.getContext('2d');
            ctx.drawImage(img, 0, 0, width, height);

            const dataUrl = canvas.toDataURL('image/jpeg', 0.78);
            resolve(dataUrl);
          } catch {
            resolve(rawDataUrl);
          }
        };
        img.onerror = () => resolve(rawDataUrl);
        img.src = rawDataUrl;
      };
      reader.onerror = () => reject(new Error('Failed to read image file'));
      reader.readAsDataURL(file);
    });
  };

  const handleImageFiles = async (files) => {
    if (!files || !files.length) return;
    const validFiles = Array.from(files).filter(
      (f) => f.type.startsWith('image/') || /\.(png|jpe?g|webp|gif|avif|bmp|svg|jfif)$/i.test(f.name || '')
    );
    if (!validFiles.length) {
      setImageUrlError('Please select valid image files (PNG, JPG, JPEG, WEBP).');
      return;
    }

    setImageUrlError('');
    try {
      const compressedUrls = await Promise.all(validFiles.map(compressImage));
      setFormData((prev) => ({
        ...prev,
        images: [...prev.images, ...compressedUrls]
      }));
    } catch (err) {
      setImageUrlError(err.message || 'Unable to process selected image.');
    }
  };

  const handleFileChange = (e) => {
    handleImageFiles(e.target.files);
    e.target.value = '';
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    if (e.dataTransfer?.files) {
      handleImageFiles(e.dataTransfer.files);
    }
  };

  const discountPercent = formData.mrpPrice > formData.sellingPrice
    ? Math.round(((formData.mrpPrice - formData.sellingPrice) / formData.mrpPrice) * 100)
    : 0;

  const variantSummary = getVariantPricingSummary(
    formData.variants,
    formData.sellingPrice,
    formData.mrpPrice,
    formData.stock
  );

  const validate = () => {
    const errs = {};
    if (!formData.name.trim()) errs.name = 'Product name is required';
    if (!formData.sku.trim()) errs.sku = 'SKU is required';
    if (variantSummary.hasVariants) {
      if (formData.variants.some((v) => !v.price || Number(v.price) <= 0)) {
        errs.sellingPrice = 'Every configured variant must have a valid selling price';
      }
    } else if (Number(formData.sellingPrice) <= 0) {
      errs.sellingPrice = 'Valid price is required';
    }
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaveError('');
    if (!validate()) return;
    setIsSaving(true);

    const builtSpecs = buildSpecsRecord(formData);
    const updated = {
      name: formData.name.trim(),
      brand: formData.brand?.trim() || undefined,
      description: formData.description.trim(),
      category: formData.category,
      subcategory: formData.subcategory,
      price: variantSummary.price,
      mrp: variantSummary.mrp,
      originalPrice: variantSummary.mrp,
      discount: variantSummary.discount,
      gstRate: Number(formData.gstRate),
      sku: formData.sku.trim().toUpperCase(),
      stock: variantSummary.stock,
      threshold: Number(formData.threshold) || 10,
      status: formData.status,
      isAcceptingOrders: formData.isAcceptingOrders !== false,
      highlights: Array.isArray(formData.highlights) ? formData.highlights.filter(Boolean) : [],
      variants: normalizeVariantsForPayload(
        formData.variants,
        formData.sellingPrice,
        formData.mrpPrice,
        formData.stock
      ),
      warranty: formData.hasWarranty ? (formData.warranty || '').trim() : '',
      deliveryInfo: {
        standardDays: (formData.deliveryDays || '3 - 5 Business Days').trim(),
        dispatchTime: (formData.dispatchTime || 'Dispatched within 24 Hours').trim(),
        shippingFee: (formData.shippingFee || 'FREE Delivery').trim()
      },
      specs: builtSpecs,
      specifications: builtSpecs,
      returnPolicy: {
        returnType: (formData.allowedReturnTypes?.includes('NO_RETURN') ? 'NO_RETURN' : formData.allowedReturnTypes?.[0]) || formData.returnType || 'RETURN_AND_REFUND',
        allowedReturnTypes: formData.allowedReturnTypes?.length ? formData.allowedReturnTypes : [formData.returnType || 'RETURN_AND_REFUND'],
        allowedReturnReasons: formData.allowedReturnTypes?.includes('NO_RETURN') ? [] : (formData.allowedReturnReasons || []),
        returnWindowDays: formData.allowedReturnTypes?.includes('NO_RETURN') ? 0 : Number(formData.returnWindowDays || 7)
      },
      image: formData.images[0] || '/images/card-agri-clean.png',
      images: formData.images
    };

    const activeId = getActiveDealerId();
    const targetId = product?._id || product?.id || id;
    try {
      await updateDealerProduct(targetId, updated, activeId);
      setIsSaving(false);
      navigate('/dealer/products');
    } catch (err) {
      console.error('Error updating product:', err);
      setSaveError(err.message || 'Failed to save product changes to the server. Please verify your inputs and try again.');
      setIsSaving(false);
    }
  };

  const handleDelete = async () => {
    if (window.confirm(`Are you sure you want to permanently delete "${formData.name}"?`)) {
      const activeId = getActiveDealerId();
      const targetId = product?._id || product?.id || id;
      try {
        await deleteDealerProduct(targetId, activeId);
      } catch (err) {
        console.error('Error deleting product:', err);
      }
      navigate('/dealer/products');
    }
  };

  return (
    <DealerLayout>
      <div className="flex flex-col w-full gap-6">
        {/* Top Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex flex-col gap-1">
            <Link
              to="/dealer/products"
              className="inline-flex items-center gap-1.5 text-[#2C694E] hover:text-[#012D1D] text-xs font-semibold group transition-colors"
            >
              <ArrowLeft className="w-4 h-4 transition-transform group-hover:-translate-x-0.5" />
              <span>Back to Products</span>
            </Link>
            <div className="mt-0.5">
              <h1 className="text-xl sm:text-2xl font-bold text-[#151D18] tracking-tight">
                Edit Product
              </h1>
              <p className="text-xs sm:text-sm text-[#717973] mt-0.5">
                Updating SKU: <span className="font-mono font-bold text-[#012D1D]">{formData.sku}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-start md:self-auto">
            <button
              type="button"
              onClick={handleDelete}
              className="h-10 px-3.5 rounded-xl bg-white text-red-600 font-bold text-xs border border-red-200 shadow-2xs hover:bg-red-50 transition-all flex items-center gap-1.5 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Delete</span>
            </button>

            <button
              type="button"
              disabled={isSaving}
              onClick={handleSave}
              className="h-10 px-5 rounded-xl bg-[#1B4332] text-white font-bold text-xs shadow-sm hover:bg-[#012D1D] active:scale-95 transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              <span>{isSaving ? 'Saving...' : 'Save Changes'}</span>
            </button>
          </div>
        </div>

        {saveError && (
          <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs font-semibold flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
            <span>{saveError}</span>
          </div>
        )}

        {/* 2-Column Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* LEFT: 8 cols */}
          <div className="lg:col-span-8 flex flex-col gap-6">
            {/* Information */}
            <section className="bg-white border border-[#C1C8C2]/40 rounded-2xl p-5 sm:p-6 shadow-2xs flex flex-col gap-4">
              <div className="flex items-center justify-between pb-2 border-b border-neutral-100">
                <span className="text-sm font-bold text-[#151D18]">Product Information</span>
                <span className="text-[10px] font-mono text-[#717973]">{formData.name.length} / 120</span>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-[#151D18]">Product Name</label>
                <input
                  type="text"
                  maxLength={120}
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className={`w-full h-11 px-3.5 rounded-xl bg-[#EDF6ED] border text-xs sm:text-sm text-[#151D18] focus:outline-none focus:bg-white ${
                    errors.name ? 'border-red-500' : 'border-[#C1C8C2]/40 focus:border-[#2C694E]'
                  }`}
                />
                {errors.name && <span className="text-[11px] text-red-500">{errors.name}</span>}
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-[#151D18]">Product Description</label>
                <textarea
                  rows={4}
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full p-3.5 rounded-xl bg-[#EDF6ED] border border-[#C1C8C2]/40 text-xs sm:text-sm text-[#151D18] focus:outline-none focus:bg-white focus:border-[#2C694E] resize-y"
                />
              </div>
            </section>

            {/* Product Images */}
            <section className="bg-white border border-[#C1C8C2]/40 rounded-2xl p-5 sm:p-6 shadow-2xs flex flex-col gap-4">
              <div className="flex items-center justify-between pb-2 border-b border-neutral-100">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-[#2C694E]" />
                  <h2 className="text-sm font-bold text-[#151D18]">Product Images</h2>
                </div>
                <span className="text-[10px] font-semibold text-[#717973]">
                  {formData.images.length} uploaded
                </span>
              </div>

              {/* Upload Dropzone */}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                multiple
                onChange={handleFileChange}
                className="hidden"
              />
              <div 
                onClick={() => fileInputRef.current?.click()}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                className={`p-6 rounded-2xl border-2 border-dashed transition-all cursor-pointer flex flex-col items-center justify-center text-center group ${
                  isDragging
                    ? 'border-[#2C694E] bg-[#EDF6ED] scale-[1.01]'
                    : 'border-[#C1C8C2]/80 bg-[#EDF6ED]/60 hover:bg-[#EDF6ED] hover:border-[#2C694E]'
                }`}
              >
                <div className="w-10 h-10 rounded-xl bg-white shadow-2xs flex items-center justify-center text-[#2C694E] group-hover:scale-110 transition-transform">
                  <Upload className="w-5 h-5" />
                </div>
                <div className="mt-2.5 flex flex-col gap-0.5">
                  <span className="text-xs font-bold text-[#151D18]">
                    Click or drag images to upload from your PC
                  </span>
                  <span className="text-[11px] text-[#717973]">
                    PNG, JPG, WEBP formats up to 10MB
                  </span>
                </div>
              </div>

              {/* Add Photo by Image URL / Link */}
              <div className="space-y-1.5">
                <label className="text-[11px] font-semibold text-[#151D18] block">
                  Or Add Photo by Image Link (URL)
                </label>
                <div className="flex gap-2">
                  <input
                    type="url"
                    value={imageUrlInput}
                    onChange={(e) => {
                      setImageUrlInput(e.target.value);
                      if (imageUrlError) setImageUrlError('');
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddImageUrl();
                      }
                    }}
                    placeholder="https://example.com/product-photo.jpg"
                    className="flex-1 h-10 px-3 rounded-xl bg-[#EDF6ED] border border-[#C1C8C2]/40 text-xs sm:text-sm text-[#151D18] focus:outline-none focus:bg-white focus:border-[#2C694E]"
                  />
                  <button
                    type="button"
                    disabled={isCheckingImageUrl}
                    onClick={handleAddImageUrl}
                    className="px-4 h-10 rounded-xl bg-[#012D1D] hover:bg-[#1B4332] text-white text-xs font-bold cursor-pointer shrink-0 transition-colors disabled:opacity-60"
                  >
                    {isCheckingImageUrl ? 'Checking...' : 'Add Link'}
                  </button>
                </div>
                {imageUrlError && (
                  <p className="text-[11px] text-red-600 font-medium">{imageUrlError}</p>
                )}
              </div>

              {/* Uploaded Previews */}
              {formData.images.length > 0 && (
                <div className="grid grid-cols-3 gap-3 pt-1">
                  {formData.images.map((img, idx) => (
                    <div key={idx} className="relative group rounded-xl overflow-hidden bg-neutral-100 border border-[#C1C8C2]/40 aspect-square">
                      {failedPreviewUrls[img] ? (
                        <div className="w-full h-full flex flex-col items-center justify-center p-2 text-center bg-rose-50 text-rose-700 text-[10px] font-semibold">
                          <span>Image link failed to load</span>
                        </div>
                      ) : (
                        <img
                          src={img}
                          alt={`Preview ${idx}`}
                          referrerPolicy="no-referrer"
                          onError={() => setFailedPreviewUrls((prev) => ({ ...prev, [img]: true }))}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                      )}
                      {idx === 0 && (
                        <div className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-[#012D1D] text-white text-[9px] font-bold uppercase tracking-wider">
                          Primary
                        </div>
                      )}
                      <div className="absolute inset-0 bg-[#012D1D]/45 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity flex items-center justify-center gap-1.5">
                        {idx > 0 && (
                          <button
                            type="button"
                            onClick={() => handleSetPrimaryImage(idx)}
                            className="px-2 py-1 rounded-lg bg-white text-[#012D1D] hover:bg-[#EDF6ED] text-[10px] font-bold shadow-sm cursor-pointer"
                            title="Make primary photo"
                          >
                            Primary
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleRemoveImage(idx)}
                          className="w-7 h-7 rounded-lg bg-white text-red-600 hover:bg-red-50 flex items-center justify-center shadow-sm cursor-pointer"
                          title="Remove image"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Category & Specs */}
            <section className="bg-white border border-[#C1C8C2]/40 rounded-2xl p-5 sm:p-6 shadow-2xs flex flex-col gap-4">
              <span className="text-sm font-bold text-[#151D18] pb-2 border-b border-neutral-100">
                Category &amp; Specifications
              </span>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-semibold text-[#151D18]">Authorized Category</label>
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[#2C694E] bg-[#EDF6ED] px-2 py-0.5 rounded-md">
                      <Lock className="w-2.5 h-2.5" />
                      Locked to Dealership
                    </span>
                  </div>
                  <div className="relative">
                    <input
                      type="text"
                      readOnly
                      value={authorizedCategory}
                      className="w-full h-11 px-3.5 pr-8 rounded-xl bg-neutral-100 border border-[#C1C8C2]/60 text-xs sm:text-sm font-bold text-[#151D18] cursor-not-allowed select-none"
                    />
                    <Lock className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#717973] pointer-events-none" />
                  </div>
                  <p className="text-[11px] text-[#717973]">
                    Your verified dealership is authorized exclusively for <strong>{authorizedCategory}</strong>.
                  </p>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-semibold text-[#151D18]">Subcategory</label>
                  <select
                    value={formData.subcategory}
                    onChange={(e) => setFormData({ ...formData, subcategory: e.target.value })}
                    className="w-full h-11 px-3.5 rounded-xl bg-[#EDF6ED] border border-[#C1C8C2]/40 text-xs sm:text-sm text-[#151D18] focus:outline-none focus:bg-white focus:border-[#2C694E] cursor-pointer"
                  >
                    {formData.subcategory && !availableSubcategories.includes(formData.subcategory) && (
                      <option value={formData.subcategory}>{formData.subcategory}</option>
                    )}
                    {availableSubcategories.map((sub) => (
                      <option key={sub} value={sub}>{sub}</option>
                    ))}
                  </select>
                  <p className="text-[11px] text-[#717973]">
                    Authorized sector subcategories.
                  </p>
                </div>
              </div>

            </section>

            {/* Flipkart-Style Brand, Highlights, Specs, Delivery Period, Optional Warranty & Order Control */}
            <DealerProductExtraSections formData={formData} setFormData={setFormData} />

            {/* Pricing & Stock */}
            <section className="bg-white border border-[#C1C8C2]/40 rounded-2xl p-5 sm:p-6 shadow-2xs flex flex-col gap-4">
              <span className="text-sm font-bold text-[#151D18] pb-2 border-b border-neutral-100">
                Pricing &amp; Inventory
              </span>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-semibold text-[#151D18]">Selling Price (₹)</label>
                  <input
                    type="number"
                    value={formData.sellingPrice}
                    onChange={(e) => setFormData({ ...formData, sellingPrice: e.target.value })}
                    className="w-full h-11 px-3.5 rounded-xl bg-[#EDF6ED] border border-[#C1C8C2]/40 text-sm font-bold text-[#151D18]"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-semibold text-[#151D18]">MRP Price (₹)</label>
                  <input
                    type="number"
                    value={formData.mrpPrice}
                    onChange={(e) => setFormData({ ...formData, mrpPrice: e.target.value })}
                    className="w-full h-11 px-3.5 rounded-xl bg-[#EDF6ED] border border-[#C1C8C2]/40 text-sm font-medium text-[#717973]"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-semibold text-[#151D18]">Available Stock</label>
                  <input
                    type="number"
                    min={0}
                    value={formData.stock}
                    onChange={(e) => setFormData({ ...formData, stock: e.target.value })}
                    className="w-full h-11 px-3.5 rounded-xl bg-[#EDF6ED] border border-[#C1C8C2]/40 text-sm font-bold text-[#151D18]"
                  />
                </div>
              </div>
            </section>
          </div>

          {/* RIGHT: 4 cols */}
          <div className="lg:col-span-4 flex flex-col gap-6 lg:sticky lg:top-20">
            {/* Status Card */}
            <div className="bg-white border border-[#C1C8C2]/40 rounded-2xl p-5 shadow-2xs flex flex-col gap-4">
              <div className="flex items-center justify-between pb-2 border-b border-neutral-100">
                <h3 className="text-xs font-bold text-[#151D18]">Catalog Visibility</h3>
                <label className="relative inline-flex items-center cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={formData.status === 'active'}
                    onChange={(e) => setFormData({ ...formData, status: e.target.checked ? 'active' : 'draft' })}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-neutral-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#2C694E]" />
                </label>
              </div>

              <div className="flex items-center justify-between p-3 rounded-xl bg-[#EDF6ED] text-xs">
                <span className="font-semibold text-[#151D18]">Status</span>
                <span className={`px-2.5 py-0.5 rounded-full font-bold text-[10px] ${
                  formData.status === 'active' ? 'bg-[#AEEECB] text-[#0E5138]' : 'bg-neutral-200 text-neutral-700'
                }`}>
                  {formData.status === 'active' ? 'Active' : 'Draft'}
                </span>
              </div>
            </div>

            {/* Return & Replacement Policy card */}
            <div className="bg-white border border-[#C1C8C2]/40 rounded-2xl p-5 shadow-2xs flex flex-col gap-3.5">
              <div className="pb-2 border-b border-neutral-100">
                <h3 className="text-xs font-bold text-[#151D18]">Return &amp; Replacement Policy</h3>
                <p className="text-[11px] text-[#717973] mt-0.5">Select one or more return options for buyers</p>
              </div>

              <div className="flex flex-col gap-2">
                {RETURNABLE_TYPE_OPTIONS.map((opt) => {
                  const selected = (formData.allowedReturnTypes || []).includes(opt.value);
                  return (
                    <label
                      key={opt.value}
                      className={`flex items-center gap-2.5 p-2.5 rounded-xl border text-xs font-semibold cursor-pointer transition-colors ${
                        selected
                          ? 'bg-[#EDF6ED] border-[#2C694E]/40 text-[#012D1D]'
                          : 'bg-neutral-50 border-neutral-200/70 text-neutral-600'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={selected}
                        onChange={() => {
                          const current = (formData.allowedReturnTypes || []).filter((t) => t !== 'NO_RETURN');
                          const next = selected
                            ? current.filter((t) => t !== opt.value)
                            : [...current, opt.value];
                          const finalTypes = next.length > 0 ? next : ['NO_RETURN'];
                          setFormData({
                            ...formData,
                            allowedReturnTypes: finalTypes,
                            returnType: finalTypes[0],
                            returnWindowDays: finalTypes.includes('NO_RETURN') ? 0 : (formData.returnWindowDays || 7)
                          });
                        }}
                        className="w-4 h-4 rounded border-neutral-300 text-[#1B4332] focus:ring-[#1B4332]"
                      />
                      <span>{opt.label}</span>
                    </label>
                  );
                })}

                <label
                  className={`flex items-center gap-2.5 p-2.5 rounded-xl border text-xs font-semibold cursor-pointer transition-colors ${
                    (formData.allowedReturnTypes || []).includes('NO_RETURN')
                      ? 'bg-amber-50 border-amber-300 text-amber-900'
                      : 'bg-neutral-50 border-neutral-200/70 text-neutral-600'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={(formData.allowedReturnTypes || []).includes('NO_RETURN')}
                    onChange={(e) => {
                      const next = e.target.checked ? ['NO_RETURN'] : ['RETURN_AND_REFUND'];
                      setFormData({
                        ...formData,
                        allowedReturnTypes: next,
                        returnType: next[0],
                        returnWindowDays: e.target.checked ? 0 : 7
                      });
                    }}
                    className="w-4 h-4 rounded border-neutral-300 text-amber-700 focus:ring-amber-600"
                  />
                  <span>No Returns (Final Sale)</span>
                </label>
              </div>

              {!(formData.allowedReturnTypes || []).includes('NO_RETURN') && (
                <>
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[11px] font-semibold text-[#717973]">Return Window (Days from Delivery)</label>
                    <select
                      value={formData.returnWindowDays}
                      onChange={(e) => setFormData({ ...formData, returnWindowDays: Number(e.target.value) })}
                      className="h-10 px-3 rounded-xl bg-[#EDF6ED] border border-[#C1C8C2]/40 text-xs font-semibold text-[#151D18] focus:outline-none focus:bg-white focus:border-[#2C694E]"
                    >
                      {RETURN_WINDOW_OPTIONS.map((d) => (
                        <option key={d} value={d}>{d} Days</option>
                      ))}
                    </select>
                  </div>

                  <div className="flex flex-col gap-1.5 pt-1">
                    <label className="text-[11px] font-semibold text-[#717973]">Allowed Return Reasons (Shown to Buyer)</label>
                    <div className="flex flex-col gap-1.5 max-h-48 overflow-y-auto pr-1">
                      {GENERAL_RETURN_REASONS.map((reasonText) => {
                        const checked = (formData.allowedReturnReasons || []).includes(reasonText);
                        return (
                          <label
                            key={reasonText}
                            className={`flex items-center gap-2 p-2 rounded-lg border text-[11px] font-medium cursor-pointer transition-colors ${
                              checked
                                ? 'bg-[#EDF6ED] border-[#2C694E]/40 text-[#012D1D]'
                                : 'bg-neutral-50 border-neutral-200/70 text-neutral-600'
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => {
                                const cur = formData.allowedReturnReasons || [];
                                const next = checked
                                  ? cur.filter((r) => r !== reasonText)
                                  : [...cur, reasonText];
                                if (next.length === 0) return;
                                setFormData({ ...formData, allowedReturnReasons: next });
                              }}
                              className="w-3.5 h-3.5 rounded border-neutral-300 text-[#1B4332] focus:ring-[#1B4332]"
                            />
                            <span>{reasonText}</span>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* Preview Card */}
            <div className="bg-white border border-[#C1C8C2]/40 rounded-2xl p-5 shadow-2xs flex flex-col gap-3">
              <div className="flex items-center gap-1.5 pb-2 border-b border-neutral-100">
                <Eye className="w-4 h-4 text-[#2C694E]" />
                <h3 className="text-xs font-bold text-[#151D18]">Buyer View Preview</h3>
              </div>

              <div className="rounded-2xl overflow-hidden bg-[#EDF6ED]/50 border border-[#C1C8C2]/40">
                <div className="h-40 bg-neutral-100 overflow-hidden">
                  <img
                    src={formData.images[0] || '/images/card-agri-clean.png'}
                    alt="Product"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-4 flex flex-col gap-1.5">
                  <span className="text-[11px] font-semibold text-[#2C694E]">{formData.category}</span>
                  <h4 className="text-sm font-bold text-[#151D18] line-clamp-2">{formData.name}</h4>
                  <div className="flex items-baseline gap-2 pt-1">
                    <span className="text-base font-extrabold text-[#012D1D]">
                      ₹{Number(formData.sellingPrice || 0).toLocaleString('en-IN')}
                    </span>
                    {discountPercent > 0 && (
                      <span className="text-[10px] font-bold text-[#2C694E] bg-[#AEEECB]/70 px-2 py-0.5 rounded-full ml-auto">
                        {discountPercent}% OFF
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </DealerLayout>
  );
}

