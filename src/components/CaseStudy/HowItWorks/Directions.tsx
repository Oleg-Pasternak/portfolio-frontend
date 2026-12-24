import React, { useRef, useState } from "react";
import { type DemoProps, glide } from "./tools";

const LANGUAGES = {
  en: {
    dir: "ltr",
    title: "Workspaces for your business",
    search: "Find location",
    menu: ["Locations", "Services", "About"],
    cards: ["Private office", "Coworking", "Meeting room"],
  },
  ru: {
    dir: "ltr",
    title: "Рабочие пространства для бизнеса",
    search: "Найти локацию",
    menu: ["Локации", "Услуги", "О нас"],
    cards: ["Личный офис", "Коворкинг", "Переговорная"],
  },
  ar: {
    dir: "rtl",
    title: "مساحات عمل لأعمالك",
    search: "ابحث عن موقع",
    menu: ["المواقع", "الخدمات", "من نحن"],
    cards: ["مكتب خاص", "عمل مشترك", "غرفة اجتماعات"],
  },
} as const;
type Language = keyof typeof LANGUAGES;

/** The Place: the page turns into its mirror image for Arabic. */
export const Directions = ({ report }: DemoProps) => {
  const pageRef = useRef<HTMLDivElement>(null);
  const [language, setLanguage] = useState<Language>("en");
  const { dir, title, search, menu, cards } = LANGUAGES[language];

  const choose = (next: Language) => {
    if (!pageRef.current) return;
    const moved = glide(pageRef.current, () => setLanguage(next));
    report({ language: `"${next}"`, dir: `"${LANGUAGES[next].dir}"`, moved });
  };

  return (
    <>
      <div className="demo-buttons">
        {(Object.keys(LANGUAGES) as Language[]).map((key) => (
          <button key={key} aria-pressed={key === language} onClick={() => choose(key)}>
            {{ en: "English", ru: "Русский", ar: "العربية" }[key]}
          </button>
        ))}
      </div>
      <div className="demo-page directions" ref={pageRef} dir={dir} lang={language}>
        <div className="directions-top">
          <b data-moves>The Place</b>
          {menu.map((item, index) => (
            <span key={index} data-moves>
              {item}
            </span>
          ))}
        </div>
        <p className="directions-title">
          <span data-moves>{title}</span>
        </p>
        <div className="directions-search" data-moves>
          <span>{search}</span>
          <i aria-hidden>{dir === "rtl" ? "←" : "→"}</i>
        </div>
        <div className="directions-cards">
          {cards.map((card, index) => (
            <div key={index} data-moves>
              {card}
            </div>
          ))}
        </div>
      </div>
    </>
  );
};
