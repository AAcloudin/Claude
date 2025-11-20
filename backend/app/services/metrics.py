"""Linguistic metrics calculation for AI detection and humanization."""
import math
import re
from collections import Counter
from typing import List, Dict
import numpy as np
from scipy import stats
import spacy
import textstat
from app.models import LinguisticMetrics


class MetricsCalculator:
    """Calculate comprehensive linguistic metrics for text analysis."""

    def __init__(self):
        """Initialize with spaCy model."""
        try:
            self.nlp = spacy.load("en_core_web_sm")
        except OSError:
            print("Downloading spaCy model...")
            import subprocess
            subprocess.run(["python", "-m", "spacy", "download", "en_core_web_sm"])
            self.nlp = spacy.load("en_core_web_sm")

    def calculate_all_metrics(self, text: str) -> LinguisticMetrics:
        """Calculate all linguistic metrics for given text."""
        doc = self.nlp(text)

        # Extract sentences and words
        sentences = [sent.text.strip() for sent in doc.sents if sent.text.strip()]
        words = [token.text.lower() for token in doc if token.is_alpha]

        # Handle edge cases
        if not sentences or not words:
            return self._default_metrics()

        # Calculate metrics
        perplexity = self._calculate_perplexity(words)
        burstiness = self._calculate_burstiness(sentences)
        sentence_stats = self._calculate_sentence_stats(sentences)
        lexical_metrics = self._calculate_lexical_diversity(words)
        readability = self._calculate_readability(text)
        entropy = self._calculate_entropy(words)
        polysyllable_rate = self._calculate_polysyllable_rate(words)

        return LinguisticMetrics(
            perplexity=perplexity,
            burstiness=burstiness,
            avg_sentence_length=sentence_stats['avg_length'],
            sentence_length_std=sentence_stats['std_length'],
            lexical_diversity_ttr=lexical_metrics['ttr'],
            lexical_diversity_mtld=lexical_metrics['mtld'],
            hapax_legomenon_rate=lexical_metrics['hapax_rate'],
            unique_word_count=lexical_metrics['unique_words'],
            total_word_count=len(words),
            avg_word_length=np.mean([len(w) for w in words]) if words else 0,
            flesch_reading_ease=readability['flesch_ease'],
            flesch_kincaid_grade=readability['fk_grade'],
            gunning_fog=readability['gunning_fog'],
            entropy=entropy,
            polysyllable_rate=polysyllable_rate
        )

    def _calculate_perplexity(self, words: List[str]) -> float:
        """
        Calculate pseudo-perplexity using n-gram frequencies.
        Lower perplexity = more predictable (AI-like).
        """
        if len(words) < 2:
            return 0.0

        # Calculate bigram probabilities
        bigrams = list(zip(words[:-1], words[1:]))
        bigram_counts = Counter(bigrams)
        unigram_counts = Counter(words)

        log_prob_sum = 0.0
        for i in range(len(words) - 1):
            current_word = words[i]
            next_word = words[i + 1]
            bigram = (current_word, next_word)

            # Smoothed probability
            bigram_count = bigram_counts[bigram]
            unigram_count = unigram_counts[current_word]
            prob = (bigram_count + 1) / (unigram_count + len(unigram_counts))

            log_prob_sum += math.log(prob)

        # Calculate perplexity
        avg_log_prob = log_prob_sum / (len(words) - 1)
        perplexity = math.exp(-avg_log_prob)

        return min(perplexity, 1000.0)  # Cap at reasonable value

    def _calculate_burstiness(self, sentences: List[str]) -> float:
        """
        Calculate burstiness (coefficient of variation of sentence lengths).
        Higher burstiness = more human-like variation.
        """
        if len(sentences) < 2:
            return 0.0

        sentence_lengths = [len(sent.split()) for sent in sentences]
        mean_length = np.mean(sentence_lengths)
        std_length = np.std(sentence_lengths)

        # Coefficient of variation
        if mean_length > 0:
            cv = std_length / mean_length
            return cv
        return 0.0

    def _calculate_sentence_stats(self, sentences: List[str]) -> Dict[str, float]:
        """Calculate sentence-level statistics."""
        if not sentences:
            return {'avg_length': 0.0, 'std_length': 0.0}

        lengths = [len(sent.split()) for sent in sentences]
        return {
            'avg_length': np.mean(lengths),
            'std_length': np.std(lengths)
        }

    def _calculate_lexical_diversity(self, words: List[str]) -> Dict[str, float]:
        """
        Calculate lexical diversity metrics.
        - TTR: Type-Token Ratio
        - MTLD: Measure of Textual Lexical Diversity
        - Hapax Legomenon: Words appearing exactly once
        """
        if not words:
            return {
                'ttr': 0.0,
                'mtld': 0.0,
                'hapax_rate': 0.0,
                'unique_words': 0
            }

        unique_words = len(set(words))
        total_words = len(words)

        # Type-Token Ratio
        ttr = unique_words / total_words if total_words > 0 else 0.0

        # MTLD (simplified version)
        mtld = self._calculate_mtld(words)

        # Hapax Legomenon Rate
        word_counts = Counter(words)
        hapax_count = sum(1 for count in word_counts.values() if count == 1)
        hapax_rate = hapax_count / total_words if total_words > 0 else 0.0

        return {
            'ttr': ttr,
            'mtld': mtld,
            'hapax_rate': hapax_rate,
            'unique_words': unique_words
        }

    def _calculate_mtld(self, words: List[str], threshold: float = 0.72) -> float:
        """
        Calculate MTLD (Measure of Textual Lexical Diversity).
        Higher values = more diverse vocabulary.
        """
        if len(words) < 10:
            return 0.0

        def factor_length(tokens, threshold):
            """Calculate average factor length for MTLD."""
            factors = []
            types = set()
            token_count = 0

            for token in tokens:
                types.add(token)
                token_count += 1

                if token_count >= 10:  # Minimum segment length
                    ttr = len(types) / token_count
                    if ttr < threshold:
                        factors.append(token_count)
                        types = set()
                        token_count = 0

            return np.mean(factors) if factors else len(tokens)

        # Calculate MTLD in both directions
        forward_mtld = factor_length(words, threshold)
        backward_mtld = factor_length(words[::-1], threshold)

        return (forward_mtld + backward_mtld) / 2

    def _calculate_readability(self, text: str) -> Dict[str, float]:
        """Calculate readability indices using textstat."""
        try:
            flesch_ease = textstat.flesch_reading_ease(text)
            fk_grade = textstat.flesch_kincaid_grade(text)
            gunning_fog = textstat.gunning_fog(text)
        except:
            flesch_ease = 50.0
            fk_grade = 10.0
            gunning_fog = 10.0

        return {
            'flesch_ease': flesch_ease,
            'fk_grade': fk_grade,
            'gunning_fog': gunning_fog
        }

    def _calculate_entropy(self, words: List[str]) -> float:
        """
        Calculate Shannon entropy: H(X) = -Σ P(xi) × log₂(P(xi))
        Higher entropy = more unpredictable (human-like).
        """
        if not words:
            return 0.0

        word_counts = Counter(words)
        total_words = len(words)

        entropy = 0.0
        for count in word_counts.values():
            probability = count / total_words
            entropy -= probability * math.log2(probability)

        return entropy

    def _calculate_polysyllable_rate(self, words: List[str]) -> float:
        """Calculate rate of polysyllabic words (3+ syllables)."""
        if not words:
            return 0.0

        polysyllable_count = sum(1 for word in words if textstat.syllable_count(word) >= 3)
        return polysyllable_count / len(words)

    def _default_metrics(self) -> LinguisticMetrics:
        """Return default metrics for edge cases."""
        return LinguisticMetrics(
            perplexity=0.0,
            burstiness=0.0,
            avg_sentence_length=0.0,
            sentence_length_std=0.0,
            lexical_diversity_ttr=0.0,
            lexical_diversity_mtld=0.0,
            hapax_legomenon_rate=0.0,
            unique_word_count=0,
            total_word_count=0,
            avg_word_length=0.0,
            flesch_reading_ease=0.0,
            flesch_kincaid_grade=0.0,
            gunning_fog=0.0,
            entropy=0.0,
            polysyllable_rate=0.0
        )

    def compare_metrics(self, metrics1: LinguisticMetrics, metrics2: LinguisticMetrics) -> float:
        """
        Compare two sets of metrics and return similarity score (0-1).
        Higher score = more similar.
        """
        # Normalize and compare key metrics
        metrics_to_compare = [
            ('burstiness', 1.0),
            ('lexical_diversity_ttr', 1.0),
            ('entropy', 10.0),
            ('avg_sentence_length', 50.0),
            ('flesch_kincaid_grade', 20.0)
        ]

        similarities = []
        for metric_name, scale in metrics_to_compare:
            val1 = getattr(metrics1, metric_name)
            val2 = getattr(metrics2, metric_name)

            # Normalized difference
            diff = abs(val1 - val2) / scale
            similarity = max(0, 1 - diff)
            similarities.append(similarity)

        return np.mean(similarities)
