'use client';

import { navigateByZone } from '@cheerfully/shared/components/navigation/ZoneAwareLink';

import { useEffect, useRef, useState } from 'react';
import { ZoneAwareLink as Link } from '@cheerfully/shared/components/navigation/ZoneAwareLink';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Check, ImagePlus, X } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { operationsApi } from '@cheerfully/domains/operations';
import { useAuthStore } from '@cheerfully/shared/state/authStore';
import { Category, shopApi } from '@cheerfully/domains/shop';
import { swal } from '@cheerfully/shared/lib/sweetalert';
import styles from './ProductEditorPage.module.css';

const isFileLike = (value: unknown): value is File => {
  if (!value || typeof value !== 'object') return false;

  const file = value as Partial<File>;
  return typeof file.name === 'string' && typeof file.size === 'number' && typeof file.type === 'string';
};

const optionalNumber = z.number().positive('Nilai harus lebih besar dari 0').optional();

const productFormSchema = z.object({
  slug: z
    .string()
    .trim()
    .min(1, 'Slug wajib diisi')
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Slug hanya boleh berisi huruf kecil, angka, dan tanda hubung'),
  nameId: z.string().trim().min(1, 'Nama Bahasa Indonesia wajib diisi'),
  nameEn: z.string().trim().min(1, 'Nama English wajib diisi'),
  descriptionId: z.string().trim().min(1, 'Deskripsi Bahasa Indonesia wajib diisi'),
  descriptionEn: z.string().trim().min(1, 'Deskripsi English wajib diisi'),
  price: z.number().positive('Harga harus lebih besar dari 0'),
  comparePrice: optionalNumber,
  stock: z.number().int('Stok harus berupa bilangan bulat').min(0, 'Stok tidak boleh negatif'),
  sku: z.string().trim().optional(),
  categoryId: z.string().min(1, 'Kategori wajib dipilih'),
  images: z
    .array(z.custom<File>((file) => isFileLike(file), 'File gambar tidak valid'))
    .min(1, 'Minimal satu gambar produk wajib dipilih')
    .max(8, 'Maksimal delapan gambar produk'),
  isActive: z.boolean(),
  isFeatured: z.boolean(),
  weight: optionalNumber,
});

type ProductFormValues = z.infer<typeof productFormSchema>;

const slugify = (value: string) =>
  value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

interface ImagePreviewProps {
  file: File;
  index: number;
  alt: string;
  removeLabel: string;
  onRemove: () => void;
}

function ImagePreview({ file, index, alt, removeLabel, onRemove }: ImagePreviewProps) {
  const [previewUrl, setPreviewUrl] = useState('');

  useEffect(() => {
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  return (
    <figure className={styles.imagePreview}>
      {previewUrl ? (
        <Image
          src={previewUrl}
          alt={`${alt} ${index + 1}`}
          width={300}
          height={300}
          unoptimized
        />
      ) : <div className={styles.imageLoading} />}
      <figcaption>
        <span>{index === 0 ? 'Cover' : `#${index + 1}`}</span>
        <button type="button" onClick={onRemove} aria-label={`${removeLabel} ${file.name}`}>
          <X size={15} aria-hidden="true" />
        </button>
      </figcaption>
    </figure>
  );
}

export function ProductEditorPage() {
  const locale = useLocale();
  const router = useRouter();
  const t = useTranslations('admin.products');
  const token = useAuthStore((state) => state.token);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [categoriesLoading, setCategoriesLoading] = useState(true);
  const [categoriesError, setCategoriesError] = useState('');
  const [submitError, setSubmitError] = useState('');
  const [submitStatus, setSubmitStatus] = useState('');
  const [slugEdited, setSlugEdited] = useState(false);

  const {
    register,
    control,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<ProductFormValues>({
    resolver: zodResolver(productFormSchema),
    defaultValues: {
      slug: '',
      nameId: '',
      nameEn: '',
      descriptionId: '',
      descriptionEn: '',
      price: undefined,
      comparePrice: undefined,
      stock: 0,
      sku: '',
      categoryId: '',
      images: [],
      isActive: true,
      isFeatured: false,
      weight: undefined,
    },
  });

  const nameId = useWatch({ control, name: 'nameId' });
  const images = useWatch({ control, name: 'images' }) || [];
  const slugRegister = register('slug');

  useEffect(() => {
    if (!slugEdited) {
      setValue('slug', slugify(nameId || ''), { shouldValidate: false });
    }
  }, [nameId, setValue, slugEdited]);

  useEffect(() => {
    let active = true;
    setCategoriesLoading(true);
    shopApi
      .getCategories()
      .then((result) => {
        if (active) setCategories(result);
      })
      .catch(() => {
        if (active) setCategoriesError(t('categoryLoadError'));
      })
      .finally(() => {
        if (active) setCategoriesLoading(false);
      });

    return () => {
      active = false;
    };
  }, [t]);

  const handleFiles = (fileList: FileList | null) => {
    if (!fileList) return;

    const newFiles = Array.from(fileList);
    const nextImages = [...images, ...newFiles].slice(0, 8);
    setValue('images', nextImages, { shouldDirty: true, shouldValidate: true });
  };

  const removeImage = (index: number) => {
    setValue(
      'images',
      images.filter((_, imageIndex) => imageIndex !== index),
      { shouldDirty: true, shouldValidate: true }
    );
  };

  const onSubmit = async (values: ProductFormValues) => {
    setSubmitError('');

    try {
      const imageUrls: string[] = [];

      for (const [index, file] of values.images.entries()) {
        setSubmitStatus(t('uploadingImages', { current: index + 1, total: values.images.length }));
        const imageData = new FormData();
        imageData.append('file', file);
        const result = await operationsApi.uploadFile(imageData, token || undefined);
        imageUrls.push(result.url);
      }

      setSubmitStatus(t('savingProduct'));
      await operationsApi.createProduct(
        {
          slug: values.slug.trim(),
          nameId: values.nameId.trim(),
          nameEn: values.nameEn.trim(),
          descriptionId: values.descriptionId.trim(),
          descriptionEn: values.descriptionEn.trim(),
          price: values.price,
          comparePrice: values.comparePrice,
          stock: values.stock,
          sku: values.sku?.trim() || undefined,
          categoryId: values.categoryId,
          images: imageUrls,
          isActive: values.isActive,
          isFeatured: values.isFeatured,
          weight: values.weight,
        },
        token || undefined
      );

      await swal.success(t('successTitle'), t('successMessage'));
      navigateByZone(router, `/${locale}/admin/products`);
    } catch (error) {
      setSubmitStatus('');
      setSubmitError(error instanceof Error ? error.message : t('genericError'));
    }
  };

  return (
    <main className={styles.page}>
      <Link href={`/${locale}/admin/products`} className={styles.backLink}>
        <ArrowLeft size={17} aria-hidden="true" />
        <span>{t('backToProducts')}</span>
      </Link>

      <section className={styles.editorCard} aria-labelledby="product-editor-title">
        <header className={styles.pageHeader}>
          <div>
            <p className={styles.eyebrow}>{t('eyebrow')}</p>
            <h1 id="product-editor-title" className={styles.pageTitle}>{t('editorTitle')}</h1>
            <p className={styles.pageDescription}>{t('editorDescription')}</p>
          </div>
        </header>

        <form className={styles.form} onSubmit={handleSubmit(onSubmit)} noValidate>
          <section className={styles.formSection}>
            <div className={styles.sectionHeading}>
              <h2>{t('identityHeading')}</h2>
              <p>{t('identityDescription')}</p>
            </div>
            <div className={styles.formGrid}>
              <label className={styles.fieldGroup}>
                <span className={styles.fieldLabel}>{t('nameId')}</span>
                <input {...register('nameId')} className={`${styles.input} ${errors.nameId ? styles.fieldError : ''}`} placeholder={t('nameIdPlaceholder')} aria-invalid={Boolean(errors.nameId)} />
                {errors.nameId && <span className={styles.errorText}>{errors.nameId.message}</span>}
              </label>
              <label className={styles.fieldGroup}>
                <span className={styles.fieldLabel}>{t('nameEn')}</span>
                <input {...register('nameEn')} className={`${styles.input} ${errors.nameEn ? styles.fieldError : ''}`} placeholder={t('nameEnPlaceholder')} aria-invalid={Boolean(errors.nameEn)} />
                {errors.nameEn && <span className={styles.errorText}>{errors.nameEn.message}</span>}
              </label>
              <label className={styles.fieldGroup}>
                <span className={styles.fieldLabel}>{t('slug')}</span>
                <input
                  {...slugRegister}
                  className={`${styles.input} ${errors.slug ? styles.fieldError : ''}`}
                  placeholder={t('slugPlaceholder')}
                  autoComplete="off"
                  aria-invalid={Boolean(errors.slug)}
                  onChange={(event) => {
                    setSlugEdited(true);
                    slugRegister.onChange(event);
                  }}
                />
                <span className={styles.fieldHint}>{t('slugHint')}</span>
                {errors.slug && <span className={styles.errorText}>{errors.slug.message}</span>}
              </label>
              <label className={styles.fieldGroup}>
                <span className={styles.fieldLabel}>{t('category')}</span>
                <select {...register('categoryId')} className={`${styles.input} ${styles.select} ${errors.categoryId ? styles.fieldError : ''}`} disabled={categoriesLoading} aria-invalid={Boolean(errors.categoryId)}>
                  <option value="">{categoriesLoading ? t('categoryLoading') : t('categoryPlaceholder')}</option>
                  {categories.map((category) => (
                    <option key={category.id} value={category.id}>
                      {locale === 'id' ? category.nameId : category.nameEn}
                    </option>
                  ))}
                </select>
                {categoriesError && <span className={styles.errorText}>{categoriesError}</span>}
                {errors.categoryId && <span className={styles.errorText}>{errors.categoryId.message}</span>}
              </label>
            </div>
          </section>

          <section className={styles.formSection}>
            <div className={styles.sectionHeading}>
              <h2>{t('descriptionHeading')}</h2>
              <p>{t('descriptionDescription')}</p>
            </div>
            <div className={styles.formGrid}>
              <label className={styles.fieldGroup}>
                <span className={styles.fieldLabel}>{t('descriptionId')}</span>
                <textarea {...register('descriptionId')} className={`${styles.textarea} ${errors.descriptionId ? styles.fieldError : ''}`} rows={7} placeholder={t('descriptionIdPlaceholder')} aria-invalid={Boolean(errors.descriptionId)} />
                {errors.descriptionId && <span className={styles.errorText}>{errors.descriptionId.message}</span>}
              </label>
              <label className={styles.fieldGroup}>
                <span className={styles.fieldLabel}>{t('descriptionEn')}</span>
                <textarea {...register('descriptionEn')} className={`${styles.textarea} ${errors.descriptionEn ? styles.fieldError : ''}`} rows={7} placeholder={t('descriptionEnPlaceholder')} aria-invalid={Boolean(errors.descriptionEn)} />
                {errors.descriptionEn && <span className={styles.errorText}>{errors.descriptionEn.message}</span>}
              </label>
            </div>
          </section>

          <section className={styles.formSection}>
            <div className={styles.sectionHeading}>
              <h2>{t('pricingHeading')}</h2>
              <p>{t('pricingDescription')}</p>
            </div>
            <div className={styles.formGrid}>
              <label className={styles.fieldGroup}>
                <span className={styles.fieldLabel}>{t('price')}</span>
                <input {...register('price', { valueAsNumber: true })} type="number" min="0" step="1000" className={`${styles.input} ${errors.price ? styles.fieldError : ''}`} placeholder={t('pricePlaceholder')} aria-invalid={Boolean(errors.price)} />
                {errors.price && <span className={styles.errorText}>{errors.price.message}</span>}
              </label>
              <label className={styles.fieldGroup}>
                <span className={styles.fieldLabel}>{t('comparePrice')}</span>
                <input {...register('comparePrice', { setValueAs: (value) => value === '' ? undefined : Number(value) })} type="number" min="0" step="1000" className={`${styles.input} ${errors.comparePrice ? styles.fieldError : ''}`} placeholder={t('comparePricePlaceholder')} aria-invalid={Boolean(errors.comparePrice)} />
                {errors.comparePrice && <span className={styles.errorText}>{errors.comparePrice.message}</span>}
              </label>
              <label className={styles.fieldGroup}>
                <span className={styles.fieldLabel}>{t('stock')}</span>
                <input {...register('stock', { valueAsNumber: true })} type="number" min="0" step="1" className={`${styles.input} ${errors.stock ? styles.fieldError : ''}`} placeholder={t('stockPlaceholder')} aria-invalid={Boolean(errors.stock)} />
                {errors.stock && <span className={styles.errorText}>{errors.stock.message}</span>}
              </label>
              <label className={styles.fieldGroup}>
                <span className={styles.fieldLabel}>{t('sku')}</span>
                <input {...register('sku')} className={styles.input} placeholder={t('skuPlaceholder')} autoComplete="off" />
                <span className={styles.fieldHint}>{t('skuHint')}</span>
              </label>
              <label className={styles.fieldGroup}>
                <span className={styles.fieldLabel}>{t('weight')}</span>
                <input {...register('weight', { setValueAs: (value) => value === '' ? undefined : Number(value) })} type="number" min="0" step="0.1" className={`${styles.input} ${errors.weight ? styles.fieldError : ''}`} placeholder={t('weightPlaceholder')} aria-invalid={Boolean(errors.weight)} />
                <span className={styles.fieldHint}>{t('weightHint')}</span>
                {errors.weight && <span className={styles.errorText}>{errors.weight.message}</span>}
              </label>
            </div>
          </section>

          <section className={styles.formSection}>
            <div className={styles.sectionHeading}>
              <h2>{t('imagesHeading')}</h2>
              <p>{t('imagesDescription')}</p>
            </div>
            <div className={`${styles.uploadBox} ${errors.images ? styles.fieldError : ''}`}>
              <ImagePlus size={24} aria-hidden="true" />
              <strong>{t('chooseImages')}</strong>
              <span>{t('imagesHint')}</span>
              <input ref={fileInputRef} type="file" accept="image/*" multiple className={styles.fileInput} onChange={(event) => handleFiles(event.target.files)} />
              <button type="button" className={styles.uploadButton} onClick={() => fileInputRef.current?.click()}>{t('browseImages')}</button>
            </div>
            {errors.images && <span className={styles.errorText}>{String(errors.images.message)}</span>}
            {images.length > 0 && (
              <div className={styles.imageGrid}>
                {images.map((file, index) => (
                  <ImagePreview key={`${file.name}-${file.lastModified}-${index}`} file={file} index={index} alt={t('imagePreviewAlt')} removeLabel={t('removeImage')} onRemove={() => removeImage(index)} />
                ))}
              </div>
            )}
          </section>

          <section className={styles.formSection}>
            <div className={styles.sectionHeading}>
              <h2>{t('visibilityHeading')}</h2>
              <p>{t('visibilityDescription')}</p>
            </div>
            <div className={styles.toggleGrid}>
              <Controller
                name="isActive"
                control={control}
                render={({ field }) => (
                  <label className={styles.toggleCard}>
                    <input type="checkbox" checked={field.value} onChange={field.onChange} />
                    <span className={styles.checkboxVisual}><Check size={14} aria-hidden="true" /></span>
                    <span><strong>{t('activeProduct')}</strong><small>{t('activeProductHint')}</small></span>
                  </label>
                )}
              />
              <Controller
                name="isFeatured"
                control={control}
                render={({ field }) => (
                  <label className={styles.toggleCard}>
                    <input type="checkbox" checked={field.value} onChange={field.onChange} />
                    <span className={styles.checkboxVisual}><Check size={14} aria-hidden="true" /></span>
                    <span><strong>{t('featuredProduct')}</strong><small>{t('featuredProductHint')}</small></span>
                  </label>
                )}
              />
            </div>
          </section>

          {submitError && <p className={styles.submitError} role="alert">{submitError}</p>}
          {submitStatus && <p className={styles.submitStatus} role="status">{submitStatus}</p>}

          <div className={styles.formActions}>
            <button type="button" className={styles.secondaryButton} onClick={() => navigateByZone(router, `/${locale}/admin/products`)} disabled={isSubmitting}>{t('cancel')}</button>
            <button type="submit" className={styles.primaryButton} disabled={isSubmitting || categoriesLoading}>
              {isSubmitting ? t('saving') : t('save')}
            </button>
          </div>
        </form>
      </section>
    </main>
  );
}
