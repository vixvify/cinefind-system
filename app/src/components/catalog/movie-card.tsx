import { Check, Plus } from "lucide-react";
import { genreLabels } from "@/core/constants/movie.constant";
import type { Movie } from "@/core/domain/movie";
import { Poster } from "../poster";

interface MovieCardProps {
  movie: Movie;
  isSelected: boolean;
  isDisabled: boolean;
  onToggle: (movie: Movie) => void;
  eagerPoster: boolean;
}

export function MovieCard({
  movie,
  isSelected,
  isDisabled,
  onToggle,
  eagerPoster,
}: MovieCardProps) {
  return (
    <button
      type="button"
      className={`movie-card ${isSelected ? "selected" : ""}`}
      aria-label={`${isSelected ? "นำออก" : "เลือก"} ${movie.title}`}
      aria-pressed={isSelected}
      disabled={isDisabled}
      onClick={() => onToggle(movie)}
    >
      <div className="movie-image">
        <Poster movie={movie} eager={eagerPoster} />
        <span className="select-mark">
          {isSelected ? (
            <Check size={18} strokeWidth={3} />
          ) : (
            <Plus size={19} />
          )}
        </span>
      </div>
      <h3>{movie.title}</h3>
      <div className="movie-meta">
        {movie.year && <span>{movie.year}</span>}
        {movie.year && movie.genres.length > 0 && <span>·</span>}
        {movie.genres.length > 0 && <span>{genreLabels[movie.genres[0]]}</span>}
      </div>
    </button>
  );
}
