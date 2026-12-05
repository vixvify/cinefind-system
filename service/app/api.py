from typing import Annotated

from fastapi import APIRouter, HTTPException, Request
from pydantic import BaseModel, Field, field_validator

from app.recommendations import Recommendation, RecommendationService


router = APIRouter()
MovieId = Annotated[int, Field(strict=True, gt=0)]


class RecommendationRequest(BaseModel):
    movie_ids: list[MovieId] = Field(min_length=5, max_length=5)
    limit: int = Field(default=11, ge=1, le=20)

    @field_validator("movie_ids")
    @classmethod
    def require_unique_movies(cls, movie_ids: list[int]) -> list[int]:
        if len(set(movie_ids)) != len(movie_ids):
            raise ValueError("Choose five different movies")
        return movie_ids


@router.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


@router.post("/recommendations")
def recommendations(
    request: Request, payload: RecommendationRequest
) -> dict[str, list[Recommendation]]:
    service: RecommendationService = request.app.state.recommendations
    results = service.recommend(payload.movie_ids, payload.limit)
    if results is None:
        raise HTTPException(status_code=422, detail="Movie not found")
    return {"recommendations": results}
