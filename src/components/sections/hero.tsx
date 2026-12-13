import Image from "next/image";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { CmsPhoto } from "@/components/cms/photo";
import { CoverHeaderMode } from "@/components/site/cover-header-mode";
import { HeroSlideshow } from "./hero-slideshow";
import { cn } from "@/lib/cn";
import type { CmsImage, HeroSection } from "@/lib/cms";
import type { SectionProps } from "./types";

/** Photos at least this wide go edge to edge in the stacked variant. */
const FULL_BLEED_MIN_WIDTH = 1800;
/** Slides narrower than this are thumbnails, not hero material, and are left out of the rotation. */
const MIN_SLIDE_WIDTH = 1000;

export function Hero(props: SectionProps<HeroSection>) {
  if (props.section.variant === "cover" && (props.section.image || props.section.slides?.length)) return <HeroCover {...props} />;
  return <HeroStacked {...props} />;
}

/**
 * The full-image opening the Copenhagen bakeries use: the photograph fills
 * the first screen edge to edge, the header floats over it, and one line
 * with two underlined links sits at the bottom left of the photo.
 */
function HeroCover({ section, level: Tag, className }: SectionProps<HeroSection>) {
  const { heading, text, primaryLink, secondaryLink } = section;
  // The single photo is optional when there are slides: fall back to the first one, so an emptied
  // "Billede" field in the Studio never removes the whole top of the page.
  const image = section.image ?? section.slides?.[0];
  if (!image) return null;
  const links = [primaryLink, secondaryLink].filter((l): l is NonNullable<typeof l> => Boolean(l));
  const position = image.hotspot
    ? `${Math.round(image.hotspot.x * 100)}% ${Math.round(image.hotspot.y * 100)}%`
    : "50% 50%";
  // Every photo Kristine puts in the top is shown: "Billede" first, then the slides, each once.
  // (Until 13 December "Billede" was skipped whenever there were slides, so a new photo there never appeared.)
  const all = [section.image, ...(section.slides ?? [])].filter((s): s is CmsImage => Boolean(s));
  const unique = all.filter((s, i) => all.findIndex((t) => t.src === s.src) === i);
  const bigSlides = unique.filter((s) => (s.width ?? 0) >= MIN_SLIDE_WIDTH);
  const slides = bigSlides.length > 1 ? bigSlides : null;

  return (
    <section
      className={cn(
        "relative -mt-[65px] h-[82svh] max-h-[920px] min-h-[540px] w-full overflow-hidden bg-ink text-white lg:-mt-[73px]",
        className,
      )}
    >
      {slides ? (
        <HeroSlideshow slides={slides} intervalSeconds={section.interval ?? 5} />
      ) : (
        <Image
          src={image.src}
          alt={image.alt}
          fill
          priority
          quality={90}
          sizes="100vw"
          className="object-cover"
          style={{ objectPosition: position }}
          placeholder={image.lqip ? "blur" : "empty"}
          blurDataURL={image.lqip}
        />
      )}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-gradient-to-b from-ink/65 via-ink/0 via-42% to-ink/60" />
      <Container className="pointer-events-none relative flex h-full flex-col justify-end pb-12 pr-16 sm:pb-14 lg:pb-16 [&_a]:pointer-events-auto">
        <Tag className="max-w-[12ch] text-balance text-[2rem] font-semibold leading-[1.08] tracking-tight sm:text-[2.5rem] lg:text-[2.75rem]">{heading}</Tag>
        {text ? <p className="mt-4 max-w-[36ch] text-[1.05rem] text-white/90 sm:text-lg">{text}</p> : null}
        {links.length > 0 ? (
          <div className="mt-6 flex flex-wrap gap-x-8 gap-y-3">
            {links.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className="text-[13px] font-semibold uppercase tracking-[0.12em] underline decoration-1 underline-offset-[6px] transition-opacity duration-150 ease-out-quart hover:opacity-80"
              >
                {l.label} ›
              </Link>
            ))}
          </div>
        ) : null}
      </Container>
      <CoverHeaderMode />
    </section>
  );
}

/**
 * The photograph first, edge to edge when the file is big enough, otherwise
 * in the container at 3/2 (4/5 on phones); under it, on paper, the headline,
 * one sentence and the buttons.
 */
function HeroStacked({ section, level: Tag, className }: SectionProps<HeroSection>) {
  const { heading, text, image, primaryLink, secondaryLink } = section;
  const fullBleed = Boolean(image && (image.width ?? 0) >= FULL_BLEED_MIN_WIDTH);

  return (
    <section className={className}>
      {image ? (
        fullBleed ? (
          <CmsPhoto
            image={image}
            ratio="4/5"
            lgRatio="16/9"
            rounded="none"
            priority
            sizes="100vw"
            className="lg:max-h-[78vh] lg:min-h-[60vh]"
          />
        ) : (
          <Container className="pt-4 sm:pt-6">
            <CmsPhoto
              image={image}
              ratio="4/5"
              smRatio="3/2"
              rounded="lg"
              priority
              sizes="(min-width: 1264px) 1136px, 100vw"
              className="lg:max-h-[68vh]"
            />
          </Container>
        )
      ) : null}

      <Container className={image ? "pt-8 sm:pt-10" : "pt-12 sm:pt-20"}>
        <Tag className="max-w-[18ch] text-balance text-display font-semibold tracking-tight text-ink">{heading}</Tag>
        {text ? <p className="mt-5 max-w-[46ch] text-lead text-ink-2">{text}</p> : null}
        {primaryLink || secondaryLink ? (
          <div className="mt-8 flex flex-wrap gap-3">
            {primaryLink ? (
              <Button href={primaryLink.href} size="lg">
                {primaryLink.label}
              </Button>
            ) : null}
            {secondaryLink ? (
              <Button href={secondaryLink.href} size="lg" variant="secondary">
                {secondaryLink.label}
              </Button>
            ) : null}
          </div>
        ) : null}
      </Container>
    </section>
  );
}
