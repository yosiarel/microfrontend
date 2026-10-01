'use client';

import { useEffect, useState, useRef, useMemo } from 'react';
import type { CSSProperties } from 'react';
import { useTranslations } from 'next-intl';
import { Star, MessageCircle, Move } from 'lucide-react';
import { motion } from 'framer-motion';
import { api } from '@/shared/lib/api';
import styles from './TestimonialsSection.module.css';

interface Testimonial {
  id: string;
  name: string;
  content: string;
  rating: number;
  avatar: string | null;
}

const PASTEL_BUBBLE_THEMES = [
  { bg: '#FFF0F5', border: '#E8A0BF', avatarBg: '#E8A0BF', avatarColor: '#FFF' },
  { bg: '#F0F4FF', border: '#7BA0FF', avatarBg: '#7BA0FF', avatarColor: '#FFF' },
  { bg: '#F0FAF5', border: '#52C498', avatarBg: '#52C498', avatarColor: '#FFF' },
  { bg: '#FFF9E6', border: '#FFD166', avatarBg: '#FFD166', avatarColor: '#5C4300' },
  { bg: '#F8F0FF', border: '#B088E0', avatarBg: '#B088E0', avatarColor: '#FFF' },
  { bg: '#FFF0EA', border: '#FF9F1C', avatarBg: '#FF9F1C', avatarColor: '#FFF' },
  { bg: '#F0F8FF', border: '#4EA8DE', avatarBg: '#4EA8DE', avatarColor: '#FFF' },
];

function getInitial(name: string): string {
  return name.charAt(0).toUpperCase();
}

// Deterministic "random-looking" offsets per index for the organic mobile layout
const MOBILE_OFFSETS = [
  { marginLeft: '4%', rotate: -1.5 },
  { marginLeft: '18%', rotate: 1.2 },
  { marginLeft: '2%', rotate: -0.8 },
  { marginLeft: '12%', rotate: 2.0 },
  { marginLeft: '6%', rotate: -1.0 },
  { marginLeft: '22%', rotate: 0.6 },
  { marginLeft: '10%', rotate: -1.8 },
];

import { ScrollFloat } from '@/shared/components/ui/ScrollFloat/ScrollFloat';

function BubbleCard({ 
  item, index, theme, style, drag, dragConstraints, onPointerDown 
}: { 
  item: Testimonial; 
  index: number; 
  theme: typeof PASTEL_BUBBLE_THEMES[0]; 
  style: CSSProperties;
  drag?: boolean | 'x' | 'y';
  dragConstraints?: React.RefObject<HTMLElement | null>;
  onPointerDown?: () => void;
}) {
  return (
    <motion.div
      className={styles.chatBubble}
      drag={drag}
      dragConstraints={dragConstraints}
      dragElastic={drag ? 0.15 : undefined}
      dragTransition={drag ? { bounceStiffness: 300, bounceDamping: 20 } : undefined}
      whileHover={{ scale: 1.04 }}
      whileTap={drag ? { scale: 1.06, cursor: 'grabbing' } : undefined}
      onPointerDown={onPointerDown}
      initial={{ opacity: 0, scale: 0.8, y: 30 }}
      whileInView={{ opacity: 1, scale: 1, y: 0 }}
      viewport={{ once: true, margin: '-30px' }}
      transition={{ 
        delay: index * 0.1 + 0.15, 
        duration: 0.5,
        ease: [0.34, 1.56, 0.64, 1] as const 
      }}
      style={{
        backgroundColor: theme.bg,
        borderColor: theme.border,
        ...style
      }}
    >
      <div className={styles.bubbleHeader}>
        <div 
          className={styles.avatar} 
          style={{ backgroundColor: theme.avatarBg, color: theme.avatarColor }}
        >
          {getInitial(item.name)}
        </div>
        
        <div className={styles.authorInfo}>
          <span className={styles.authorName}>{item.name}</span>
          <div className={styles.stars}>
            {Array.from({ length: item.rating || 5 }).map((_, i) => (
              <Star key={i} size={13} fill="#FFD166" stroke="none" />
            ))}
          </div>
        </div>

        <MessageCircle size={16} className={styles.chatIcon} style={{ color: theme.border }} />
      </div>

      <p className={styles.bubbleText}>
        &ldquo;{item.content}&rdquo;
      </p>

      <div 
        className={styles.bubbleTail} 
        style={{ borderTopColor: theme.bg, borderLeftColor: 'transparent' }}
      />
    </motion.div>
  );
}

export function TestimonialsSection() {
  const t = useTranslations('home.testimonials');
  const [testimonials, setTestimonials] = useState<Testimonial[]>([]);
  const [loading, setLoading] = useState(true);
  const containerRef = useRef<HTMLDivElement>(null);
  const [highestZIndex, setHighestZIndex] = useState(10);
  const [zIndexes, setZIndexes] = useState<Record<string, number>>({});
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 768);
    check();
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function fetchTestimonials() {
      try {
        const res = await api.get<Testimonial[]>('/testimonials');
        if (!cancelled && res.success) {
          setTestimonials(res.data);
        }
      } catch (err) {
        console.warn('Failed to fetch testimonials:', err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    fetchTestimonials();
    return () => { cancelled = true; };
  }, []);

  const handleCardClick = (id: string) => {
    setHighestZIndex((prev) => prev + 1);
    setZIndexes((prev) => ({ ...prev, [id]: highestZIndex + 1 }));
  };

  // Split testimonials into two halves for mobile top/bottom layout
  const { topBubbles, bottomBubbles } = useMemo(() => {
    const half = Math.ceil(testimonials.length / 2);
    return {
      topBubbles: testimonials.slice(0, half),
      bottomBubbles: testimonials.slice(half),
    };
  }, [testimonials]);

  // Desktop scattered positions
  const getDesktopPosition = (index: number) => {
    const positions = [
      { top: '15%', left: '10%' },
      { top: '20%', right: '15%' },
      { bottom: '25%', left: '15%' },
      { bottom: '20%', right: '10%' },
      { top: '40%', left: '5%' },
      { top: '45%', right: '5%' },
    ];
    return positions[index % positions.length];
  };

  if (!loading && testimonials.length === 0) {
    return null;
  }

  // ─── MOBILE LAYOUT: flow-based, bubbles above & below title ───
  if (isMobile) {
    return (
      <section className={styles.section} id="testimonials">
        <div className={styles.mobileLayout} ref={containerRef}>
          {/* Top bubble group */}
          <div className={styles.mobileBubbleGroup}>
            {!loading && topBubbles.map((item, index) => {
              const theme = PASTEL_BUBBLE_THEMES[index % PASTEL_BUBBLE_THEMES.length];
              const offset = MOBILE_OFFSETS[index % MOBILE_OFFSETS.length];
              return (
                <BubbleCard
                  key={item.id}
                  item={item}
                  index={index}
                  theme={theme}
                  drag
                  dragConstraints={containerRef}
                  onPointerDown={() => handleCardClick(item.id)}
                  style={{ 
                    marginLeft: offset.marginLeft,
                    transform: `rotate(${offset.rotate}deg)`,
                    zIndex: zIndexes[item.id] || index,
                  }}
                />
              );
            })}
          </div>

          {/* Title in the middle */}
          <div className={styles.header}>
            <ScrollFloat
              animationDuration={1}
              ease="back.out(1.5)"
              scrollStart="top center+=20%"
              scrollEnd="bottom center-=20%"
              stagger={0.04}
            >
              {t.has('title') ? t('title') : 'Cerita Pelanggan'}
            </ScrollFloat>
          </div>

          {/* Bottom bubble group */}
          <div className={styles.mobileBubbleGroup}>
            {!loading && bottomBubbles.map((item, index) => {
              const globalIndex = topBubbles.length + index;
              const theme = PASTEL_BUBBLE_THEMES[globalIndex % PASTEL_BUBBLE_THEMES.length];
              const offset = MOBILE_OFFSETS[globalIndex % MOBILE_OFFSETS.length];
              return (
                <BubbleCard
                  key={item.id}
                  item={item}
                  index={index}
                  theme={theme}
                  drag
                  dragConstraints={containerRef}
                  onPointerDown={() => handleCardClick(item.id)}
                  style={{ 
                    marginLeft: offset.marginLeft,
                    transform: `rotate(${offset.rotate}deg)`,
                    zIndex: zIndexes[item.id] || globalIndex,
                  }}
                />
              );
            })}
          </div>
        </div>
      </section>
    );
  }

  // ─── DESKTOP LAYOUT: draggable playground ───
  return (
    <section className={styles.section} id="testimonials">
      <div className={styles.header}>
        <ScrollFloat
          animationDuration={1}
          ease="back.out(1.5)"
          scrollStart="top center+=20%"
          scrollEnd="bottom center-=20%"
          stagger={0.04}
        >
          {t.has('title') ? t('title') : 'Cerita Pelanggan'}
        </ScrollFloat>
        
        <motion.div 
          className={styles.dragHint}
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ delay: 0.5, duration: 0.5 }}
        >
          <Move size={14} className={styles.dragHintIcon} />
          <span>{t.has('dragHint') ? t('dragHint') : 'Geser chat ini'}</span>
        </motion.div>
      </div>

      <div className={styles.container}>
        <div className={styles.playgroundCanvas} ref={containerRef}>
          {!loading && testimonials.map((item, index) => {
            const theme = PASTEL_BUBBLE_THEMES[index % PASTEL_BUBBLE_THEMES.length];
            const pos = getDesktopPosition(index);
            
            return (
              <BubbleCard
                key={item.id}
                item={item}
                index={index}
                theme={theme}
                drag
                dragConstraints={containerRef}
                onPointerDown={() => handleCardClick(item.id)}
                style={{
                  zIndex: zIndexes[item.id] || index,
                  ...pos
                }}
              />
            );
          })}
        </div>
      </div>
    </section>
  );
}
