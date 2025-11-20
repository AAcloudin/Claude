"""Analyzer for extracting patterns from human writing examples."""
import re
from typing import List, Dict, Tuple
from collections import Counter
import numpy as np
import spacy
from app.models import StyleProfile, LinguisticMetrics
from app.services.metrics import MetricsCalculator


class HumanExampleAnalyzer:
    """Analyze human examples to extract writing patterns and style."""

    def __init__(self):
        """Initialize analyzer with spaCy and metrics calculator."""
        self.nlp = spacy.load("en_core_web_sm")
        self.metrics_calc = MetricsCalculator()

    def analyze_examples(self, examples: List[str]) -> StyleProfile:
        """
        Analyze human examples to extract comprehensive style profile.

        Args:
            examples: List of 3 human-written text examples

        Returns:
            StyleProfile with extracted patterns
        """
        # Calculate metrics for each example
        all_metrics = [self.metrics_calc.calculate_all_metrics(ex) for ex in examples]

        # Average metrics
        avg_metrics = self._average_metrics(all_metrics)

        # Extract patterns
        sentence_patterns = self._extract_sentence_patterns(examples)
        vocabulary_complexity = self._assess_vocabulary_complexity(avg_metrics)
        formality_level = self._assess_formality(examples)
        common_phrases = self._extract_common_phrases(examples)
        syntactic_features = self._extract_syntactic_features(examples)

        return StyleProfile(
            avg_metrics=avg_metrics,
            sentence_patterns=sentence_patterns,
            vocabulary_complexity=vocabulary_complexity,
            formality_level=formality_level,
            common_phrases=common_phrases,
            syntactic_features=syntactic_features
        )

    def _average_metrics(self, metrics_list: List[LinguisticMetrics]) -> LinguisticMetrics:
        """Average metrics across all examples."""
        if not metrics_list:
            return self.metrics_calc._default_metrics()

        # Average all numeric fields
        avg_data = {}
        for field in LinguisticMetrics.__fields__:
            values = [getattr(m, field) for m in metrics_list]
            if isinstance(values[0], (int, float)):
                avg_data[field] = np.mean(values)
            else:
                avg_data[field] = values[0]

        return LinguisticMetrics(**avg_data)

    def _extract_sentence_patterns(self, examples: List[str]) -> List[str]:
        """
        Extract common sentence patterns using POS tagging.
        Returns simplified syntactic templates.
        """
        patterns = []

        for example in examples:
            doc = self.nlp(example)
            for sent in doc.sents:
                # Create simplified POS pattern
                pos_pattern = []
                for token in sent:
                    if token.pos_ in ['NOUN', 'VERB', 'ADJ', 'ADV']:
                        pos_pattern.append(token.pos_)
                    elif token.pos_ == 'PUNCT':
                        pos_pattern.append(token.text)

                if len(pos_pattern) >= 3:
                    pattern = ' '.join(pos_pattern[:8])  # First 8 elements
                    patterns.append(pattern)

        # Return most common patterns
        pattern_counts = Counter(patterns)
        return [p for p, _ in pattern_counts.most_common(10)]

    def _assess_vocabulary_complexity(self, metrics: LinguisticMetrics) -> str:
        """Assess vocabulary complexity based on metrics."""
        # Use average word length and polysyllable rate
        avg_word_len = metrics.avg_word_length
        polysyllable = metrics.polysyllable_rate

        if avg_word_len < 4.5 and polysyllable < 0.15:
            return "simple"
        elif avg_word_len > 5.5 and polysyllable > 0.25:
            return "advanced"
        else:
            return "moderate"

    def _assess_formality(self, examples: List[str]) -> str:
        """Assess formality level based on linguistic markers."""
        # Combine all text
        combined = ' '.join(examples).lower()

        # Casual markers
        casual_markers = [
            r'\bkinda\b', r'\bgonna\b', r'\bwanna\b', r'\byeah\b',
            r'\bnope\b', r'\byup\b', r'!{2,}', r'\blol\b', r'\bbtw\b',
            r"can't", r"won't", r"don't", r"isn't", r"aren't"
        ]

        # Formal markers
        formal_markers = [
            r'\bthus\b', r'\btherefore\b', r'\bhowever\b', r'\bnevertheless\b',
            r'\bmoreover\b', r'\bfurthermore\b', r'\bconsequently\b',
            r'\bwhilst\b', r'\bin conclusion\b', r'\bin summary\b'
        ]

        casual_count = sum(len(re.findall(pattern, combined)) for pattern in casual_markers)
        formal_count = sum(len(re.findall(pattern, combined)) for pattern in formal_markers)

        total_words = len(combined.split())
        casual_rate = casual_count / total_words if total_words > 0 else 0
        formal_rate = formal_count / total_words if total_words > 0 else 0

        if formal_rate > casual_rate * 2:
            return "formal"
        elif casual_rate > formal_rate * 2:
            return "casual"
        else:
            return "moderate"

    def _extract_common_phrases(self, examples: List[str]) -> List[str]:
        """Extract frequently occurring phrases (2-4 word sequences)."""
        phrases = []

        for example in examples:
            doc = self.nlp(example)
            words = [token.text.lower() for token in doc if token.is_alpha]

            # Extract 2-grams and 3-grams
            for n in [2, 3]:
                for i in range(len(words) - n + 1):
                    phrase = ' '.join(words[i:i+n])
                    phrases.append(phrase)

        # Return most common non-trivial phrases
        phrase_counts = Counter(phrases)
        common_phrases = []

        for phrase, count in phrase_counts.most_common(20):
            if count >= 2:  # Appears in at least 2 examples
                # Filter out trivial phrases
                if not all(word in ['the', 'a', 'an', 'of', 'to', 'in', 'on', 'at']
                          for word in phrase.split()):
                    common_phrases.append(phrase)

        return common_phrases[:10]

    def _extract_syntactic_features(self, examples: List[str]) -> Dict[str, float]:
        """Extract syntactic complexity features."""
        all_features = []

        for example in examples:
            doc = self.nlp(example)
            features = {}

            # Count various syntactic structures
            sentences = list(doc.sents)
            total_sents = len(sentences)

            if total_sents == 0:
                continue

            # Count clauses
            total_clauses = 0
            subordinate_clauses = 0

            for sent in sentences:
                # Count verbs (proxy for clauses)
                verbs = [token for token in sent if token.pos_ == 'VERB']
                total_clauses += len(verbs)

                # Count subordinate conjunctions
                subord_conj = [token for token in sent
                              if token.dep_ in ['mark', 'advcl', 'acl']]
                subordinate_clauses += len(subord_conj)

            features['avg_clauses_per_sentence'] = total_clauses / total_sents
            features['subordinate_clause_rate'] = subordinate_clauses / total_clauses if total_clauses > 0 else 0

            # Dependency depth (complexity)
            depths = []
            for sent in sentences:
                for token in sent:
                    depth = 0
                    current = token
                    while current.head != current:
                        depth += 1
                        current = current.head
                    depths.append(depth)

            features['avg_dependency_depth'] = np.mean(depths) if depths else 0

            # Passive voice detection
            passive_count = 0
            active_count = 0
            for sent in sentences:
                for token in sent:
                    if token.dep_ == 'nsubjpass':
                        passive_count += 1
                    elif token.dep_ == 'nsubj':
                        active_count += 1

            features['passive_voice_rate'] = passive_count / (passive_count + active_count) if (passive_count + active_count) > 0 else 0

            all_features.append(features)

        # Average features across all examples
        if not all_features:
            return {}

        averaged = {}
        for key in all_features[0].keys():
            values = [f[key] for f in all_features]
            averaged[key] = np.mean(values)

        return averaged

    def generate_style_instructions(self, profile: StyleProfile) -> str:
        """
        Generate detailed instructions for LLM based on style profile.
        These instructions guide the humanization process.
        """
        instructions = []

        # Vocabulary complexity
        vocab_guide = {
            "simple": "Use simple, everyday vocabulary. Avoid complex or technical terms.",
            "moderate": "Use clear, accessible language with some sophisticated vocabulary when appropriate.",
            "advanced": "Use sophisticated, precise vocabulary. Include technical or academic terms where relevant."
        }
        instructions.append(vocab_guide[profile.vocabulary_complexity])

        # Formality
        formality_guide = {
            "casual": "Write in a casual, conversational tone. Use contractions and informal expressions.",
            "moderate": "Maintain a balanced tone - professional but approachable.",
            "formal": "Use formal, professional language. Avoid contractions and colloquialisms."
        }
        instructions.append(formality_guide[profile.formality_level])

        # Sentence variation (burstiness)
        burstiness = profile.avg_metrics.burstiness
        if burstiness > 0.5:
            instructions.append(
                f"Vary sentence length dramatically (burstiness: {burstiness:.2f}). "
                f"Mix very short sentences (5-10 words) with longer, complex ones (25-40 words)."
            )
        else:
            instructions.append(
                f"Maintain moderate sentence variation (burstiness: {burstiness:.2f}). "
                f"Most sentences should be 15-25 words."
            )

        # Average sentence length
        avg_len = profile.avg_metrics.avg_sentence_length
        instructions.append(
            f"Target average sentence length: {avg_len:.1f} words. "
            f"Standard deviation: {profile.avg_metrics.sentence_length_std:.1f} words."
        )

        # Lexical diversity
        mtld = profile.avg_metrics.lexical_diversity_mtld
        if mtld > 80:
            instructions.append("Use rich, varied vocabulary. Avoid repetition.")
        elif mtld < 50:
            instructions.append("Use natural repetition of key terms. Don't over-vary vocabulary.")

        # Syntactic features
        if profile.syntactic_features:
            clauses = profile.syntactic_features.get('avg_clauses_per_sentence', 0)
            if clauses > 2.5:
                instructions.append("Use complex sentences with multiple clauses.")
            else:
                instructions.append("Favor simpler sentence structures.")

            passive_rate = profile.syntactic_features.get('passive_voice_rate', 0)
            if passive_rate > 0.2:
                instructions.append("Include some passive voice constructions.")

        # Common phrases
        if profile.common_phrases:
            phrases_str = ', '.join(f'"{p}"' for p in profile.common_phrases[:5])
            instructions.append(f"Consider incorporating phrases like: {phrases_str}")

        # Readability
        fk_grade = profile.avg_metrics.flesch_kincaid_grade
        instructions.append(f"Target readability: Grade {fk_grade:.1f} level.")

        return '\n'.join(f"- {inst}" for inst in instructions)
