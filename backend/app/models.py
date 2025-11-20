"""Pydantic models for request/response validation."""
from typing import List, Optional, Dict
from pydantic import BaseModel, Field, validator


class HumanizationRequest(BaseModel):
    """Request model for humanization endpoint."""
    discussion_post: str = Field(..., min_length=10, max_length=10000, description="The text to humanize")
    human_examples: List[str] = Field(..., min_length=3, max_length=3, description="Exactly 3 human-written examples")
    tone: Optional[str] = Field(default="balanced", description="Desired tone: academic, casual, professional, creative, balanced")
    creativity_level: Optional[float] = Field(default=0.7, ge=0.0, le=1.0, description="Higher = more creative/varied")

    @validator('human_examples')
    def validate_examples(cls, v):
        """Ensure all examples have sufficient content."""
        for i, example in enumerate(v):
            if len(example.strip()) < 50:
                raise ValueError(f"Example {i+1} must be at least 50 characters")
        return v


class LinguisticMetrics(BaseModel):
    """Linguistic analysis metrics."""
    perplexity: float = Field(..., description="Text predictability (lower = more AI-like)")
    burstiness: float = Field(..., description="Sentence length variation (coefficient of variation)")
    avg_sentence_length: float = Field(..., description="Average sentence length in words")
    sentence_length_std: float = Field(..., description="Standard deviation of sentence lengths")
    lexical_diversity_ttr: float = Field(..., description="Type-Token Ratio")
    lexical_diversity_mtld: float = Field(..., description="Measure of Textual Lexical Diversity")
    hapax_legomenon_rate: float = Field(..., description="Rate of words appearing exactly once")
    unique_word_count: int = Field(..., description="Number of unique words")
    total_word_count: int = Field(..., description="Total number of words")
    avg_word_length: float = Field(..., description="Average word length in characters")
    flesch_reading_ease: float = Field(..., description="Flesch Reading Ease score")
    flesch_kincaid_grade: float = Field(..., description="Flesch-Kincaid Grade Level")
    gunning_fog: float = Field(..., description="Gunning Fog Index")
    entropy: float = Field(..., description="Shannon entropy (unpredictability)")
    polysyllable_rate: float = Field(..., description="Rate of words with 3+ syllables")


class StyleProfile(BaseModel):
    """Extracted style profile from human examples."""
    avg_metrics: LinguisticMetrics
    sentence_patterns: List[str] = Field(default_factory=list, description="Common sentence structures")
    vocabulary_complexity: str = Field(..., description="simple, moderate, advanced")
    formality_level: str = Field(..., description="casual, moderate, formal")
    common_phrases: List[str] = Field(default_factory=list, description="Frequently used phrases")
    syntactic_features: Dict[str, float] = Field(default_factory=dict, description="Syntactic complexity features")


class HumanizationResponse(BaseModel):
    """Response model for humanization endpoint."""
    humanized_text: str = Field(..., description="The humanized output")
    original_metrics: LinguisticMetrics = Field(..., description="Metrics of original text")
    humanized_metrics: LinguisticMetrics = Field(..., description="Metrics of humanized text")
    style_profile: StyleProfile = Field(..., description="Extracted style from human examples")
    similarity_score: float = Field(..., ge=0.0, le=1.0, description="Semantic similarity to original (0-1)")
    humanness_score: float = Field(..., ge=0.0, le=1.0, description="Estimated human-likeness (0-1)")
    processing_time_ms: float = Field(..., description="Processing time in milliseconds")


class HealthResponse(BaseModel):
    """Health check response."""
    status: str
    version: str
    spacy_model_loaded: bool
    llm_provider: str
