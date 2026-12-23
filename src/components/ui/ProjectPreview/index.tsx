import Link from "next/link";
import Image from "next/image";
import React, { ReactElement, useState, useEffect, useRef } from "react";
import { ProjectItem } from "src/constants/interfaces";
import { useTransitionRouter } from "next-view-transitions";
import { triggerPageTransition } from "src/constants/triggerPageTransition";
import { useRouter } from "next/router";
import gsap from "gsap";

export function ProjectPreview(props: ProjectItem): ReactElement {
  const [isHovering, setIsHovering] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const router = useTransitionRouter();
  const nextRouter = useRouter();
  const cardRef = useRef<HTMLDivElement>(null);

  // Check if device is mobile
  useEffect(() => {
    const checkIsMobile = () => {
      const mediaQuery = window.matchMedia("(max-width: 768px)");
      setIsMobile(mediaQuery.matches);
    };

    checkIsMobile();
    window.addEventListener("resize", checkIsMobile);

    return () => {
      window.removeEventListener("resize", checkIsMobile);
    };
  }, []);

  useEffect(() => {
    if (isMobile) nextRouter.prefetch(`/project/${props.page.slug}`);
  }, [isMobile, nextRouter, props.page.slug]);

  // Hovering a card tints the whole page. Phones keep their background.
  useEffect(() => {
    if (!isHovering || isMobile) return;
    nextRouter.prefetch(`/project/${props.page.slug}`);
    const { style } = document.body;
    style.transition = "background-color 0.5s, color 0.5s";
    style.color = "#ffffff";
    style.backgroundColor = props.backgroundColor || "#ffffff";
    return () => {
      style.backgroundColor = "#050505";
    };
  }, [isHovering, isMobile, nextRouter, props.backgroundColor, props.page.slug]);

  // Tilt towards the pointer without re-rendering
  const tilt = useRef<{ x: gsap.QuickToFunc; y: gsap.QuickToFunc } | null>(null);
  const handleMouseMove = (event: React.MouseEvent<HTMLDivElement>) => {
    const card = cardRef.current;
    if (isMobile || !card) return;
    if (!tilt.current) {
      gsap.set(card, { transformPerspective: 1000 });
      const options = { duration: 0.5, ease: "power2.out" };
      tilt.current = {
        x: gsap.quickTo(card, "rotationX", options),
        y: gsap.quickTo(card, "rotationY", options),
      };
    }
    const rect = card.getBoundingClientRect();
    tilt.current.x((0.5 - (event.clientY - rect.top) / rect.height) * 4);
    tilt.current.y(((event.clientX - rect.left) / rect.width - 0.5) * 4);
  };

  // Reset card on mouse leave
  const handleMouseLeave = () => {
    setIsHovering(false);
    tilt.current?.x(0);
    tilt.current?.y(0);
  };

  return (
    <div
      ref={cardRef}
      className="project-preview"
      onMouseEnter={() => setIsHovering(true)}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{
        transformStyle: "preserve-3d",
        overflow: "hidden",
      }}
    >
      <Link
        href={`/project/${props.page.slug}`}
        as={`/project/${props.page.slug}`}
        onClick={(e) => {
          e.preventDefault();
          router.push(`/project/${props.page.slug}`, {
            onTransitionReady: triggerPageTransition,
          });
        }}
      >
        <Image
          src={props.previewImage.rendition.url}
          alt="Project Image"
          width={600}
          height={400}
          style={{
            filter: isHovering || isMobile ? "none" : "grayscale(100%)",
            transition: "filter 0.5s ease",
            transformStyle: "preserve-3d",
            transform: "translateZ(20px)",
            width: "100%",
            height: "auto",
          }}
        />
      </Link>
      <div
        className="project-preview-description"
        style={{
          transform: "translateZ(30px)",
          transformStyle: "preserve-3d",
        }}
      >
        <Link
          href={`/project/${props.page.slug}`}
          as={`/project/${props.page.slug}`}
        >
          <p>{props.page.title}</p>
        </Link>
      </div>
    </div>
  );
}
