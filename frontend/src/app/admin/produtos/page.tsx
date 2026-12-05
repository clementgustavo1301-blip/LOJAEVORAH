'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  fetchProducts,
  fetchCategories,
  getStoredProductsSnapshot,
  updateProductSupplier,
  createProductFromImport,
  deleteProduct,
  detectSupplierPlatform,
  FALLBACK_CATEGORIES,
} from '@/lib/api';
import {
  getStoredSuppliers,
  inferSupplierNameFromUrl,
  resolveSupplierPreset,
  SUPPLIER_PLATFORM_META,
} from '@/lib/suppliers';
import {
  cleanWhiteLabelDescription,
  cleanWhiteLabelTitle,
} from '@/lib/catalog-sanitizer';
import { Category, Product, FinishType, Supplier, SupplierPlatform } from '@/types';
import {
  Package,
  Store,
  Edit3,
  Search,
  Check,
  RefreshCw,
  Plus,
  Link2,
  Image as ImageIcon,
  Trash2,
  Upload,
  Star,
} from 'lucide-react';
import { AdminModal } from '@/components/admin/admin-modal';

function parseCurrencyInput(raw: string, fallback: number): number {
  const cleaned = raw.replace(/[^\d.,]/g, '').trim();
  if (!cleaned) return fallback;
  const normalized = cleaned.includes(',')
    ? cleaned.replace(/\./g, '').replace(',', '.')
    : cleaned;
  const value = Number.parseFloat(normalized);
  return Number.isFinite(value) && value > 0 ? Math.round(value * 100) / 100 : fallback;
}

function ProductPlacementFields({
  categories,
  categoryId,
  onCategoryChange,
  isBestSeller,
  onToggleBestSeller,
  isNew,
  onToggleNew,
  isFeatured,
  onToggleFeatured,
}: {
  categories: Category[];
  categoryId: string;
  onCategoryChange: (id: string) => void;
  isBestSeller: boolean;
  onToggleBestSeller: () => void;
  isNew: boolean;
  onToggleNew: () => void;
  isFeatured: boolean;
  onToggleFeatured: () => void;
}) {
  const sectionOptions = [
    {
      id: 'bestSeller',
      label: 'Mais Vendidos',
      hint: 'Seção Peças Mais Desejadas',
      checked: isBestSeller,
      onToggle: onToggleBestSeller,
    },
    {
      id: 'isNew',
      label: 'Lançamentos',
      hint: 'Seção Lançamentos Recentes',
      checked: isNew,
      onToggle: onToggleNew,
    },
    {
      id: 'isFeatured',
      label: 'Destaque',
      hint: 'Curadoria do catálogo',
      checked: isFeatured,
      onToggle: onToggleFeatured,
    },
  ];

  return (
    <div className="space-y-3 rounded-sm border border-brand-border bg-brand-background/50 p-3">
      <div>
        <label className="text-xs font-medium text-brand-text block mb-1.5">
          Categoria dentro do site
        </label>
        <div className="flex flex-wrap gap-1.5">
          {categories.map((cat) => {
            const active = categoryId === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => onCategoryChange(cat.id)}
                className={`px-3 h-9 sm:h-8 rounded-sm border text-xs sm:text-[11px] font-medium transition-colors flex items-center gap-1 ${
                  active
                    ? 'bg-brand-text text-white border-brand-text'
                    : 'bg-white text-brand-textMuted border-brand-border hover:border-brand-text hover:text-brand-text'
                }`}
              >
                {active && <Check className="w-3 h-3" />}
                <span>{cat.name}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="pt-2 border-t border-brand-border">
        <label className="text-xs font-medium text-brand-text block mb-1.5">
          Vitrines / Seções da loja
        </label>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          {sectionOptions.map((sec) => (
            <button
              key={sec.id}
              type="button"
              onClick={sec.onToggle}
              aria-pressed={sec.checked}
              className={`p-2 rounded-sm border text-left transition-colors flex items-start gap-2 ${
                sec.checked
                  ? 'bg-white border-brand-text text-brand-text'
                  : 'bg-transparent border-brand-border text-brand-textMuted hover:border-brand-text/60'
              }`}
            >
              <span
                className={`mt-0.5 w-4 h-4 rounded-sm border flex items-center justify-center shrink-0 ${
                  sec.checked
                    ? 'bg-brand-text border-brand-text text-white'
                    : 'bg-white border-brand-border'
                }`}
              >
                {sec.checked && <Check className="w-3 h-3" />}
              </span>
              <span className="min-w-0">
                <span className="block text-[11px] font-semibold leading-tight">
                  {sec.label}
                </span>
                <span className="block text-[10px] text-brand-textMuted leading-tight mt-0.5">
                  {sec.hint}
                </span>
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

function SupplierBindingFields({
  suppliers,
  selectedSupplierId,
  onPickSupplier,
  supplierName,
  onSupplierNameChange,
  deliveryDays,
  onDeliveryDaysChange,
}: {
  suppliers: Supplier[];
  selectedSupplierId: string;
  onPickSupplier: (id: string) => void;
  supplierName: string;
  onSupplierNameChange: (name: string) => void;
  deliveryDays: string;
  onDeliveryDaysChange: (days: string) => void;
}) {
  return (
    <div className="space-y-3 rounded-sm border border-brand-border bg-brand-background/50 p-3">
      <div className="flex items-center justify-between gap-2">
        <label className="text-xs font-medium text-brand-text">
          Fornecedor vinculado
        </label>
        <Link
          href="/admin/fornecedores"
          className="text-[11px] text-brand-textMuted hover:text-brand-text underline underline-offset-2"
        >
          Gerenciar fornecedores
        </Link>
      </div>

      {suppliers.length > 0 && (
        <select
          value={selectedSupplierId}
          onChange={(e) => onPickSupplier(e.target.value)}
          className="w-full h-11 sm:h-9 bg-white border border-brand-border rounded-sm px-2.5 text-base sm:text-xs text-brand-text focus:border-brand-text outline-none"
        >
          <option value="">Escolher fornecedor cadastrado (opcional)</option>
          {suppliers.map((sup) => (
            <option key={sup.id} value={sup.id}>
              {sup.name} ({SUPPLIER_PLATFORM_META[sup.platform].shortLabel})
            </option>
          ))}
        </select>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <div>
          <label className="text-[11px] text-brand-textMuted block mb-1">
            Nome do Fornecedor / Loja (uso interno)
          </label>
          <input
            type="text"
            value={supplierName}
            onChange={(e) => onSupplierNameChange(e.target.value)}
            placeholder="Ex: RicKn9ve, Atacado Inox SP..."
            className="w-full h-11 sm:h-9 bg-white border border-brand-border rounded-sm px-2.5 text-base sm:text-xs text-brand-text focus:border-brand-text outline-none"
          />
        </div>
        <div>
          <label className="text-[11px] text-brand-textMuted block mb-1">
            Prazo estimado de entrega
          </label>
          <input
            type="text"
            value={deliveryDays}
            onChange={(e) => onDeliveryDaysChange(e.target.value)}
            placeholder="Ex: 2 a 5 dias úteis"
            className="w-full h-11 sm:h-9 bg-white border border-brand-border rounded-sm px-2.5 text-base sm:text-xs text-brand-text focus:border-brand-text outline-none"
          />
        </div>
      </div>
    </div>
  );
}

function ProductGalleryEditor({
  images,
  onChange,
  onUploadFiles,
  label = 'Fotos do Produto',
}: {
  images: string[];
  onChange: (next: string[]) => void;
  onUploadFiles: (files: FileList | null) => void;
  label?: string;
}) {
  const validImages = images.map((u) => u.trim()).filter(Boolean);

  const handleSetCover = (idx: number) => {
    if (idx <= 0 || idx >= validImages.length) return;
    const selected = validImages[idx];
    onChange([selected, ...validImages.filter((_, i) => i !== idx)]);
  };

  const handleRemove = (idx: number) => {
    onChange(validImages.filter((_, i) => i !== idx));
  };

  const handlePasteMedia = (e: React.ClipboardEvent<HTMLDivElement>) => {
    const items = e.clipboardData?.items;
    if (items && items.length > 0) {
      const imageFiles: File[] = [];
      for (let i = 0; i < items.length; i++) {
        const item = items[i];
        if (item.type.startsWith('image/')) {
          const file = item.getAsFile();
          if (file) imageFiles.push(file);
        }
      }
      if (imageFiles.length > 0) {
        e.preventDefault();
        Promise.all(
          imageFiles.map(
            (file) =>
              new Promise<string>((resolve) => {
                const reader = new FileReader();
                reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '');
                reader.onerror = () => resolve('');
                reader.readAsDataURL(file);
              })
          )
        ).then((dataUrls) => {
          const loaded = dataUrls.filter(Boolean);
          if (loaded.length === 0) return;
          onChange([
            ...validImages.filter((u) => u !== '/images/chain-grumet.webp'),
            ...loaded,
          ]);
        });
        return;
      }
    }

    const pastedText = e.clipboardData?.getData('text') || '';
    const pastedUrls = pastedText.match(/https?:\/\/[^\s"'<>]+\.(?:jpg|jpeg|png|webp)(?:\?[^\s"'<>]*)?/gi);
    if (pastedUrls && pastedUrls.length > 0 && e.target instanceof HTMLElement && e.target.tagName !== 'TEXTAREA') {
      e.preventDefault();
      const merged = Array.from(new Set([...validImages, ...pastedUrls]));
      onChange(merged);
    }
  };

  return (
    <div onPaste={handlePasteMedia} className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label className="text-xs font-medium text-brand-text block">
          {label} ({validImages.length})
        </label>
        <span className="text-[10px] text-brand-textMuted">
          Aceita várias fotos ou colar imagem (Ctrl+V)
        </span>
      </div>

      {validImages.length > 0 && (
        <div className="grid grid-cols-4 sm:grid-cols-5 gap-2">
          {validImages.map((imgUrl, idx) => (
            <div
              key={`${imgUrl.slice(0, 60)}-${idx}`}
              className="relative aspect-[4/5] border border-brand-border bg-brand-background overflow-hidden group rounded-sm"
            >
              <img
                src={imgUrl}
                alt={`Foto ${idx + 1}`}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              {idx === 0 ? (
                <span className="absolute bottom-1 left-1 px-1.5 py-0.5 bg-[#0A0A0A]/90 text-white text-[9px] font-semibold uppercase tracking-wider">
                  Capa
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => handleSetCover(idx)}
                  className="absolute bottom-1 left-1 px-1.5 py-0.5 bg-white/95 hover:bg-[#0A0A0A] hover:text-white text-[#0A0A0A] border border-brand-border text-[9px] font-semibold uppercase tracking-wider flex items-center gap-0.5 transition-colors"
                  title="Definir como foto principal"
                >
                  <Star className="w-2.5 h-2.5" />
                  <span>Capa</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => handleRemove(idx)}
                className="absolute top-1 right-1 w-6 h-6 sm:w-5 sm:h-5 bg-black/80 text-white flex items-center justify-center text-xs opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity"
                aria-label="Remover foto"
              >
                ×
              </button>
            </div>
          ))}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <label className="h-10 sm:h-8 px-3.5 sm:px-3 rounded-sm bg-brand-background hover:bg-brand-elevated border border-brand-border text-brand-text text-xs font-medium flex items-center gap-1.5 cursor-pointer transition-colors">
          <Upload className="w-3.5 h-3.5" />
          <span>Adicionar fotos do aparelho</span>
          <input
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            onChange={(e) => {
              onUploadFiles(e.target.files);
              e.target.value = '';
            }}
          />
        </label>
      </div>

      <textarea
        rows={3}
        value={images.join('\n')}
        onChange={(e) => onChange(e.target.value.split('\n'))}
        placeholder="Cole um ou mais links de fotos (1 por linha) ou pressione Ctrl+V com uma imagem copiada..."
        className="w-full bg-white border border-brand-border rounded-sm p-2.5 text-base sm:text-xs text-brand-text font-mono focus:border-brand-text outline-none"
      />
    </div>
  );
}

export default function AdminProdutosPage() {
  const router = useRouter();
  const [products, setProducts] = useState<Product[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [categories, setCategories] = useState<Category[]>(FALLBACK_CATEGORIES);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [platformFilter, setPlatformFilter] = useState<'ALL' | 'MARKETPLACES' | SupplierPlatform>('ALL');
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);

  // Importação por link
  const [quickLinkUrl, setQuickLinkUrl] = useState('');
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [extractingLink, setExtractingLink] = useState(false);
  const [extractionFeedback, setExtractionFeedback] = useState<string | null>(null);
  const [pastedAdText, setPastedAdText] = useState('');
  const [showPasteHelper, setShowPasteHelper] = useState(false);

  // Modal de Importação (Novo Produto)
  const [importSupplierId, setImportSupplierId] = useState('sup-rickn9ve');
  const [importUrl, setImportUrl] = useState('');
  const [importPlatform, setImportPlatform] = useState<SupplierPlatform>('DIRECT');
  const [importSupplierName, setImportSupplierName] = useState('RicKn9ve');
  const [importName, setImportName] = useState('');
  const [importDescription, setImportDescription] = useState('');
  const [importCategory, setImportCategory] = useState('cat-correntes');
  const [importIsBestSeller, setImportIsBestSeller] = useState(true);
  const [importIsNew, setImportIsNew] = useState(true);
  const [importIsFeatured, setImportIsFeatured] = useState(true);
  const [importCost, setImportCost] = useState('');
  const [importSalePrice, setImportSalePrice] = useState('');
  const [importDeliveryDays, setImportDeliveryDays] = useState('2 a 5 dias úteis');
  const [importImages, setImportImages] = useState<string[]>([]);
  const [importFinishes, setImportFinishes] = useState<FinishType[]>(['silver', 'gold', 'black']);
  const [importSizes, setImportSizes] = useState('');
  const [importingSaving, setImportingSaving] = useState(false);

  // Edição de produto existente
  const [editProductName, setEditProductName] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editCategoryId, setEditCategoryId] = useState('cat-correntes');
  const [editIsBestSeller, setEditIsBestSeller] = useState(true);
  const [editIsNew, setEditIsNew] = useState(true);
  const [editIsFeatured, setEditIsFeatured] = useState(true);
  const [editSupplierId, setEditSupplierId] = useState('');
  const [supplierName, setSupplierName] = useState('');
  const [supplierUrl, setSupplierUrl] = useState('');
  const [supplierCost, setSupplierCost] = useState<string>('');
  const [salePrice, setSalePrice] = useState<string>('');
  const [deliveryDays, setDeliveryDays] = useState('');
  const [editImages, setEditImages] = useState<string[]>([]);
  const [reimportingEdit, setReimportingEdit] = useState(false);
  const [saving, setSaving] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    const loadedSuppliers = getStoredSuppliers().filter((s) => s.isActive);
    setSuppliers(loadedSuppliers);

    if (typeof window !== 'undefined') {
      const requestedId = new URLSearchParams(window.location.search).get('supplierId');
      const matched = loadedSuppliers.find((s) => s.id === requestedId);
      if (matched) {
        setImportSupplierId(matched.id);
        setImportPlatform(matched.platform);
        setImportSupplierName(matched.name);
        setImportDeliveryDays(matched.estimatedDeliveryDays);
        if (matched.websiteUrl) setImportUrl(matched.websiteUrl);
        setIsImportModalOpen(true);
      }
    }

    const instant = getStoredProductsSnapshot();
    if (instant.length > 0) {
      setProducts(instant);
      setLoading(false);
    }
    loadProducts(instant.length === 0);
  }, []);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const loadProducts = async (showSpinner = true) => {
    if (showSpinner) setLoading(true);
    try {
      const [data, cats] = await Promise.all([
        fetchProducts({ fresh: true }),
        fetchCategories().catch(() => FALLBACK_CATEGORIES),
      ]);
      setProducts(data);
      if (cats.length > 0) setCategories(cats);
    } finally {
      setLoading(false);
    }
  };

  const handleFileUpload = (files: FileList | null, target: 'import' | 'edit') => {
    if (!files || files.length === 0) return;

    Array.from(files).forEach((file) => {
      if (!file.type.startsWith('image/')) return;
      const reader = new FileReader();
      reader.onload = () => {
        const result = reader.result as string;
        if (!result) return;
        const appendImage = (prev: string[]) => {
          const clean = prev.filter(
            (u) =>
              u.trim() &&
              u !== '/images/chain-grumet.webp' &&
              !u.includes('images.unsplash.com/photo-1599643478518-a784e5dc4c8f')
          );
          return [...clean, result];
        };
        if (target === 'import') {
          setImportImages(appendImage);
        } else {
          setEditImages(appendImage);
        }
      };
      reader.readAsDataURL(file);
    });
  };

  const handleExtractFromUrl = async (targetUrl: string, rawText?: string) => {
    const cleanUrl = targetUrl.trim();
    if (!cleanUrl && !rawText?.trim()) return;

    if (cleanUrl) setImportUrl(cleanUrl);
    setIsImportModalOpen(true);
    setExtractingLink(true);
    setExtractionFeedback(null);

    const detected = detectSupplierPlatform(cleanUrl);
    setImportPlatform(detected);
    const preset = resolveSupplierPreset(detected);
    const inferredName = cleanUrl ? inferSupplierNameFromUrl(cleanUrl) : preset.defaultSupplierName;
    setImportSupplierName(inferredName);
    setImportDeliveryDays(preset.defaultDeliveryDays);
    if (inferredName === 'RicKn9ve') {
      setImportSupplierId('sup-rickn9ve');
    }

    try {
      const res = await fetch('/api/suppliers/extract', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: cleanUrl, pastedText: rawText || pastedAdText }),
      });

      if (res.ok) {
        const json = await res.json();
        const ext = json.data;
        if (ext) {
          setImportPlatform(ext.platform);
          setImportSupplierName(ext.supplierName);
          if (ext.supplierName === 'RicKn9ve') setImportSupplierId('sup-rickn9ve');
          if (ext.resolvedUrl) setImportUrl(ext.resolvedUrl);
          if (ext.suggestedName) setImportName(ext.suggestedName);
          if (ext.suggestedDescription) setImportDescription(ext.suggestedDescription);
          setImportCategory(ext.suggestedCategory || 'cat-correntes');
          setImportDeliveryDays(ext.estimatedDeliveryDays);
          if (Array.isArray(ext.suggestedSizes) && ext.suggestedSizes.length > 0) {
            setImportSizes(ext.suggestedSizes.join(', '));
          }
          if (Array.isArray(ext.suggestedFinishes) && ext.suggestedFinishes.length > 0) {
            setImportFinishes(ext.suggestedFinishes);
          }
          if (ext.suggestedCost) setImportCost(Number(ext.suggestedCost).toFixed(2));
          if (ext.suggestedPrice) setImportSalePrice(Number(ext.suggestedPrice).toFixed(2));
          if (ext.suggestedImages?.length > 0) {
            setImportImages(ext.suggestedImages);
          }

          const imgCount = Array.isArray(ext.suggestedImages) ? ext.suggestedImages.length : 0;
          if (ext.notice) {
            setExtractionFeedback(ext.notice);
          } else if (ext.priceDetected) {
            setExtractionFeedback(
              `${imgCount > 1 ? `${imgCount} fotos em alta resolução` : 'Foto'}, título e descrição ajustados sem menção ao fornecedor. Revise antes de salvar.`
            );
          } else {
            setExtractionFeedback(
              `${imgCount > 1 ? `${imgCount} fotos` : 'Foto'} e dados iniciais carregados do link. Informe o Custo real abaixo ou cole o texto do anúncio.`
            );
          }
        }
      }
    } catch {
      setExtractionFeedback('Preencha os campos abaixo para concluir o cadastro.');
    } finally {
      setExtractingLink(false);
      setQuickLinkUrl('');
    }
  };

  const handleParseCopiedText = (text: string) => {
    setPastedAdText(text);
    if (!text.trim()) return;

    const lines = text
      .split('\n')
      .map((l) => l.trim())
      .filter((l) => l.length > 2);

    if (lines.length > 0 && !importName.trim()) {
      const titleLine = lines.find((l) => !/^R\$\s*\d/.test(l) && l.length > 5);
      if (titleLine) {
        setImportName(cleanWhiteLabelTitle(titleLine).slice(0, 110));
      }
    }

    if (lines.length > 1 && !importDescription.trim()) {
      const descText = lines
        .filter((l) => !/^R\$\s*\d/.test(l))
        .slice(1)
        .join('\n')
        .trim();
      if (descText.length >= 15) {
        setImportDescription(cleanWhiteLabelDescription(descText, importName || lines[0] || 'Joia EVORAH'));
      }
    }

    const imgUrls = text.match(/https?:\/\/[^\s"'<>]+\.(?:jpg|jpeg|png|webp)(?:\?[^\s"'<>]*)?/gi);
    if (imgUrls && imgUrls.length > 0) {
      setImportImages((prev) => Array.from(new Set([...prev.filter((u) => u.trim()), ...imgUrls])));
    }

    const priceMatch = text.match(/(?:R\$\s*)?(\d{1,4}(?:[.,]\d{2}))/i);
    if (priceMatch?.[1]) {
      const normalized = priceMatch[1].includes(',')
        ? priceMatch[1].replace(/\./g, '').replace(',', '.')
        : priceMatch[1];
      const parsedCost = parseFloat(normalized);
      if (!isNaN(parsedCost) && parsedCost > 0) {
        setImportCost(parsedCost.toFixed(2));
        const recommendedSale = Math.max(99.9, Math.ceil((parsedCost * 3.2) / 10) * 10 - 0.1);
        setImportSalePrice(recommendedSale.toFixed(2));
      }
    }
  };

  const handleSelectPlatformPreset = (plat: SupplierPlatform) => {
    setImportPlatform(plat);
    const preset = resolveSupplierPreset(plat);
    setImportSupplierName(preset.defaultSupplierName);
    setImportDeliveryDays(preset.defaultDeliveryDays);
  };

  const handlePickImportSupplier = (supplierId: string) => {
    setImportSupplierId(supplierId);
    const chosen = suppliers.find((s) => s.id === supplierId);
    if (!chosen) return;
    setImportPlatform(chosen.platform);
    setImportSupplierName(chosen.name);
    setImportDeliveryDays(chosen.estimatedDeliveryDays);
    if (!importUrl.trim() && chosen.websiteUrl) {
      setImportUrl(chosen.websiteUrl);
    }
  };

  const toggleImportFinish = (fin: FinishType) => {
    setImportFinishes((prev) =>
      prev.includes(fin) ? (prev.length > 1 ? prev.filter((f) => f !== fin) : prev) : [...prev, fin]
    );
  };

  const handleCreateImportedProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!importName.trim()) return;

    setImportingSaving(true);
    try {
      const costNum = parseCurrencyInput(importCost, 29.9);
      const priceNum = parseCurrencyInput(importSalePrice, 129.9);
      const cleanImgs = importImages.filter((u) => u.trim().length > 0);
      const parsedSizes = importSizes
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

      const created = await createProductFromImport({
        name: importName.trim(),
        description: importDescription.trim() || `${importName.trim()} em Aço Cirúrgico 316L.`,
        price: priceNum,
        supplierCost: costNum,
        images: cleanImgs.length > 0 ? cleanImgs : ['/images/chain-grumet.webp'],
        categoryId: importCategory,
        isNew: importIsNew,
        isBestSeller: importIsBestSeller,
        isFeatured: importIsFeatured,
        supplierName: importSupplierName.trim() || 'Fornecedor Parceiro',
        supplierUrl: importUrl.trim(),
        estimatedDeliveryDays: importDeliveryDays.trim() || '4 a 8 dias úteis',
        availableFinishes: importFinishes,
        availableSizes: parsedSizes.length > 0 ? parsedSizes : ['50cm', '60cm'],
      });

      setProducts((prev) => [created, ...prev]);
      setIsImportModalOpen(false);
      router.refresh();
      showToast(`Produto "${created.name}" cadastrado.`);

      // Reset
      setImportSupplierId('sup-rickn9ve');
      setImportPlatform('DIRECT');
      setImportSupplierName('RicKn9ve');
      setImportDeliveryDays('2 a 5 dias úteis');
      setImportName('');
      setImportDescription('');
      setImportUrl('');
      setImportCost('');
      setImportSalePrice('');
      setImportSizes('');
      setImportImages([]);
      setImportCategory('cat-correntes');
      setImportIsBestSeller(true);
      setImportIsNew(true);
      setImportIsFeatured(true);
      setExtractionFeedback(null);
      setPastedAdText('');
      setShowPasteHelper(false);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Erro ao cadastrar produto. Tente novamente.');
    } finally {
      setImportingSaving(false);
    }
  };

  const openEditModal = (p: Product) => {
    const matchedSup = suppliers.find(
      (s) => s.name.trim().toLowerCase() === (p.supplierName || '').trim().toLowerCase()
    );
    setSelectedProduct(p);
    setEditProductName(p.name);
    setEditDescription(p.description || '');
    setEditCategoryId(p.categoryId || categories[0]?.id || 'cat-correntes');
    setEditIsBestSeller(Boolean(p.isBestSeller));
    setEditIsNew(Boolean(p.isNew));
    setEditIsFeatured(Boolean(p.isFeatured));
    setEditSupplierId(matchedSup?.id || '');
    setSupplierName(p.supplierName || 'RicKn9ve');
    setSupplierUrl(p.supplierUrl || '');
    setSupplierCost(p.supplierCost ? p.supplierCost.toFixed(2) : '25.00');
    setSalePrice((p.promotionalPrice || p.price).toFixed(2));
    setDeliveryDays(p.estimatedDeliveryDays || '2 a 5 dias úteis');
    setEditImages(p.images?.filter(Boolean) || []);
  };

  const handleCleanEditTexts = () => {
    const cleanedTitle = cleanWhiteLabelTitle(editProductName) || editProductName.trim();
    setEditProductName(cleanedTitle);
    setEditDescription(cleanWhiteLabelDescription(editDescription, cleanedTitle));
    showToast('Título e descrição ajustados sem menção ao fornecedor.');
  };

  const handleReimportEditFromUrl = async () => {
    const url = supplierUrl.trim();
    if (!url) {
      handleCleanEditTexts();
      return;
    }
    setReimportingEdit(true);
    try {
      const res = await fetch('/api/suppliers/extract', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url }),
      });
      if (res.ok) {
        const json = await res.json();
        const ext = json.data;
        if (ext) {
          if (ext.suggestedName) setEditProductName(ext.suggestedName);
          if (ext.suggestedDescription) setEditDescription(ext.suggestedDescription);
          if (ext.supplierName) setSupplierName(ext.supplierName);
          if (Array.isArray(ext.suggestedImages) && ext.suggestedImages.length > 0) {
            setEditImages((prev) =>
              Array.from(
                new Set([
                  ...ext.suggestedImages,
                  ...prev.filter((u) => u.trim() && !u.includes('_mini.')),
                ])
              )
            );
          }
          showToast(ext.notice || 'Fotos e textos reimportados com sucesso.');
        }
      }
    } catch {
      handleCleanEditTexts();
    } finally {
      setReimportingEdit(false);
    }
  };

  const handlePickEditSupplier = (supplierId: string) => {
    setEditSupplierId(supplierId);
    const chosen = suppliers.find((s) => s.id === supplierId);
    if (!chosen) return;
    setSupplierName(chosen.name);
    setDeliveryDays(chosen.estimatedDeliveryDays);
    if (!supplierUrl.trim() && chosen.websiteUrl) {
      setSupplierUrl(chosen.websiteUrl);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProduct) return;
    setSaving(true);

    try {
      const costNum = parseCurrencyInput(supplierCost, 25);
      const priceNum = parseCurrencyInput(salePrice, selectedProduct.price);
      const imgList = editImages.map((s) => s.trim()).filter(Boolean);

      const persisted = await updateProductSupplier(selectedProduct.id, {
        name: editProductName.trim() || undefined,
        description: editDescription.trim() || undefined,
        categoryId: editCategoryId,
        isNew: editIsNew,
        isBestSeller: editIsBestSeller,
        isFeatured: editIsFeatured,
        supplierName: supplierName.trim(),
        supplierUrl: supplierUrl.trim(),
        supplierCost: costNum,
        price: priceNum,
        promotionalPrice: null,
        estimatedDeliveryDays: deliveryDays.trim(),
        images: imgList.length > 0 ? imgList : undefined,
      });

      setProducts((prev) =>
        prev.map((item) =>
          item.id === selectedProduct.id
            ? persisted ?? {
                ...item,
                name: editProductName.trim() || item.name,
                description: editDescription.trim() || item.description,
                categoryId: editCategoryId,
                category: categories.find((c) => c.id === editCategoryId) ?? item.category,
                isNew: editIsNew,
                isBestSeller: editIsBestSeller,
                isFeatured: editIsFeatured,
                price: priceNum,
                promotionalPrice: null,
                supplierName: supplierName.trim(),
                supplierUrl: supplierUrl.trim(),
                supplierCost: costNum,
                estimatedDeliveryDays: deliveryDays.trim(),
                images: imgList.length > 0 ? imgList : item.images,
              }
            : item
        )
      );

      setSelectedProduct(null);
      router.refresh();
      showToast('Produto atualizado.');
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Erro ao atualizar produto no banco.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteProduct = async (p: Product) => {
    if (!confirm(`Deseja remover o produto "${p.name}" da vitrine?`)) return;

    try {
      await deleteProduct(p.id);
      setProducts((prev) => prev.filter((item) => item.id !== p.id));
      router.refresh();
      showToast(`Produto "${p.name}" removido.`);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Erro ao excluir produto.');
    }
  };

  // Métricas
  const totalProducts = products.length;
  const directCount = products.filter((p) => {
    const plat = detectSupplierPlatform(p.supplierUrl, p.supplierName);
    return plat === 'DIRECT' || plat === 'OTHER';
  }).length;
  const marketplaceCount = totalProducts - directCount;
  const platformCount = (plat: SupplierPlatform) =>
    products.filter((p) => detectSupplierPlatform(p.supplierUrl, p.supplierName) === plat).length;

  // Filtros
  const filteredProducts = products.filter((p) => {
    const plat = detectSupplierPlatform(p.supplierUrl, p.supplierName);
    if (platformFilter === 'MARKETPLACES' && (plat === 'DIRECT' || plat === 'OTHER')) {
      return false;
    }
    if (platformFilter !== 'ALL' && platformFilter !== 'MARKETPLACES' && plat !== platformFilter) {
      return false;
    }
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        p.name.toLowerCase().includes(q) ||
        p.supplierName?.toLowerCase().includes(q) ||
        p.supplierUrl?.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const parsedCost = parseCurrencyInput(importCost, 0);
  const parsedSale = parseCurrencyInput(importSalePrice, 0);
  const importProfit = Math.max(0, parsedSale - parsedCost);
  const importMarginPercent = parsedSale > 0 ? ((importProfit / parsedSale) * 100).toFixed(0) : '0';

  return (
    <div className="w-full bg-brand-background py-5 sm:py-8 px-4 sm:px-6 lg:px-8 text-brand-text">
      <div className="max-w-6xl mx-auto space-y-5 sm:space-y-6">
        {/* Cabeçalho */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 sm:gap-4 pb-4 sm:pb-5 border-b border-brand-border">
          <div>
            <h1 className="font-serif text-2xl sm:text-3xl font-medium text-brand-text tracking-tight">
              Gerenciar Produtos
            </h1>
            <p className="text-xs text-brand-textMuted mt-1">
              Cadastre novos itens por link ou gerencie preços e estoque.
            </p>
          </div>

          <div className="grid grid-cols-2 sm:flex items-center gap-2 w-full sm:w-auto">
            <button
              type="button"
              onClick={() => void loadProducts(true)}
              className="h-10 sm:h-9 px-3 rounded-sm border border-brand-border bg-white hover:bg-brand-elevated text-xs font-semibold text-brand-text flex items-center justify-center gap-1.5 transition-colors"
            >
              <RefreshCw className="w-3.5 h-3.5 shrink-0" />
              <span>Atualizar</span>
            </button>
            <button
              type="button"
              onClick={() => setIsImportModalOpen(true)}
              className="h-10 sm:h-9 px-4 rounded-sm bg-brand-text text-white hover:bg-brand-accent text-xs font-semibold uppercase tracking-wider flex items-center justify-center gap-1.5 transition-colors"
            >
              <Plus className="w-4 h-4 shrink-0" />
              <span>Novo produto</span>
            </button>
          </div>
        </div>

        {/* Barra de Importação por Link */}
        <div className="bg-white rounded border border-brand-border p-3.5 sm:p-5">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (quickLinkUrl.trim()) {
                handleExtractFromUrl(quickLinkUrl);
              } else {
                setIsImportModalOpen(true);
              }
            }}
            className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5"
          >
            <div className="relative flex-1 min-w-0">
              <Link2 className="w-4 h-4 text-brand-textMuted absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={quickLinkUrl}
                onChange={(e) => setQuickLinkUrl(e.target.value)}
                onPaste={(e) => {
                  const pasted = e.clipboardData.getData('text').trim();
                  if (/https?:\/\//i.test(pasted)) {
                    e.preventDefault();
                    setQuickLinkUrl(pasted);
                    void handleExtractFromUrl(pasted);
                  }
                }}
                placeholder="Cole o link do produto (RicKn9ve, Shopee, ML, AliExpress...)"
                className="w-full h-11 sm:h-10 pl-9 pr-3 rounded-sm bg-brand-background border border-brand-border text-base sm:text-xs text-brand-text placeholder:text-brand-textMuted focus:border-brand-text outline-none"
              />
            </div>
            <button
              type="submit"
              className="h-11 sm:h-10 px-5 rounded-sm bg-brand-text hover:bg-brand-accent text-white text-xs font-semibold uppercase tracking-wider flex items-center justify-center gap-2 shrink-0 transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>Cadastrar via link</span>
            </button>
          </form>
        </div>

        {/* Métricas */}
        <div className="grid grid-cols-3 gap-2.5 sm:gap-4">
          <div className="bg-white rounded border border-brand-border p-3 sm:p-4">
            <span className="text-[11px] sm:text-xs text-brand-textMuted block truncate">
              Produtos
            </span>
            <span className="text-xl sm:text-2xl font-semibold text-brand-text font-mono mt-0.5 sm:mt-1 block tabular-nums">
              {totalProducts}
            </span>
          </div>

          <div className="bg-white rounded border border-brand-border p-3 sm:p-4">
            <span className="text-[11px] sm:text-xs text-brand-textMuted block truncate">
              Marketplaces
            </span>
            <span className="text-xl sm:text-2xl font-semibold text-brand-text font-mono mt-0.5 sm:mt-1 block tabular-nums">
              {marketplaceCount}
            </span>
          </div>

          <div className="bg-white rounded border border-brand-border p-3 sm:p-4">
            <span className="text-[11px] sm:text-xs text-brand-textMuted block truncate">
              Diretos
            </span>
            <span className="text-xl sm:text-2xl font-semibold text-brand-text font-mono mt-0.5 sm:mt-1 block tabular-nums">
              {directCount}
            </span>
          </div>
        </div>

        {/* Filtros e Busca */}
        <div className="bg-white rounded border border-brand-border p-3.5 sm:p-4 flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center justify-between gap-3">
          <div className="flex overflow-x-auto no-scrollbar sm:flex-wrap items-center gap-1.5 -mx-0.5 px-0.5">
            {[
              { label: `Todos (${totalProducts})`, value: 'ALL' as const },
              { label: `Diretos (${platformCount('DIRECT')})`, value: 'DIRECT' as const },
              { label: `Marketplaces (${marketplaceCount})`, value: 'MARKETPLACES' as const },
              { label: `Mercado Livre (${platformCount('MERCADOLIVRE')})`, value: 'MERCADOLIVRE' as const },
              { label: `AliExpress (${platformCount('ALIEXPRESS')})`, value: 'ALIEXPRESS' as const },
              { label: `Shopee (${platformCount('SHOPEE')})`, value: 'SHOPEE' as const },
              { label: `TikTok (${platformCount('TIKTOK')})`, value: 'TIKTOK' as const },
              { label: `Outros (${platformCount('OTHER')})`, value: 'OTHER' as const },
            ].map((tab) => (
              <button
                key={tab.value}
                type="button"
                onClick={() => setPlatformFilter(tab.value)}
                className={`shrink-0 whitespace-nowrap h-9 sm:h-8 px-3 rounded-sm text-xs transition-colors ${platformFilter === tab.value
                  ? 'bg-brand-text text-white font-medium'
                  : 'bg-brand-background text-brand-text hover:bg-brand-elevated'
                  }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-72">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar por nome ou link..."
              className="w-full h-10 sm:h-9 pl-8 pr-3 bg-brand-background border border-brand-border rounded-sm text-base sm:text-xs text-brand-text placeholder:text-brand-textMuted focus:border-brand-text outline-none"
            />
            <Search className="w-3.5 h-3.5 text-brand-textMuted absolute left-2.5 top-1/2 -translate-y-1/2" />
          </div>
        </div>

        {/* Lista de Produtos */}
        <div className="bg-white rounded border border-brand-border overflow-hidden">
          {loading ? (
            <div className="p-10 text-center text-xs text-brand-textMuted">Carregando produtos...</div>
          ) : filteredProducts.length === 0 ? (
            <div className="p-12 text-center text-xs text-brand-textMuted">Nenhum produto encontrado.</div>
          ) : (
            <div className="divide-y divide-brand-border">
              {filteredProducts.map((p) => {
                const cost = p.supplierCost || 25;
                const sell = p.promotionalPrice || p.price;
                const profit = sell - cost;
                const marginPercent = sell > 0 ? ((profit / sell) * 100).toFixed(0) : '0';

                return (
                  <div key={p.id} className="p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3.5 sm:gap-4 hover:bg-brand-background/40 transition-colors">
                    <div className="flex items-start sm:items-center gap-3 min-w-0 w-full sm:w-auto flex-1">
                      <div className="relative w-14 h-16 rounded-sm bg-brand-background border border-brand-border overflow-hidden shrink-0">
                        {p.images?.[0] ? (
                          <img
                            src={p.images[0]}
                            alt={p.name}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-brand-textMuted">
                            <ImageIcon className="w-4 h-4" />
                          </div>
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <Link href={`/produto/${p.slug}`} target="_blank" className="hover:underline">
                          <h3 className="text-sm font-medium text-brand-text line-clamp-2 sm:truncate leading-snug">
                            {p.name}
                          </h3>
                        </Link>
                        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 mt-1 text-xs text-brand-textMuted">
                          <span>
                            {categories.find((c) => c.id === p.categoryId)?.name ||
                              p.category?.name ||
                              'Sem categoria'}
                          </span>
                          {p.isBestSeller && (
                            <span className="px-1.5 py-0.5 text-[10px] font-medium bg-brand-background border border-brand-border text-brand-text rounded-sm">
                              Mais vendido
                            </span>
                          )}
                          {p.isNew && (
                            <span className="px-1.5 py-0.5 text-[10px] font-medium bg-brand-background border border-brand-border text-brand-text rounded-sm">
                              Lançamento
                            </span>
                          )}
                          {p.supplierName && (
                            <>
                              <span>•</span>
                              <span className="truncate max-w-[160px]">{p.supplierName}</span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-4 sm:gap-6 shrink-0 w-full sm:w-auto justify-between sm:justify-end border-t sm:border-0 border-brand-border pt-3 sm:pt-0">
                      <div className="text-left sm:text-right text-xs tabular-nums">
                        <span className="text-brand-text font-semibold text-sm sm:text-xs block">
                          R$ {sell.toFixed(2).replace('.', ',')}
                        </span>
                        <span className="text-emerald-700 block">
                          Lucro: R$ {profit.toFixed(2).replace('.', ',')} ({marginPercent}%)
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openEditModal(p)}
                          className="h-10 sm:h-8 px-3.5 sm:px-3 rounded-sm border border-brand-border hover:border-brand-text text-xs text-brand-text font-medium flex items-center gap-1.5 transition-colors"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>Editar</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteProduct(p)}
                          className="h-10 w-10 sm:h-8 sm:w-auto sm:px-2.5 rounded-sm border border-red-200 hover:border-red-500 hover:bg-red-50 text-red-600 text-xs font-medium flex items-center justify-center gap-1 transition-colors"
                          title="Excluir"
                          aria-label="Excluir produto"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Modal 1: Importar Produto */}
      <AdminModal
        open={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
        title="Cadastrar Produto"
        subtitle="Importe de qualquer marketplace/site HTTPS ou vincule diretamente a um fornecedor/atacadista."
        maxWidthClass="sm:max-w-xl"
        footer={
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setIsImportModalOpen(false)}
              className="flex-1 sm:flex-none h-11 sm:h-10 px-4 rounded-sm bg-brand-background hover:bg-brand-elevated text-xs font-medium text-brand-text transition-colors"
            >
              Cancelar
            </button>
            <button
              type="submit"
              form="admin-import-product-form"
              disabled={importingSaving}
              className="flex-1 sm:flex-none h-11 sm:h-10 px-5 rounded-sm bg-brand-text text-white hover:bg-brand-accent text-xs font-semibold uppercase tracking-wider transition-colors disabled:opacity-50"
            >
              {importingSaving ? 'Salvando...' : 'Salvar produto'}
            </button>
          </div>
        }
      >
        {extractionFeedback && (
          <div className="mb-3 p-3 rounded-sm bg-brand-background border border-brand-border text-xs text-brand-text space-y-1.5">
            <p>{extractionFeedback}</p>
            <button
              type="button"
              onClick={() => setShowPasteHelper((prev) => !prev)}
              className="text-[11px] font-semibold text-brand-text underline underline-offset-4 hover:text-brand-accent"
            >
              {showPasteHelper
                ? 'Ocultar campo de texto do anúncio'
                : 'Colar texto copiado do anúncio (preenche preço e descrição)'}
            </button>
          </div>
        )}

        {showPasteHelper && (
          <div className="mb-3 p-3 rounded-sm bg-brand-background border border-dashed border-brand-border space-y-1.5">
            <label className="text-[11px] font-medium text-brand-text block">
              Cole aqui o texto copiado do anúncio ou catálogo (incluindo o valor R$):
            </label>
            <textarea
              rows={3}
              value={pastedAdText}
              onChange={(e) => handleParseCopiedText(e.target.value)}
              placeholder="Ex: Colar Corrente Veneziana... R$ 34,90..."
              className="w-full bg-white border border-brand-border rounded-sm p-2.5 text-base sm:text-xs text-brand-text focus:border-brand-text outline-none"
            />
          </div>
        )}

        <form id="admin-import-product-form" onSubmit={handleCreateImportedProduct} className="space-y-4">
          <SupplierBindingFields
            suppliers={suppliers}
            selectedSupplierId={importSupplierId}
            onPickSupplier={handlePickImportSupplier}
            supplierName={importSupplierName}
            onSupplierNameChange={setImportSupplierName}
            deliveryDays={importDeliveryDays}
            onDeliveryDaysChange={setImportDeliveryDays}
          />

          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
              <label className="text-xs font-medium text-brand-text block">
                Link no Fornecedor (opcional)
              </label>
              {!extractionFeedback && (
                <button
                  type="button"
                  onClick={() => setShowPasteHelper((prev) => !prev)}
                  className="text-[11px] text-brand-textMuted hover:text-brand-text underline underline-offset-2"
                >
                  {showPasteHelper ? 'Ocultar texto' : 'Colar texto com preço'}
                </button>
              )}
            </div>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={importUrl}
                onChange={(e) => {
                  const val = e.target.value;
                  setImportUrl(val);
                  const det = detectSupplierPlatform(val);
                  if (det !== 'OTHER') handleSelectPlatformPreset(det);
                }}
                onPaste={(e) => {
                  const pasted = e.clipboardData.getData('text').trim();
                  if (/https?:\/\//i.test(pasted)) {
                    e.preventDefault();
                    setImportUrl(pasted);
                    void handleExtractFromUrl(pasted);
                  }
                }}
                placeholder="https://... (opcional para fabricante/atacado)"
                className="flex-1 min-w-0 h-11 sm:h-10 bg-white border border-brand-border rounded-sm px-3 text-base sm:text-xs text-brand-text focus:border-brand-text outline-none"
              />
              <button
                type="button"
                disabled={extractingLink || !importUrl.trim()}
                onClick={() => handleExtractFromUrl(importUrl)}
                className="h-11 sm:h-10 px-4 rounded-sm bg-brand-text text-white hover:bg-brand-accent text-xs font-semibold uppercase tracking-wider transition-colors disabled:opacity-50 shrink-0"
              >
                {extractingLink ? 'Buscando...' : 'Buscar'}
              </button>
            </div>
          </div>

          <div>
            <label className="text-xs font-medium text-brand-text block mb-1">
              Nome do Produto
            </label>
            <input
              type="text"
              value={importName}
              onChange={(e) => setImportName(e.target.value)}
              placeholder="Ex: Corrente Grumet 316L"
              className="w-full h-11 sm:h-10 bg-white border border-brand-border rounded-sm px-3 text-base sm:text-xs text-brand-text focus:border-brand-text outline-none"
              required
            />
          </div>

          <ProductPlacementFields
            categories={categories}
            categoryId={importCategory}
            onCategoryChange={setImportCategory}
            isBestSeller={importIsBestSeller}
            onToggleBestSeller={() => setImportIsBestSeller((prev) => !prev)}
            isNew={importIsNew}
            onToggleNew={() => setImportIsNew((prev) => !prev)}
            isFeatured={importIsFeatured}
            onToggleFeatured={() => setImportIsFeatured((prev) => !prev)}
          />

          <div>
            <label className="text-xs font-medium text-brand-text block mb-1">
              Descrição do Produto
            </label>
            <textarea
              rows={3}
              value={importDescription}
              onChange={(e) => setImportDescription(e.target.value)}
              placeholder="Descrição extraída do anúncio ou detalhes da joia..."
              className="w-full bg-white border border-brand-border rounded-sm p-2.5 text-base sm:text-xs text-brand-text leading-relaxed focus:border-brand-text outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="min-w-0">
              <label className="text-xs font-medium text-brand-text block mb-1">
                Custo (R$)
              </label>
              <input
                type="text"
                inputMode="decimal"
                value={importCost}
                onChange={(e) => setImportCost(e.target.value)}
                placeholder="29.90"
                className="w-full h-11 sm:h-10 bg-white border border-brand-border rounded-sm px-3 font-mono text-base sm:text-xs text-brand-text focus:border-brand-text outline-none"
                required
              />
            </div>

            <div className="min-w-0">
              <label className="text-xs font-medium text-brand-text block mb-1">
                Venda (R$)
              </label>
              <input
                type="text"
                inputMode="decimal"
                value={importSalePrice}
                onChange={(e) => setImportSalePrice(e.target.value)}
                placeholder="129.90"
                className="w-full h-11 sm:h-10 bg-white border border-brand-border rounded-sm px-3 font-mono text-base sm:text-xs text-brand-text focus:border-brand-text outline-none"
                required
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] bg-brand-background px-3 py-2 border border-brand-border">
            <span className="text-brand-textMuted">
              Fornecedor: <strong className="text-brand-text">{importSupplierName}</strong> ({importPlatform})
            </span>
            <span className="font-semibold text-emerald-700 tabular-nums">
              Lucro estimado: R$ {importProfit.toFixed(2).replace('.', ',')} ({importMarginPercent}%)
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium text-brand-text block mb-1">
                Tamanhos (separados por vírgula)
              </label>
              <input
                type="text"
                value={importSizes}
                onChange={(e) => setImportSizes(e.target.value)}
                placeholder="40cm, 45cm, 50cm, 60cm, 70cm"
                className="w-full h-11 sm:h-9 bg-white border border-brand-border rounded-sm px-3 text-base sm:text-xs text-brand-text focus:border-brand-text outline-none"
              />
            </div>

            <div>
              <label className="text-xs font-medium text-brand-text block mb-1">
                Acabamentos
              </label>
              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    { id: 'gold', label: 'Dourado' },
                    { id: 'silver', label: 'Prata' },
                    { id: 'black', label: 'Preto' },
                  ] as const
                ).map((fin) => {
                  const active = importFinishes.includes(fin.id);
                  return (
                    <button
                      key={fin.id}
                      type="button"
                      onClick={() => toggleImportFinish(fin.id)}
                      className={`px-3 h-9 sm:h-8 rounded-sm border text-xs sm:text-[11px] font-medium transition-colors ${
                        active
                          ? 'bg-brand-text text-white border-brand-text'
                          : 'bg-white text-brand-textMuted border-brand-border hover:border-brand-text'
                      }`}
                    >
                      {fin.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <ProductGalleryEditor
            images={importImages}
            onChange={setImportImages}
            onUploadFiles={(files) => handleFileUpload(files, 'import')}
            label="Fotos do Produto"
          />
        </form>
      </AdminModal>

      {/* Modal 2: Editar Produto */}
      <AdminModal
        open={Boolean(selectedProduct)}
        onClose={() => setSelectedProduct(null)}
        title="Editar Produto"
        subtitle={selectedProduct?.name}
        maxWidthClass="sm:max-w-xl"
        footer={
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setSelectedProduct(null)}
              className="flex-1 sm:flex-none h-11 sm:h-10 px-4 rounded-sm bg-brand-background hover:bg-brand-elevated text-xs font-medium text-brand-text transition-colors"
            >
              Cancelar
            </button>
            <button
              type="submit"
              form="admin-edit-product-form"
              disabled={saving}
              className="flex-1 sm:flex-none h-11 sm:h-10 px-5 rounded-sm bg-brand-text text-white hover:bg-brand-accent text-xs font-semibold uppercase tracking-wider transition-colors disabled:opacity-50"
            >
              {saving ? 'Salvando...' : 'Salvar alterações'}
            </button>
          </div>
        }
      >
        <form id="admin-edit-product-form" onSubmit={handleSave} className="space-y-4">
          <div>
            <div className="flex items-center justify-between gap-2 mb-1">
              <label className="text-xs font-medium text-brand-text block">
                Nome do Produto
              </label>
              <button
                type="button"
                onClick={handleCleanEditTexts}
                className="text-[11px] font-medium text-brand-textMuted hover:text-brand-text underline underline-offset-2"
              >
                Limpar fornecedor e acentos
              </button>
            </div>
            <input
              type="text"
              value={editProductName}
              onChange={(e) => setEditProductName(e.target.value)}
              className="w-full h-11 sm:h-10 bg-white border border-brand-border rounded-sm px-3 text-base sm:text-xs text-brand-text focus:border-brand-text outline-none"
              required
            />
          </div>

          <ProductPlacementFields
            categories={categories}
            categoryId={editCategoryId}
            onCategoryChange={setEditCategoryId}
            isBestSeller={editIsBestSeller}
            onToggleBestSeller={() => setEditIsBestSeller((prev) => !prev)}
            isNew={editIsNew}
            onToggleNew={() => setEditIsNew((prev) => !prev)}
            isFeatured={editIsFeatured}
            onToggleFeatured={() => setEditIsFeatured((prev) => !prev)}
          />

          <div>
            <label className="text-xs font-medium text-brand-text block mb-1">
              Descrição
            </label>
            <textarea
              rows={3}
              value={editDescription}
              onChange={(e) => setEditDescription(e.target.value)}
              className="w-full bg-white border border-brand-border rounded-sm p-2.5 text-base sm:text-xs text-brand-text leading-relaxed focus:border-brand-text outline-none"
            />
          </div>

          <SupplierBindingFields
            suppliers={suppliers}
            selectedSupplierId={editSupplierId}
            onPickSupplier={handlePickEditSupplier}
            supplierName={supplierName}
            onSupplierNameChange={setSupplierName}
            deliveryDays={deliveryDays}
            onDeliveryDaysChange={setDeliveryDays}
          />

          <div>
            <label className="text-xs font-medium text-brand-text block mb-1">
              Link do Produto / Fornecedor (opcional)
            </label>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="url"
                value={supplierUrl}
                onChange={(e) => setSupplierUrl(e.target.value)}
                placeholder="https://www.rik9shop.com.br/..."
                className="flex-1 min-w-0 h-11 sm:h-10 bg-white border border-brand-border rounded-sm px-3 text-base sm:text-xs text-brand-text focus:border-brand-text outline-none"
              />
              <button
                type="button"
                disabled={reimportingEdit || !supplierUrl.trim()}
                onClick={() => void handleReimportEditFromUrl()}
                className="h-11 sm:h-10 px-3.5 rounded-sm border border-brand-border bg-brand-background hover:bg-brand-elevated text-xs font-semibold text-brand-text flex items-center justify-center gap-1.5 shrink-0 transition-colors disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${reimportingEdit ? 'animate-spin' : ''}`} />
                <span>{reimportingEdit ? 'Buscando...' : 'Reimportar'}</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="min-w-0">
              <label className="text-xs font-medium text-brand-text block mb-1">
                Custo (R$)
              </label>
              <input
                type="text"
                inputMode="decimal"
                value={supplierCost}
                onChange={(e) => setSupplierCost(e.target.value)}
                placeholder="25.00"
                className="w-full h-11 sm:h-10 bg-white border border-brand-border rounded-sm px-3 font-mono text-base sm:text-xs text-brand-text focus:border-brand-text outline-none"
                required
              />
            </div>

            <div className="min-w-0">
              <label className="text-xs font-medium text-brand-text block mb-1">
                Venda (R$)
              </label>
              <input
                type="text"
                inputMode="decimal"
                value={salePrice}
                onChange={(e) => setSalePrice(e.target.value)}
                placeholder="129.90"
                className="w-full h-11 sm:h-10 bg-white border border-brand-border rounded-sm px-3 font-mono text-base sm:text-xs text-brand-text focus:border-brand-text outline-none"
                required
              />
            </div>
          </div>

          <ProductGalleryEditor
            images={editImages}
            onChange={setEditImages}
            onUploadFiles={(files) => handleFileUpload(files, 'edit')}
            label="Fotos do Produto"
          />
        </form>
      </AdminModal>

      {/* Toast Feedback */}
      {toastMessage && (
        <div className="fixed bottom-20 md:bottom-6 inset-x-4 sm:inset-x-auto sm:right-6 sm:max-w-sm z-50 bg-[#0A0A0A] text-white px-4 py-3 rounded-sm shadow-lg flex items-center gap-2 text-xs font-medium border border-white/10">
          <Check className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
}
