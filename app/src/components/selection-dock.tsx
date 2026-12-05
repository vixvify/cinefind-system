import { ArrowRight, Plus, X } from "lucide-react";
import { SELECTION_LIMIT } from "@/core/constants/movie.constant";
import type { Movie } from "@/core/domain/movie";
import { Poster } from "./poster";

interface SelectionDockProps {
  movies: Movie[];
  onRemove: (id: number) => void;
  onProceed: () => void;
}

export function SelectionDock({ movies, onRemove, onProceed }: SelectionDockProps) {
  const remaining = SELECTION_LIMIT - movies.length;

  return (
    <section className="selection-dock" aria-label="หนังที่เลือก">
      <div className="dock-inner">
        <div className="dock-intro">
          <h3 aria-live="polite">
            {remaining === 0
              ? "ครบ 5 เรื่องแล้ว"
              : `เลือกอีก ${remaining} เรื่อง`}
          </h3>
        </div>

        <div className="selected-slots">
          {Array.from({ length: SELECTION_LIMIT }, (_, index) => {
            const movie = movies[index];
            return movie ? (
              <button
                type="button"
                key={movie.id}
                className="selected-slot filled"
                onClick={() => onRemove(movie.id)}
                aria-label={`นำ ${movie.title} ออกจากรายการ`}
                title={`นำ ${movie.title} ออก`}
              >
                <Poster movie={movie} />
                <span className="slot-remove">
                  <X size={12} />
                </span>
              </button>
            ) : (
              <div key={`empty-${index}`} className="selected-slot">
                <Plus size={16} />
                <span>0{index + 1}</span>
              </div>
            );
          })}
        </div>

        <button
          type="button"
          className="primary-button discover-button"
          disabled={remaining > 0}
          onClick={onProceed}
        >
          ถัดไป <ArrowRight size={17} />
        </button>
      </div>
    </section>
  );
}
