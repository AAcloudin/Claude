"""Core humanization service that orchestrates the entire process."""
import time
from typing import List, Tuple
from sentence_transformers import SentenceTransformer, util
import numpy as np

from app.models import (
    HumanizationRequest,
    HumanizationResponse,
    StyleProfile,
    LinguisticMetrics
)
from app.services.metrics import MetricsCalculator
from app.services.analyzer import HumanExampleAnalyzer
from app.services.llm_client import LLMClient


class HumanizerService:
    """Main service for humanizing AI-generated text."""

    def __init__(self, llm_provider: str = "openai"):
        """Initialize humanizer with all required components."""
        self.metrics_calc = MetricsCalculator()
        self.analyzer = HumanExampleAnalyzer()
        self.llm_client = LLMClient(provider=llm_provider)

        # Initialize semantic similarity model
        print("Loading semantic similarity model...")
        self.similarity_model = SentenceTransformer('all-MiniLM-L6-v2')
        print("Humanizer service initialized successfully")

    async def humanize(self, request: HumanizationRequest) -> HumanizationResponse:
        """
        Humanize text based on provided examples.

        Args:
            request: HumanizationRequest with discussion_post and human_examples

        Returns:
            HumanizationResponse with humanized text and metrics
        """
        start_time = time.time()

        # Step 1: Analyze original text
        original_metrics = self.metrics_calc.calculate_all_metrics(request.discussion_post)

        # Step 2: Analyze human examples to extract style profile
        style_profile = self.analyzer.analyze_examples(request.human_examples)

        # Step 3: Generate style instructions for LLM
        style_instructions = self.analyzer.generate_style_instructions(style_profile)

        # Step 4: Create comprehensive system prompt
        system_prompt = self._create_system_prompt(
            style_profile=style_profile,
            style_instructions=style_instructions,
            tone=request.tone,
            creativity_level=request.creativity_level
        )

        # Step 5: Create user prompt with examples
        user_prompt = self._create_user_prompt(
            discussion_post=request.discussion_post,
            human_examples=request.human_examples
        )

        # Step 6: Generate humanized text
        humanized_text = await self.llm_client.generate(
            system_prompt=system_prompt,
            user_prompt=user_prompt,
            temperature=self._map_creativity_to_temperature(request.creativity_level),
            max_tokens=len(request.discussion_post.split()) * 3  # Allow room for expansion
        )

        # Step 7: Calculate metrics for humanized text
        humanized_metrics = self.metrics_calc.calculate_all_metrics(humanized_text)

        # Step 8: Calculate similarity score
        similarity_score = self._calculate_semantic_similarity(
            request.discussion_post,
            humanized_text
        )

        # Step 9: Calculate humanness score
        humanness_score = self._calculate_humanness_score(
            humanized_metrics,
            style_profile.avg_metrics
        )

        # Calculate processing time
        processing_time = (time.time() - start_time) * 1000  # Convert to milliseconds

        return HumanizationResponse(
            humanized_text=humanized_text,
            original_metrics=original_metrics,
            humanized_metrics=humanized_metrics,
            style_profile=style_profile,
            similarity_score=similarity_score,
            humanness_score=humanness_score,
            processing_time_ms=processing_time
        )

    def _create_system_prompt(
        self,
        style_profile: StyleProfile,
        style_instructions: str,
        tone: str,
        creativity_level: float
    ) -> str:
        """Create comprehensive system prompt for LLM."""
        prompt = f"""You are an expert writing coach specializing in authentic, human-like text generation. Your task is to rewrite AI-generated text to make it sound genuinely human while preserving the original meaning and key points.

## Your Mission
Transform the given text to match the style and patterns of the human examples provided, while implementing cognitive signatures that make writing detectably human.

## Style Profile (from human examples)
{style_instructions}

## Tone Requirements
Target tone: {tone}

## Key Humanization Principles

### 1. Cognitive Load Signatures
- Vary complexity naturally - simplify when managing multiple ideas
- Allow strategic imperfections in demanding passages
- Show natural cognitive constraints (humans don't maintain perfect sophistication throughout)

### 2. Burstiness & Variation
- Dramatically vary sentence length (short: 5-10 words; medium: 15-20; long: 25-40+)
- Mix simple and complex structures unpredictably
- Create rhythm through variation, not uniformity

### 3. Metacognitive Markers
- Include occasional hedging ("perhaps," "might," "seems to")
- Add natural self-corrections or clarifications
- Use rhetorical questions where appropriate
- Include brief metadiscourse ("as mentioned," "to clarify," "in other words")

### 4. Lexical Diversity & Naturalness
- Use varied vocabulary but allow contextual repetition of key terms
- Include occasional less-than-perfect word choices (humans don't always find the exact word)
- Mix sophisticated and everyday vocabulary naturally
- Avoid overly polished, perfectly chosen words throughout

### 5. Strategic Imperfections
- Occasional minor grammar variations (sentence fragments where natural, informal constructions)
- Natural flow over perfect structure
- Human-like transitions (not always seamlessly smooth)

### 6. Experiential Grounding
- Use specific, plausible examples when relevant
- Show genuine engagement with ideas (not just restating)
- Include personal voice markers consistent with the style

### 7. Syntactic Authenticity
- Vary clause structures (simple, compound, complex)
- Mix coordination and subordination naturally
- Allow run-ons or sentence fragments where stylistically appropriate
- Don't over-optimize every sentence

## Critical Instructions
1. **Preserve Meaning**: Keep all key points and ideas from the original
2. **Match Style**: Follow the patterns from the human examples closely
3. **Be Authentic**: Write as a real human would, with natural imperfections
4. **Vary Patterns**: Avoid AI's typical uniformity and predictability
5. **Natural Voice**: Sound like a real person thinking through ideas, not an algorithm generating text

## What to AVOID (typical AI patterns)
- Perfectly uniform sentence structures
- Overly sophisticated vocabulary throughout
- Flawless grammar and structure
- Predictable transitions and flow
- Lists with perfect parallelism
- Consistent complexity level
- Mechanical precision in word choice
- Absence of hedging or uncertainty
- Over-use of advanced conjunctions (moreover, furthermore, nevertheless)

Generate text that reads as if written by a real human with the cognitive constraints, stylistic preferences, and natural variability that characterize authentic human writing."""

        return prompt

    def _create_user_prompt(
        self,
        discussion_post: str,
        human_examples: List[str]
    ) -> str:
        """Create user prompt with examples and text to humanize."""
        examples_section = "\n\n".join([
            f"HUMAN EXAMPLE {i+1}:\n{example}"
            for i, example in enumerate(human_examples)
        ])

        prompt = f"""Here are 3 examples of authentic human writing to learn from:

{examples_section}

---

Now, rewrite the following text to match the style, tone, and patterns of the human examples above. Preserve the core meaning and key points, but make it sound genuinely human-written.

TEXT TO HUMANIZE:
{discussion_post}

---

REWRITTEN TEXT (match the human style while preserving meaning):"""

        return prompt

    def _map_creativity_to_temperature(self, creativity_level: float) -> float:
        """
        Map creativity level (0-1) to appropriate LLM temperature.

        0.0 = very conservative (temp: 0.3)
        0.5 = balanced (temp: 0.7)
        1.0 = very creative (temp: 1.0)
        """
        # Linear mapping with reasonable bounds
        min_temp = 0.3
        max_temp = 1.0
        return min_temp + (creativity_level * (max_temp - min_temp))

    def _calculate_semantic_similarity(self, text1: str, text2: str) -> float:
        """
        Calculate semantic similarity between two texts using sentence transformers.

        Returns:
            Similarity score (0-1), where 1 = identical meaning
        """
        try:
            embeddings = self.similarity_model.encode([text1, text2])
            similarity = util.cos_sim(embeddings[0], embeddings[1]).item()
            return max(0.0, min(1.0, similarity))  # Ensure 0-1 range
        except Exception as e:
            print(f"Similarity calculation error: {e}")
            return 0.5  # Default fallback

    def _calculate_humanness_score(
        self,
        humanized_metrics: LinguisticMetrics,
        target_metrics: LinguisticMetrics
    ) -> float:
        """
        Calculate how "human-like" the output is based on metrics.

        Compares against target (average of human examples) and penalizes AI-like patterns.

        Returns:
            Score (0-1), where 1 = very human-like
        """
        scores = []

        # 1. Burstiness (higher is better for humans)
        burstiness_score = min(1.0, humanized_metrics.burstiness / 0.6)  # Target ~0.6
        scores.append(burstiness_score * 1.5)  # Weight this heavily

        # 2. Entropy (higher is better)
        entropy_score = min(1.0, humanized_metrics.entropy / 8.0)  # Target ~8
        scores.append(entropy_score)

        # 3. Lexical diversity - should be moderate, not too high (AI trap)
        mtld = humanized_metrics.lexical_diversity_mtld
        if 50 <= mtld <= 90:  # Sweet spot for human writing
            lexical_score = 1.0
        elif mtld < 50:
            lexical_score = mtld / 50
        else:  # Too high = AI-like
            lexical_score = max(0.3, 1.0 - (mtld - 90) / 100)
        scores.append(lexical_score)

        # 4. Readability - penalize if too complex (AI tends to over-complicate)
        fk_grade = humanized_metrics.flesch_kincaid_grade
        target_fk = target_metrics.flesch_kincaid_grade
        grade_diff = abs(fk_grade - target_fk)
        readability_score = max(0.0, 1.0 - (grade_diff / 10))
        scores.append(readability_score)

        # 5. Hapax legomenon rate (unique words)
        hapax_score = min(1.0, humanized_metrics.hapax_legomenon_rate / 0.5)
        scores.append(hapax_score)

        # 6. Perplexity - should be moderate (too low = AI-like predictability)
        perplexity = humanized_metrics.perplexity
        if 20 <= perplexity <= 100:
            perplexity_score = 1.0
        elif perplexity < 20:  # Too predictable
            perplexity_score = perplexity / 20
        else:
            perplexity_score = max(0.5, 1.0 - (perplexity - 100) / 200)
        scores.append(perplexity_score)

        # Weight and average
        weights = [1.5, 1.0, 1.2, 1.0, 0.8, 1.3]  # Emphasize burstiness and perplexity
        weighted_scores = [s * w for s, w in zip(scores, weights)]
        humanness = sum(weighted_scores) / sum(weights)

        return max(0.0, min(1.0, humanness))
