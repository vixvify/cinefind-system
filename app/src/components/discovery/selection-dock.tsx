import { ArrowRight, Plus, X } from "lucide-react";
import { SELECTION_LIMIT } from "@/core/constants/movie.constant";
import type { Movie } from "@/core/domain/movie";
import { Poster } from "../poster";

interface SelectionDockProps {
  selectedMovies: Movie[];
  preparing: boolean;
  prepareFailed: boolean;
  toggleMovie(movie: Movie): void;
  handleProceed(): void;
}

export function SelectionDock({
  selectedMovies, preparing, prepareFailed, toggleMovie, handleProceed,
}: SelectionDockProps) {
  const isSelectionReady = selectedMovies.length === SELECTION_LIMIT;
  return (
    <section className="selection-dock" aria-label="หนังที่เลือก">
      <div className="dock-inner">
        <div className="dock-intro">
          <h3 aria-live="polite">
            {isSelectionReady
              ? `ครบ ${SELECTION_LIMIT} เรื่องแล้ว`
              : `เลือกอีก ${SELECTION_LIMIT - selectedMovies.length} เรื่อง`}
          </h3>
        </div>

        <div className="selected-slots">
          {Array.from({ length: SELECTION_LIMIT }, (_, index) => {
            const movie = selectedMovies[index];
            return movie ? (
              <button
                type="button"
                key={movie.id}
                className="selected-slot filled"
                onClick={() => toggleMovie(movie)}
                disabled={preparing}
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
          disabled={!isSelectionReady || preparing}
          onClick={handleProceed}
        >
          {preparing ? "กำลังเตรียมรายการ…" : "ถัดไป"} <ArrowRight size={17} />
        </button>
        {prepareFailed && <p role="alert" className="text-sm">เตรียมรายการไม่สำเร็จ ลองอีกครั้ง</p>}
      </div>
    </section>
  );
}
