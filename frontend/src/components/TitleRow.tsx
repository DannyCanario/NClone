import { ChevronLeft, ChevronRight } from "lucide-react";
import { useRef } from "react";
import { Link } from "react-router-dom";

import type { TitleCard as TitleCardType } from "../types";
import TitleCard from "./TitleCard";

interface TitleRowProps {
  title: string;
  items: TitleCardType[];
  seeAllHref?: string;
}

export default function TitleRow({ title, items, seeAllHref }: TitleRowProps) {
  const scrollerRef = useRef<HTMLDivElement>(null);

  if (items.length === 0) return null;

  const scroll = (direction: -1 | 1) => {
    const scroller = scrollerRef.current;
    if (!scroller) return;
    scroller.scrollBy({
      left: direction * scroller.clientWidth * 0.8,
      behavior: "smooth",
    });
  };

  return (
    <section className="row-section">
      <div className="row-header">
        <h2>{title}</h2>
        {seeAllHref && (
          <Link to={seeAllHref} className="row-see-all">
            Ver todo <ChevronRight size={15} aria-hidden="true" />
          </Link>
        )}
      </div>
      <div className="row-wrapper">
        <button
          type="button"
          className="row-arrow row-arrow--left"
          onClick={() => scroll(-1)}
          aria-label="Desplazar a la izquierda"
        >
          <ChevronLeft size={22} />
        </button>
        <div className="row-scroller" ref={scrollerRef}>
          {items.map((item) => (
            <TitleCard key={item.id} title={item} />
          ))}
        </div>
        <button
          type="button"
          className="row-arrow row-arrow--right"
          onClick={() => scroll(1)}
          aria-label="Desplazar a la derecha"
        >
          <ChevronRight size={22} />
        </button>
      </div>
    </section>
  );
}
