'use client';

import { HeroSection } from '@cheerfully/shared/components/home/HeroSection/HeroSection';
import { CategoriesSection } from '@cheerfully/shared/components/home/CategoriesSection/CategoriesSection';
import { StorySection } from '@cheerfully/shared/components/home/StorySection/StorySection';
import { TestimonialsSection } from '@cheerfully/shared/components/home/TestimonialsSection/TestimonialsSection';
import { BlogPreview } from '@cheerfully/shared/components/home/BlogPreview/BlogPreview';
import { CtaSection } from '@cheerfully/shared/components/home/CtaSection/CtaSection';
import { ParallaxGallerySection } from '@cheerfully/shared/components/home/ParallaxGallerySection/ParallaxGallerySection';
import { ImageBreakSection } from '@cheerfully/shared/components/home/ImageBreakSection/ImageBreakSection';

export function LandingPage() {
  return (
    <>
      <HeroSection />
      <StorySection />
      <CategoriesSection />
      <ParallaxGallerySection />
      <ImageBreakSection />
      <TestimonialsSection />
      <BlogPreview />
      <CtaSection />
    </>
  );
}
