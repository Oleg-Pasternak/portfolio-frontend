import React, { useEffect, useRef } from "react";
import { ImageProps } from "src/constants/interfaces";
import gsap from "gsap";
import { onScrollFrame } from "src/utils/onScrollFrame";
import { isChangingPage } from "src/utils/pageTransition";

export const WideImage = (props: ImageProps) => {
  const imageRef = useRef<HTMLImageElement>(null);

  useEffect(() => {
    const image = imageRef.current;
    if (props.disableParallax || !image) return;
    const moveY = gsap.quickTo(image, "y", { duration: 0.1, ease: "none" });
    const stop = onScrollFrame((scrollY) => moveY(scrollY * 0.1));
    return () => {
      stop();
      gsap.killTweensOf(image);
    };
  }, [props.disableParallax]);

  useEffect(() => {
    if (props.disableParallax && !isChangingPage()) {
      gsap.fromTo(
        ".wide-image",
        { y: 50, opacity: 0 },
        { y: 0, opacity: 1, duration: 1 }
      );
    }
  }, [props.disableParallax]);

  return (
    <div
      className={
        props.disableParallax
          ? "wide-image"
          : "wide-image wide-image-parallax full-width"
      }
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        ref={imageRef}
        src={props.image.rendition.url}
        alt="Wide Image"
        style={{ maxHeight: props.maxHeight, padding: props.padding }}
      />
    </div>
  );
};
