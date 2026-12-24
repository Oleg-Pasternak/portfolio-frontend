import React, { useState, useEffect, useRef } from "react";
import { ServicePreview } from "src/components/ui/ServicePreview";
import { ServiceItem } from "src/constants/interfaces";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

interface ServicesBlockProps {
  services: ServiceItem[];
  color1?: string;
  color2?: string;
}

export const ServicesBlock: React.FC<ServicesBlockProps> = ({ services }) => {
  const [activeIndex, setActiveIndex] = useState(0);
  const servicesRef = useRef<HTMLDivElement>(null);
  const headingRef = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);
  const descriptionRef = useRef<HTMLParagraphElement>(null);
  const [currentDescription, setCurrentDescription] = useState(
    services[0]?.description || ""
  );

  // The active service is the one crossing the middle of the screen
  useEffect(() => {
    const cards = Array.from(innerRef.current?.children ?? []);
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries.find((item) => item.isIntersecting);
        if (entry) setActiveIndex(cards.indexOf(entry.target));
      },
      { rootMargin: "-50% 0px -50% 0px" }
    );
    cards.forEach((card) => observer.observe(card));
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (descriptionRef.current && services[activeIndex]?.description) {
      gsap.to(descriptionRef.current, {
        y: 20,
        opacity: 0,
        duration: 0.3,
        ease: "power2.in",
        onComplete: () => {
          setCurrentDescription(services[activeIndex]?.description || "");
          gsap.fromTo(
            descriptionRef.current,
            { y: -20, opacity: 0 },
            { y: 0, opacity: 1, duration: 0.3, ease: "power2.out" }
          );
        },
      });
    }
  }, [activeIndex]);

  useEffect(() => {
    const services = servicesRef.current;
    const heading = headingRef.current;
    const inner = innerRef.current;
    if (!services || !heading || !inner) return;
    // Own layers from the start: otherwise the page around them is redrawn when
    // the entrance begins and again when it ends.
    gsap.set([heading, inner], { opacity: 0, y: 50, willChange: "transform, opacity" });
    const tl = gsap.timeline({
      scrollTrigger: {
        trigger: services,
        start: "top center+=200",
        end: "bottom top",
        toggleActions: "play none none reverse",
        onEnter: () => {
          gsap.to(heading, {
            opacity: 1,
            y: 0,
            duration: 1,
            ease: "power3.out",
          });
          gsap.to(inner, {
            opacity: 1,
            y: 0,
            duration: 1,
            delay: 0.3,
            ease: "power3.out",
          });
        },
        onLeaveBack: () => {
          gsap.to([heading, inner], {
            opacity: 0,
            y: 50,
            duration: 0.5,
            ease: "power2.in",
          });
        },
      },
    });
    return () => {
      // Only this block's trigger: other blocks have their own.
      tl.scrollTrigger?.kill();
      tl.kill();
    };
  }, []);

  return (
    <div
      className="services"
      id="services"
      ref={servicesRef}
    >
      <div className="services_heading" ref={headingRef}>
        <h2 ref={titleRef}>What I build</h2>
        <div className="services_heading-description">
          <p ref={descriptionRef}>{currentDescription}</p>
        </div>
      </div>
      <div className="services_inner" ref={innerRef}>
        {services.map((service, index) => {
            return (
            <ServicePreview
              {...service}
              key={index}
              isOpen={index === 0}
            />
            );
        })}
      </div>
    </div>
  );
};

export default ServicesBlock;
