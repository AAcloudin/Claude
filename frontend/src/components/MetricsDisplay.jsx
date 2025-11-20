import React, { useState } from 'react'

const MetricsDisplay = ({
  originalMetrics,
  humanizedMetrics,
  styleProfile,
  similarityScore,
  humannessScore,
  processingTime
}) => {
  const [activeTab, setActiveTab] = useState('overview')

  const formatMetric = (value) => {
    if (typeof value === 'number') {
      return value.toFixed(2)
    }
    return value
  }

  const getScoreColor = (score) => {
    if (score >= 0.8) return '#51cf66'
    if (score >= 0.6) return '#ffd43b'
    return '#ff6b6b'
  }

  const getHumannessLevel = (score) => {
    if (score >= 0.85) return 'Excellent - Very Human-like'
    if (score >= 0.7) return 'Good - Human-like'
    if (score >= 0.5) return 'Moderate - Somewhat Human-like'
    return 'Needs Improvement - AI-like'
  }

  const keyMetrics = [
    {
      name: 'Humanness Score',
      value: humannessScore,
      description: 'Overall human-likeness based on multiple linguistic features'
    },
    {
      name: 'Semantic Similarity',
      value: similarityScore,
      description: 'How well the meaning is preserved (1.0 = identical meaning)'
    },
    {
      name: 'Burstiness',
      original: originalMetrics.burstiness,
      humanized: humanizedMetrics.burstiness,
      description: 'Sentence length variation (higher = more human-like)'
    },
    {
      name: 'Perplexity',
      original: originalMetrics.perplexity,
      humanized: humanizedMetrics.perplexity,
      description: 'Text predictability (20-100 = human range)'
    },
    {
      name: 'Lexical Diversity (MTLD)',
      original: originalMetrics.lexical_diversity_mtld,
      humanized: humanizedMetrics.lexical_diversity_mtld,
      description: 'Vocabulary richness (50-90 = human sweet spot)'
    },
    {
      name: 'Entropy',
      original: originalMetrics.entropy,
      humanized: humanizedMetrics.entropy,
      description: 'Unpredictability (higher = more human-like)'
    }
  ]

  return (
    <div className="metrics-display">
      <h2>Analysis & Metrics</h2>

      <div className="tabs">
        <button
          className={`tab ${activeTab === 'overview' ? 'active' : ''}`}
          onClick={() => setActiveTab('overview')}
        >
          Overview
        </button>
        <button
          className={`tab ${activeTab === 'detailed' ? 'active' : ''}`}
          onClick={() => setActiveTab('detailed')}
        >
          Detailed Metrics
        </button>
        <button
          className={`tab ${activeTab === 'style' ? 'active' : ''}`}
          onClick={() => setActiveTab('style')}
        >
          Style Profile
        </button>
      </div>

      <div className="tab-content">
        {activeTab === 'overview' && (
          <div className="overview-tab">
            <div className="score-cards">
              <div className="score-card">
                <div className="score-label">Humanness Score</div>
                <div
                  className="score-value"
                  style={{ color: getScoreColor(humannessScore) }}
                >
                  {(humannessScore * 100).toFixed(1)}%
                </div>
                <div className="score-description">
                  {getHumannessLevel(humannessScore)}
                </div>
              </div>

              <div className="score-card">
                <div className="score-label">Meaning Preserved</div>
                <div
                  className="score-value"
                  style={{ color: getScoreColor(similarityScore) }}
                >
                  {(similarityScore * 100).toFixed(1)}%
                </div>
                <div className="score-description">
                  {similarityScore >= 0.85 ? 'Excellent' : similarityScore >= 0.7 ? 'Good' : 'Fair'}
                </div>
              </div>

              <div className="score-card">
                <div className="score-label">Processing Time</div>
                <div className="score-value time">
                  {(processingTime / 1000).toFixed(2)}s
                </div>
                <div className="score-description">
                  Analysis + Generation
                </div>
              </div>
            </div>

            <div className="key-improvements">
              <h3>Key Changes</h3>
              <ul>
                <li>
                  <strong>Burstiness:</strong> {formatMetric(originalMetrics.burstiness)} → {formatMetric(humanizedMetrics.burstiness)}
                  {humanizedMetrics.burstiness > originalMetrics.burstiness && ' ↑ (more variation)'}
                </li>
                <li>
                  <strong>Avg Sentence Length:</strong> {formatMetric(originalMetrics.avg_sentence_length)} → {formatMetric(humanizedMetrics.avg_sentence_length)} words
                </li>
                <li>
                  <strong>Reading Level:</strong> Grade {formatMetric(originalMetrics.flesch_kincaid_grade)} → Grade {formatMetric(humanizedMetrics.flesch_kincaid_grade)}
                </li>
                <li>
                  <strong>Vocabulary:</strong> {styleProfile.vocabulary_complexity} complexity, {styleProfile.formality_level} formality
                </li>
              </ul>
            </div>
          </div>
        )}

        {activeTab === 'detailed' && (
          <div className="detailed-tab">
            <table className="metrics-table">
              <thead>
                <tr>
                  <th>Metric</th>
                  <th>Original</th>
                  <th>Humanized</th>
                  <th>Description</th>
                </tr>
              </thead>
              <tbody>
                {Object.keys(originalMetrics).map(key => (
                  <tr key={key}>
                    <td className="metric-name">{key.replace(/_/g, ' ')}</td>
                    <td className="metric-value">{formatMetric(originalMetrics[key])}</td>
                    <td className="metric-value">{formatMetric(humanizedMetrics[key])}</td>
                    <td className="metric-desc">
                      {getMetricDescription(key)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {activeTab === 'style' && (
          <div className="style-tab">
            <div className="style-section">
              <h3>Extracted Style Profile</h3>
              <div className="style-info">
                <div className="style-item">
                  <strong>Vocabulary Complexity:</strong> {styleProfile.vocabulary_complexity}
                </div>
                <div className="style-item">
                  <strong>Formality Level:</strong> {styleProfile.formality_level}
                </div>
              </div>
            </div>

            <div className="style-section">
              <h3>Common Phrases from Examples</h3>
              <div className="phrases">
                {styleProfile.common_phrases.length > 0 ? (
                  styleProfile.common_phrases.map((phrase, i) => (
                    <span key={i} className="phrase-tag">"{phrase}"</span>
                  ))
                ) : (
                  <p>No common phrases detected</p>
                )}
              </div>
            </div>

            <div className="style-section">
              <h3>Syntactic Features</h3>
              <div className="syntactic-features">
                {Object.entries(styleProfile.syntactic_features).map(([key, value]) => (
                  <div key={key} className="feature-item">
                    <span className="feature-name">{key.replace(/_/g, ' ')}:</span>
                    <span className="feature-value">{formatMetric(value)}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

const getMetricDescription = (key) => {
  const descriptions = {
    perplexity: 'Lower = more predictable (AI-like)',
    burstiness: 'Higher = more variation (human-like)',
    avg_sentence_length: 'Average words per sentence',
    sentence_length_std: 'Sentence length variation',
    lexical_diversity_ttr: 'Type-Token Ratio',
    lexical_diversity_mtld: 'Textual lexical diversity',
    hapax_legomenon_rate: 'Words appearing once',
    unique_word_count: 'Number of unique words',
    total_word_count: 'Total words',
    avg_word_length: 'Average characters per word',
    flesch_reading_ease: 'Reading ease (higher = easier)',
    flesch_kincaid_grade: 'Grade level required',
    gunning_fog: 'Complexity index',
    entropy: 'Unpredictability (higher = human)',
    polysyllable_rate: '3+ syllable words'
  }
  return descriptions[key] || ''
}

export default MetricsDisplay
