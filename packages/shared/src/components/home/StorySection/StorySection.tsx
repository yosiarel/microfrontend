'use client';

import { Suspense, useRef, useEffect, useState, useMemo } from 'react';
import Image from 'next/image';
import { useTranslations } from 'next-intl';
import { Canvas } from '@react-three/fiber';
import { Html, Environment, ContactShadows, PresentationControls, Lightformer } from '@react-three/drei';
import * as THREE from 'three';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Sparkles } from 'lucide-react';
import cloudinaryLoader from '@/shared/lib/cloudinaryLoader';
import styles from './StorySection.module.css';

if (typeof window !== 'undefined') {
  gsap.registerPlugin(ScrollTrigger);
}

type StoryBead = {
  id: number;
  titleKey: string;
  descKey: string;
  color: string;
  labelColor: string;
  emoji: string;
  image: string;
  finalAngle: number;
};

const STORY_BEADS: StoryBead[] = [
  { id: 1, titleKey: 'step1Title', descKey: 'step1Desc', color: '#E8A0BF', labelColor: '#C86B93', emoji: '🎨', image: 'https://res.cloudinary.com/dznn7frej/image/upload/v1790817311/Satu_sk0jiq.jpg', finalAngle: -90 },
  { id: 2, titleKey: 'step2Title', descKey: 'step2Desc', color: '#F9F5E3', labelColor: '#9E841B', emoji: '💎', image: 'https://res.cloudinary.com/dznn7frej/image/upload/v1790817328/Gemini_Generated_Image_48lw4048lw4048lw_axzx3d.jpg', finalAngle: -30 },
  { id: 3, titleKey: 'step3Title', descKey: 'step3Desc', color: '#99DBB4', labelColor: '#368C5D', emoji: '📿', image: 'https://res.cloudinary.com/dznn7frej/image/upload/v1790817666/Gemini_Generated_Image_k6kd59k6kd59k6kd_oh2gie.jpg', finalAngle: 30 },
  { id: 4, titleKey: 'step4Title', descKey: 'step4Desc', color: '#B8C0FF', labelColor: '#5360C7', emoji: '✨', image: 'https://res.cloudinary.com/dznn7frej/image/upload/v1790817666/Gemini_Generated_Image_4cj2hw4cj2hw4cj2_dagftd.jpg', finalAngle: 90 },
  { id: 5, titleKey: 'step5Title', descKey: 'step5Desc', color: '#FFD3B6', labelColor: '#D97736', emoji: '🔍', image: 'https://res.cloudinary.com/dznn7frej/image/upload/v1790817919/Gemini_Generated_Image_1z6ftp1z6ftp1z6f_pxnc2e.jpg', finalAngle: 150 },
  { id: 6, titleKey: 'step6Title', descKey: 'step6Desc', color: '#D8B4F8', labelColor: '#8C4DBF', emoji: '💖', image: 'https://res.cloudinary.com/dznn7frej/image/upload/v1790817665/Gemini_Generated_Image_cwwis5cwwis5cwwi_m4knxu.jpg', finalAngle: 210 },
];

// 3D Scene Component
function SceneContent({ t, sectionRef }: { t: (key: string) => string, sectionRef: React.RefObject<HTMLDivElement | null> }) {
  const tl = useRef<gsap.core.Timeline | null>(null);

  // 3D Refs
  const braceletGroupRef = useRef<THREE.Group>(null);
  const beadWrappersRef = useRef<THREE.Group[]>([]);
  const beadMeshesRef = useRef<THREE.Mesh[]>([]);
  const charmRef = useRef<THREE.Group>(null);
  const charmHtmlRef = useRef<HTMLDivElement>(null);

  // DOM Refs (Cards)
  const centralCardsRef = useRef<HTMLDivElement[]>([]);
  const sideCardRefs = useRef<HTMLDivElement[]>([]);

  // Autoplay & Hover Refs
  const activeHoverIndexRef = useRef<number | null>(null);
  const autoPlayIndexRef = useRef<number>(-1);

  // State to delay GSAP until ALL Html portals mount
  const [mountedCards, setMountedCards] = useState(0);

  const handleSideCardMount = (el: HTMLDivElement | null, i: number) => {
    if (el && !sideCardRefs.current[i]) {
      sideCardRefs.current[i] = el;
      setMountedCards(prev => prev + 1);
    }
  };

  const showCenterCard = (i: number) => {
    const windowWidth = window.innerWidth;
    const isMobile = windowWidth < 768;
    const isSmallMobile = windowWidth < 480;
    const beadTargetScale = isSmallMobile ? 4.0 : isMobile ? 3.0 : 2.5;

    if (charmHtmlRef.current) gsap.to(charmHtmlRef.current, { opacity: 0, duration: 0.2, overwrite: true });
    if (centralCardsRef.current[i]) gsap.to(centralCardsRef.current[i], { opacity: 1, y: 0, scale: 1.1, duration: 0.3, overwrite: true });
    if (beadMeshesRef.current[i]) gsap.to(beadMeshesRef.current[i].scale, {
      x: beadTargetScale * 1.5, y: beadTargetScale * 1.5, z: beadTargetScale * 1.5,
      duration: 0.3, overwrite: true
    });
  };

  const hideCenterCard = (i: number) => {
    const windowWidth = window.innerWidth;
    const isMobile = windowWidth < 768;
    const isSmallMobile = windowWidth < 480;
    const beadTargetScale = isSmallMobile ? 4.0 : isMobile ? 3.0 : 2.5;

    if (charmHtmlRef.current) gsap.to(charmHtmlRef.current, { opacity: 1, duration: 0.2, overwrite: true });
    if (centralCardsRef.current[i]) gsap.to(centralCardsRef.current[i], { opacity: 0, y: -20, scale: 1, duration: 0.3, overwrite: true });
    if (beadMeshesRef.current[i]) gsap.to(beadMeshesRef.current[i].scale, {
      x: beadTargetScale, y: beadTargetScale, z: beadTargetScale,
      duration: 0.3, overwrite: true
    });
  };

  // Autoplay Loop
  useEffect(() => {
    const interval = setInterval(() => {
      // Only autoplay if timeline is at climax AND user is not hovering
      if (tl.current && tl.current.progress() > 0.95 && activeHoverIndexRef.current === null) {
        const nextIndex = (autoPlayIndexRef.current + 1) % STORY_BEADS.length;

        if (autoPlayIndexRef.current !== -1 && autoPlayIndexRef.current !== nextIndex) {
          hideCenterCard(autoPlayIndexRef.current);
        }

        showCenterCard(nextIndex);
        autoPlayIndexRef.current = nextIndex;
      }
    }, 3000); // Change card every 3 seconds

    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    // Wait until all side cards are mounted by Drei's Html portal
    if (mountedCards < STORY_BEADS.length) return;
    if (!braceletGroupRef.current || !sectionRef.current) return;

    // Reset initial states
    beadWrappersRef.current.forEach((ref) => {
      if (ref) ref.rotation.z = THREE.MathUtils.degToRad(15); // Start off-screen bottom-right
    });

    beadMeshesRef.current.forEach((mesh) => {
      if (mesh) mesh.scale.set(0.5, 0.5, 0.5);
    });

    if (charmRef.current) {
      charmRef.current.scale.set(0, 0, 0);
    }

    centralCardsRef.current.forEach((ref) => {
      if (ref) gsap.set(ref, { opacity: 0, y: 30, scale: 1 });
    });

    sideCardRefs.current.forEach((ref) => {
      if (ref) gsap.set(ref, { opacity: 0, y: 30, scale: 1 });
    });

    let lastProgress = 0;

    // Build timeline connected to page scroll
    tl.current = gsap.timeline({
      scrollTrigger: {
        trigger: sectionRef.current,
        start: 'top top',
        end: 'bottom bottom',
        scrub: 1,
        onUpdate: (self) => {
          if (self.progress < 0.95 && lastProgress >= 0.95) {
            // Scrolled back up from climax! Hide active autoplay card
            if (autoPlayIndexRef.current !== -1) {
              hideCenterCard(autoPlayIndexRef.current);
              autoPlayIndexRef.current = -1;
            }
          }
          lastProgress = self.progress;
        }
      }
    });

    // Phase 1: Threading
    STORY_BEADS.forEach((bead, i) => {
      const isFirst = i === 0;
      const stepDuration = 1;
      const stepLabel = `step${i}`;

      tl.current!.addLabel(stepLabel);

      if (!isFirst) {
        for (let j = 0; j < i; j++) {
          // Push older beads UP the string (towards top-left)
          const targetRot = THREE.MathUtils.degToRad(45 + (i - j) * 8);
          tl.current!.to(beadWrappersRef.current[j].rotation, {
            z: targetRot,
            duration: stepDuration,
            ease: 'power1.inOut'
          }, stepLabel);
        }

        // Fade out previous side card
        if (sideCardRefs.current[i - 1]) {
          tl.current!.to(sideCardRefs.current[i - 1], {
            opacity: 0,
            y: -20,
            duration: stepDuration * 0.3,
          }, stepLabel);
        }

        // Remove highlight from previous bead
        tl.current!.to(beadMeshesRef.current[i - 1].scale, {
          x: 0.5, y: 0.5, z: 0.5,
          duration: stepDuration * 0.3
        }, stepLabel);
      }

      if (beadWrappersRef.current[i]) {
        tl.current!.to(beadWrappersRef.current[i].rotation, {
          z: THREE.MathUtils.degToRad(45), // Center bead at 45 degrees relative to bottom-left torus
          duration: stepDuration,
          ease: 'power1.inOut'
        }, stepLabel);
      }

      // Highlight current bead
      tl.current!.to(beadMeshesRef.current[i].scale, {
        x: 1.2, y: 1.2, z: 1.2,
        duration: stepDuration * 0.3,
        ease: 'back.out(1.5)'
      }, stepLabel + `+=${stepDuration * 0.4}`);

      // Fade in current side card
      if (sideCardRefs.current[i]) {
        tl.current!.to(sideCardRefs.current[i], {
          opacity: 1,
          y: 0,
          duration: stepDuration * 0.4,
          ease: 'power2.out'
        }, stepLabel + `+=${stepDuration * 0.4}`);
      }

      tl.current!.to({}, { duration: stepDuration * 0.5 });
    });

    // --- EXPLICIT CLEAR PHASE (User's Idea) ---
    // A fast dedicated step to clear all cards before zooming out
    const clearLabel = 'clearPhase';
    tl.current!.addLabel(clearLabel);

    STORY_BEADS.forEach((bead, i) => {
      if (sideCardRefs.current[i]) {
        tl.current!.to(sideCardRefs.current[i], {
          opacity: 0,
          y: -20,
          duration: 0.5
        }, clearLabel);
      }
    });

    // Unhighlight the last bead before zoom
    tl.current!.to(beadMeshesRef.current[STORY_BEADS.length - 1].scale, {
      x: 0.5, y: 0.5, z: 0.5,
      duration: 0.5
    }, clearLabel);

    // Tiny pause so it feels like a transition
    tl.current!.to({}, { duration: 0.2 });

    // --- CLIMAX PHASE ---
    const climaxLabel = 'climax';
    tl.current!.addLabel(climaxLabel);

    // Safe responsive scales based on window width
    const windowWidth = typeof window !== 'undefined' ? window.innerWidth : 1200;
    const isMobile = windowWidth < 768;
    const isSmallMobile = windowWidth < 480;

    const targetScale = isSmallMobile ? 0.08 : isMobile ? 0.12 : 0.16; // Much larger now since no cards on the edges!
    const beadTargetScale = isSmallMobile ? 4.0 : isMobile ? 3.0 : 2.5;
    const charmTargetScale = isSmallMobile ? 1.5 : isMobile ? 1.2 : 1.0;

    // Zoom out bracelet
    // Initial giant circle is at X: -10.6, Y: -10.6, Radius: 15, so top-right edge is at X: 0, Y: 0 (center)
    tl.current!.to(braceletGroupRef.current!.position, {
      x: 0,
      y: 0,
      duration: 3,
      ease: 'power2.inOut'
    }, climaxLabel);

    tl.current!.to(braceletGroupRef.current!.scale, {
      x: targetScale,
      y: targetScale,
      z: targetScale,
      duration: 3,
      ease: 'power2.inOut'
    }, climaxLabel);

    STORY_BEADS.forEach((bead, i) => {
      tl.current!.to(beadWrappersRef.current[i].rotation, {
        z: THREE.MathUtils.degToRad(bead.finalAngle),
        duration: 3,
        ease: 'power2.inOut'
      }, climaxLabel);

      // Scale up the beads significantly so they are clearly visible when the bracelet zooms out
      if (beadMeshesRef.current[i]) {
        tl.current!.to(beadMeshesRef.current[i].scale, {
          x: beadTargetScale,
          y: beadTargetScale,
          z: beadTargetScale,
          duration: 3,
          ease: 'power2.inOut'
        }, climaxLabel);
      }
    });

    if (charmRef.current) {
      tl.current!.to(charmRef.current.scale, {
        x: charmTargetScale,
        y: charmTargetScale,
        z: charmTargetScale,
        duration: 1.5,
        ease: 'back.out(1.5)'
      }, climaxLabel + "+=1.5");
    }

    return () => {
      tl.current?.kill();
    };
  }, [sectionRef, mountedCards]);

  // Hover logic for beads during climax
  const handlePointerOver = (i: number) => {
    if (tl.current && tl.current.progress() > 0.75) {
      if (autoPlayIndexRef.current !== -1 && autoPlayIndexRef.current !== i) {
        hideCenterCard(autoPlayIndexRef.current);
      }
      autoPlayIndexRef.current = i; // Sync autoplay to hovered item
      showCenterCard(i);
    }
  };

  const handlePointerOut = (i: number) => {
    if (tl.current && tl.current.progress() > 0.75) {
      if (activeHoverIndexRef.current === i) {
        activeHoverIndexRef.current = null;
      }
      hideCenterCard(i);
    }
  };

  const beadMaterial = useMemo(() => new THREE.MeshPhysicalMaterial({
    roughness: 0.15,
    metalness: 0.05,
    clearcoat: 1.0,
    clearcoatRoughness: 0.1,
  }), []);

  return (
    <>
      <ambientLight intensity={0.9} />
      <directionalLight position={[5, 10, 5]} intensity={1.5} castShadow />
      {/* Environment dibuat lokal dengan Lightformer supaya tidak lagi
          mengunduh file HDR dari raw.githack.com lewat CDN eksternal. */}
      <Environment resolution={64}>
        <Lightformer intensity={2} position={[0, 5, -9]} scale={[10, 10, 1]} />
        <Lightformer intensity={1.2} position={[-5, 1, -1]} rotation-y={Math.PI / 2} scale={[20, 1, 1]} />
        <Lightformer intensity={1.2} position={[5, 1, -1]} rotation-y={-Math.PI / 2} scale={[20, 1, 1]} />
        <Lightformer intensity={1.5} position={[0, -5, 0]} rotation-x={Math.PI / 2} scale={[10, 10, 1]} />
      </Environment>

      <PresentationControls
        global
        snap={true}
        rotation={[0, 0, 0]}
        polar={[-Math.PI / 4, Math.PI / 4]}
        azimuth={[-Math.PI / 4, Math.PI / 4]}
        enabled={true}
      >
        <group ref={braceletGroupRef} position={[-10.6, -10.6, 0]} scale={[1, 1, 1]}>

          {/* Giant Wire Torus */}
          <mesh rotation={[0, 0, 0]}>
            <torusGeometry args={[15, 0.08, 32, 100]} />
            <meshStandardMaterial color="#E8A0BF" opacity={0.6} transparent />
          </mesh>

          {/* Beads */}
          {STORY_BEADS.map((bead, i) => (
            <group key={bead.id} ref={(el) => { if (el) beadWrappersRef.current[i] = el; }}>
              <group position={[15, 0, 0]}>

                <mesh
                  castShadow
                  receiveShadow
                  ref={(el) => { if (el) beadMeshesRef.current[i] = el; }}
                  onPointerOver={() => handlePointerOver(i)}
                  onPointerOut={() => handlePointerOut(i)}
                >
                  <sphereGeometry args={[0.4, 64, 64]} />
                  <primitive object={beadMaterial.clone()} color={new THREE.Color(bead.color)} />
                </mesh>

                {/* Html Side Card for Threading Phase */}
                <group position={[1.5, 0, 0]}>
                  <Html center className={styles.htmlOverlay} zIndexRange={[100, 0]}>
                    <div
                      ref={(el) => handleSideCardMount(el, i)}
                      className={`${styles.focusCard} ${styles.sideCard}`}
                      style={{ borderColor: bead.color }}
                    >
                      <div className={styles.focusImageBg} style={{ backgroundColor: bead.color + '33' }}>
                        {bead.image ? (
                          <Image
                            src={bead.image}
                            alt={t(bead.titleKey)}
                            width={240}
                            height={80}
                            loader={cloudinaryLoader}
                            sizes="(max-width: 768px) 240px, 280px"
                            style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: 'inherit' }}
                          />
                        ) : (
                          <span className={styles.placeholderEmoji}>{bead.emoji}</span>
                        )}
                      </div>
                      <div className={styles.cardDivider} style={{ backgroundColor: bead.color + '66' }}></div>
                      <div className={styles.focusContentOverlay}>
                        <div className={styles.focusHeader}>
                          <div className={styles.focusBadge} style={{ backgroundColor: bead.color }}>{bead.id}</div>
                          <h3 className={styles.focusTitle}>{t(bead.titleKey)}</h3>
                        </div>
                        <p className={styles.focusDesc}>{t(bead.descKey)}</p>
                      </div>
                    </div>
                  </Html>
                </group>

              </group>
            </group>
          ))}


          {/* Central Cards Wrapper (Single Center Html Overlay) */}
          <Html center className={styles.centralCardsContainer} style={{ pointerEvents: 'none' }}>
            {STORY_BEADS.map((bead, i) => (
              <div
                key={bead.id}
                ref={(el) => { if (el) centralCardsRef.current[i] = el; }}
                className={`${styles.focusCard} ${styles.centralCard}`}
                style={{ borderColor: bead.color }}
              >
                {/* Image Top Half (Wide Banner) */}
                <div className={styles.focusImageBg} style={{ backgroundColor: bead.color + '33' }}>
                  {bead.image ? (
                    <Image
                      src={bead.image}
                      alt={t(bead.titleKey)}
                      width={240}
                      height={80}
                      loader={cloudinaryLoader}
                      sizes="(max-width: 768px) 240px, 280px"
                      style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: 'inherit' }}
                    />
                  ) : (
                    <span className={styles.placeholderEmoji}>{bead.emoji}</span>
                  )}
                </div>

                {/* Divider */}
                <div className={styles.cardDivider} style={{ backgroundColor: bead.color + '66' }}></div>

                {/* Text Bottom Half */}
                <div className={styles.focusContentOverlay}>
                  <div className={styles.focusHeader}>
                    <div className={styles.focusBadge} style={{ backgroundColor: bead.color }}>
                      {bead.id}
                    </div>
                    <h3 className={styles.focusTitle}>{t(bead.titleKey)}</h3>
                  </div>
                  <p className={styles.focusDesc}>{t(bead.descKey)}</p>
                </div>
              </div>
            ))}
          </Html>

        </group>
      </PresentationControls>

      <ContactShadows position={[0, -5, 0]} opacity={0.4} scale={25} blur={2.5} far={4} />
    </>
  );
}

export function StorySection() {
  const t = useTranslations('home.story');
  const sectionRef = useRef<HTMLDivElement>(null);

  return (
    <section className={styles.storySection} id="story" ref={sectionRef}>

      <div className={styles.stickyViewport}>
        <div className={styles.header}>
          <div className={styles.badge}>
            <Sparkles size={14} />
            <span>{t('badge')}</span>
          </div>
          <h2 className={styles.title}>{t('title')}</h2>
          <p className={styles.subtitle}>{t('subtitle')}</p>
        </div>

        <div className={styles.canvasWrapper}>
          <Canvas
            shadows={{ type: THREE.PCFShadowMap }}
            camera={{ position: [0, 0, 10], fov: 35 }}
          >
            {/* Suspense supaya kegagalan aset tidak meninggalkan area kosong */}
            <Suspense fallback={null}>
              <SceneContent t={t} sectionRef={sectionRef} />
            </Suspense>
          </Canvas>
        </div>
      </div>

    </section>
  );
}
