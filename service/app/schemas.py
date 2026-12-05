from typing import Annotated

from pydantic import BaseModel, Field, field_validator
from app.settings import DEFAULT_RECOMMENDATION_LIMIT, MAX_MOVIE_ID, MAX_RECOMMENDATION_LIMIT, SELECTION_LIMIT


class Selection(BaseModel):
    movie_ids: list[Annotated[int, Field(strict=True, gt=0, le=MAX_MOVIE_ID)]] = Field(
        min_length=SELECTION_LIMIT, max_length=SELECTION_LIMIT
    )

    @field_validator("movie_ids")
    @classmethod
    def require_unique_movies(cls, movie_ids: list[int]) -> list[int]:
        if len(set(movie_ids)) != len(movie_ids):
            raise ValueError("Choose distinct movies")
        return movie_ids


class RecommendationRequest(Selection):
    limit: int = Field(default=DEFAULT_RECOMMENDATION_LIMIT, ge=1, le=MAX_RECOMMENDATION_LIMIT)
