'use client';

import { useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { EditorContent, useEditor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import {
  Bold,
  Check,
  Heading2,
  Heading3,
  Image as ImageIcon,
  Italic,
  List,
  ListOrdered,
} from 'lucide-react';
import { useSession } from 'next-auth/react';
import { useTranslations } from 'next-intl';
import { contentApi } from '@cheerfully/domains/content';
import { swal } from '@cheerfully/shared/lib/sweetalert';
import styles from './BlogEditorPage.module.css';

const stripHtml = (value: string) => value.replace(/<[^>]*>/g, '').replace(/&nbsp;/g, ' ').trim();
const isFileLike = (value: unknown): value is File => {
  if (!value || typeof value !== 'object') return false;

  const file = value as Partial<File>;
  return typeof file.name === 'string' && typeof file.size === 'number' && typeof file.type === 'string';
};

const normalizeCoverFile = (value: unknown) => {
  if (typeof FileList !== 'undefined' && value instanceof FileList) {
    return value.item(0) || undefined;
  }

  return value;
};

const blogFormSchema = z.object({
  slug: z
    .string()
    .trim()
    .min(1, 'Slug wajib diisi')
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Slug hanya boleh berisi huruf kecil, angka, dan tanda hubung'),
  titleId: z.string().trim().min(1, 'Judul Bahasa Indonesia wajib diisi'),
  excerptId: z.string().trim().optional(),
  contentId: z.string().refine((value) => stripHtml(value).length > 0, 'Konten Bahasa Indonesia wajib diisi'),
  author: z.string().trim().min(1, 'Penulis wajib diisi'),
  category: z.string().trim().min(1, 'Kategori wajib diisi'),
  tags: z.string().optional(),
  coverImage: z.preprocess(
    normalizeCoverFile,
    z
      .any()
      .optional()
      .refine((file) => !file || isFileLike(file), 'File cover tidak valid')
      .refine((file) => !file || (isFileLike(file) && file.size <= 5 * 1024 * 1024), 'Ukuran cover maksimal 5 MB')
      .refine((file) => !file || (isFileLike(file) && file.type.startsWith('image/')), 'Cover harus berupa gambar')
  ),
  isPublished: z.boolean(),
});

type BlogFormValues = z.infer<typeof blogFormSchema>;

interface BlogEditorPageProps {
  token?: string;
  onSaved: () => void | Promise<void>;
  onCancel: () => void;
}

interface RichTextFieldProps {
  label: string;
  value: string;
  error?: string;
  onChange: (value: string) => void;
  onBlur: () => void;
}

function RichTextField({ label, value, error, onChange, onBlur }: RichTextFieldProps) {
  const t = useTranslations('admin.blog');
  const editor = useEditor({
    extensions: [StarterKit],
    content: value,
    immediatelyRender: false,
    onUpdate: ({ editor: currentEditor }) => onChange(currentEditor.getHTML()),
    onBlur,
  });

  useEffect(() => {
    if (editor && value !== editor.getHTML() && !editor.isFocused) {
      editor.commands.setContent(value || '', { emitUpdate: false });
    }
  }, [editor, value]);

  const toolbarButtons = useMemo(
    () => [
      {
        label: t('toolbarBold'),
        icon: <Bold size={16} aria-hidden="true" />,
        active: editor?.isActive('bold'),
        action: () => editor?.chain().focus().toggleBold().run(),
      },
      {
        label: t('toolbarItalic'),
        icon: <Italic size={16} aria-hidden="true" />,
        active: editor?.isActive('italic'),
        action: () => editor?.chain().focus().toggleItalic().run(),
      },
      {
        label: t('toolbarHeadingTwo'),
        icon: <Heading2 size={16} aria-hidden="true" />,
        active: editor?.isActive('heading', { level: 2 }),
        action: () => editor?.chain().focus().toggleHeading({ level: 2 }).run(),
      },
      {
        label: t('toolbarHeadingThree'),
        icon: <Heading3 size={16} aria-hidden="true" />,
        active: editor?.isActive('heading', { level: 3 }),
        action: () => editor?.chain().focus().toggleHeading({ level: 3 }).run(),
      },
      {
        label: t('toolbarBulletList'),
        icon: <List size={16} aria-hidden="true" />,
        active: editor?.isActive('bulletList'),
        action: () => editor?.chain().focus().toggleBulletList().run(),
      },
      {
        label: t('toolbarOrderedList'),
        icon: <ListOrdered size={16} aria-hidden="true" />,
        active: editor?.isActive('orderedList'),
        action: () => editor?.chain().focus().toggleOrderedList().run(),
      },
    ],
    [editor, t]
  );

  return (
    <div className={styles.fieldGroup}>
      <span className={styles.fieldLabel}>{label}</span>
      <div className={`${styles.editorShell} ${error ? styles.fieldError : ''}`}>
        <div className={styles.toolbar} aria-label={`${label} toolbar`}>
          {toolbarButtons.map((button) => (
            <button
              key={button.label}
              type="button"
              className={`${styles.toolbarButton} ${button.active ? styles.toolbarButtonActive : ''}`}
              onClick={button.action}
              aria-label={button.label}
              title={button.label}
              disabled={!editor}
            >
              {button.icon}
            </button>
          ))}
        </div>
        <EditorContent editor={editor} className={styles.editorContent} />
      </div>
      {error && <span className={styles.errorText}>{error}</span>}
    </div>
  );
}

export function BlogEditorPage({ token, onSaved, onCancel }: BlogEditorPageProps) {
  const t = useTranslations('admin.blog');
  const { data: session } = useSession();
  const [submitError, setSubmitError] = useState('');
  const [coverPreview, setCoverPreview] = useState('');

  const defaultValues = useMemo<BlogFormValues>(
    () => ({
      slug: '',
      titleId: '',
      excerptId: '',
      contentId: '',
      author: session?.user?.name || '',
      category: '',
      tags: '',
      coverImage: undefined,
      isPublished: false,
    }),
    [session?.user?.name]
  );

  const {
    register,
    control,
    handleSubmit,
    reset,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<BlogFormValues>({
    resolver: zodResolver(blogFormSchema),
    defaultValues,
  });

  const coverRegister = register('coverImage');
  const selectedCover = useWatch({ control, name: 'coverImage' });

  useEffect(() => {
    reset({ ...defaultValues, author: session?.user?.name || '' });
    setSubmitError('');
    setCoverPreview('');
  }, [defaultValues, reset, session?.user?.name]);

  useEffect(() => {
    if (!isFileLike(selectedCover)) {
      setCoverPreview('');
      return;
    }

    const objectUrl = URL.createObjectURL(selectedCover);
    setCoverPreview(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [selectedCover]);

  const onSubmit = async (values: BlogFormValues) => {
    setSubmitError('');

    const formData = new FormData();
    formData.append('slug', values.slug.trim());
    formData.append('titleId', values.titleId.trim());
    formData.append('excerptId', values.excerptId?.trim() || '');
    formData.append('contentId', values.contentId);
    formData.append('author', values.author.trim());
    formData.append('category', values.category.trim());
    formData.append(
      'tags',
      JSON.stringify(
        values.tags
          ?.split(',')
          .map((tag) => tag.trim())
          .filter(Boolean) || []
      )
    );
    formData.append('isPublished', String(values.isPublished));

    if (isFileLike(values.coverImage)) {
      formData.append('coverImage', values.coverImage);
    }

    try {
      await contentApi.createBlogPost(formData, token);
      await swal.success(t('successTitle'), t('successMessage'));
      await onSaved();
      reset(defaultValues);
    } catch (error) {
      const message = error instanceof Error ? error.message : t('genericError');
      setSubmitError(message);
    }
  };

  return (
    <section className={styles.editorCard} aria-labelledby="blog-editor-title">
        <div className={styles.pageHeader}>
          <div>
            <p className={styles.eyebrow}>{t('eyebrow')}</p>
            <h1 id="blog-editor-title" className={styles.pageTitle}>{t('editorTitle')}</h1>
            <p className={styles.pageDescription}>{t('editorDescription')}</p>
          </div>
        </div>

        <form className={styles.form} onSubmit={handleSubmit(onSubmit)} noValidate>
          <div className={styles.formSection}>
            <div className={styles.sectionHeading}>
              <h3>{t('identityHeading')}</h3>
              <p>{t('identityDescription')}</p>
            </div>
            <div className={styles.formGrid}>
              <label className={styles.fieldGroup}>
                <span className={styles.fieldLabel}>{t('slug')}</span>
                <input {...register('slug')} className={`${styles.input} ${errors.slug ? styles.fieldError : ''}`} placeholder={t('slugPlaceholder')} autoComplete="off" aria-invalid={Boolean(errors.slug)} />
                {errors.slug && <span className={styles.errorText}>{errors.slug.message}</span>}
              </label>
              <label className={styles.fieldGroup}>
                <span className={styles.fieldLabel}>{t('category')}</span>
                <input {...register('category')} className={`${styles.input} ${errors.category ? styles.fieldError : ''}`} placeholder={t('categoryPlaceholder')} aria-invalid={Boolean(errors.category)} />
                {errors.category && <span className={styles.errorText}>{errors.category.message}</span>}
              </label>
            </div>
          </div>

          <div className={styles.formSection}>
            <div className={styles.sectionHeading}>
              <h3>{t('contentHeading')}</h3>
              <p>{t('contentDescription')}</p>
            </div>
            <div className={styles.formGrid}>
              <label className={styles.fieldGroup}>
                <span className={styles.fieldLabel}>{t('titleId')}</span>
                <input {...register('titleId')} className={`${styles.input} ${errors.titleId ? styles.fieldError : ''}`} placeholder={t('titleIdPlaceholder')} aria-invalid={Boolean(errors.titleId)} />
                {errors.titleId && <span className={styles.errorText}>{errors.titleId.message}</span>}
              </label>
              <label className={styles.fieldGroup}>
                <span className={styles.fieldLabel}>{t('excerptId')}</span>
                <textarea {...register('excerptId')} className={styles.textarea} rows={3} placeholder={t('excerptIdPlaceholder')} />
              </label>
              <Controller
                name="contentId"
                control={control}
                render={({ field }) => (
                  <RichTextField label={t('contentId')} value={field.value} onChange={field.onChange} onBlur={field.onBlur} error={errors.contentId?.message} />
                )}
              />
            </div>
            <p className={styles.aiNotice}>{t('aiTranslationNotice')}</p>
          </div>

          <div className={styles.formSection}>
            <div className={styles.sectionHeading}>
              <h3>{t('publishingHeading')}</h3>
              <p>{t('publishingDescription')}</p>
            </div>
            <div className={styles.formGrid}>
              <label className={styles.fieldGroup}>
                <span className={styles.fieldLabel}>{t('author')}</span>
                <input {...register('author')} className={`${styles.input} ${errors.author ? styles.fieldError : ''}`} placeholder={t('authorPlaceholder')} aria-invalid={Boolean(errors.author)} />
                {errors.author && <span className={styles.errorText}>{errors.author.message}</span>}
              </label>
              <label className={styles.fieldGroup}>
                <span className={styles.fieldLabel}>{t('tags')}</span>
                <input {...register('tags')} className={styles.input} placeholder={t('tagsPlaceholder')} />
                <span className={styles.fieldHint}>{t('tagsHint')}</span>
              </label>
              <div className={styles.fieldGroup}>
                <span className={styles.fieldLabel}>{t('coverImage')}</span>
                <label className={styles.uploadField}>
                  <ImageIcon size={18} aria-hidden="true" />
                  <span>{isFileLike(selectedCover) ? selectedCover.name : t('coverImagePlaceholder')}</span>
                  <input
                    {...coverRegister}
                    type="file"
                    accept="image/*"
                    className={styles.fileInput}
                    onChange={(event) => {
                      setValue('coverImage', event.target.files?.[0], { shouldValidate: true });
                    }}
                  />
                </label>
                <span className={styles.fieldHint}>{t('coverImageHint')}</span>
                {errors.coverImage && <span className={styles.errorText}>{String(errors.coverImage.message)}</span>}
                {coverPreview && (
                  <Image
                    src={coverPreview}
                    alt={t('coverPreviewAlt')}
                    className={styles.coverPreview}
                    width={800}
                    height={450}
                    unoptimized
                  />
                )}
              </div>
              <Controller
                name="isPublished"
                control={control}
                render={({ field }) => (
                  <label className={styles.publishToggle}>
                    <input type="checkbox" checked={field.value} onChange={field.onChange} />
                    <span className={styles.checkboxVisual}><Check size={14} aria-hidden="true" /></span>
                    <span>
                      <strong>{t('publishNow')}</strong>
                      <small>{t('publishNowHint')}</small>
                    </span>
                  </label>
                )}
              />
            </div>
          </div>

          {submitError && <p className={styles.submitError} role="alert">{submitError}</p>}

          <div className={styles.formActions}>
            <button type="button" className={styles.secondaryButton} onClick={onCancel} disabled={isSubmitting}>{t('cancel')}</button>
            <button type="submit" className={styles.primaryButton} disabled={isSubmitting}>
              {isSubmitting ? t('saving') : t('save')}
            </button>
          </div>
        </form>
    </section>
  );
}
