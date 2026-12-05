from typing import Annotated

from pydantic import BaseModel, Field, field_validator


class Selection(BaseModel):
    movie_ids: list[Annotated[int, Field(strict=True, gt=0, le=2**53 - 1)]] = Field(
        min_length=5, max_length=5
    )

    @field_validator("movie_ids")
    @classmethod
    def require_unique_movies(cls, movie_ids: list[int]) -> list[int]:
        if len(set(movie_ids)) != len(movie_ids):
            raise ValueError("Choose five different movies")
        return movie_ids


class RecommendationRequest(Selection):
    limit: int = Field(default=6, ge=1, le=20)
