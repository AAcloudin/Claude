import { useState, useEffect } from 'react'
import InputSection from './components/InputSection'
import HumanExamples from './components/HumanExamples'
import OutputSection from './components/OutputSection'
import MetricsDisplay from './components/MetricsDisplay'
import { humanizeText, checkHealth } from './services/api'
import './App.css'

function App() {
  const [discussionPost, setDiscussionPost] = useState('')
  const [humanExamples, setHumanExamples] = useState(['', '', ''])
  const [tone, setTone] = useState('balanced')
  const [creativityLevel, setCreativityLevel] = useState(0.7)
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState(null)
  const [error, setError] = useState(null)
  const [healthStatus, setHealthStatus] = useState(null)

  useEffect(() => {
    // Check backend health on mount
    checkHealth()
      .then(setHealthStatus)
      .catch(() => setHealthStatus({ status: 'offline' }))
  }, [])

  const handleHumanize = async () => {
    // Validation
    if (!discussionPost.trim()) {
      setError('Please enter a discussion post to humanize')
      return
    }

    const validExamples = humanExamples.filter(ex => ex.trim().length >= 50)
    if (validExamples.length < 3) {
      setError('Please provide 3 human examples (each at least 50 characters)')
      return
    }

    setError(null)
    setLoading(true)
    setResult(null)

    try {
      const response = await humanizeText({
        discussion_post: discussionPost,
        human_examples: humanExamples,
        tone,
        creativity_level: creativityLevel
      })

      setResult(response)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const handleClear = () => {
    setDiscussionPost('')
    setHumanExamples(['', '', ''])
    setResult(null)
    setError(null)
    setTone('balanced')
    setCreativityLevel(0.7)
  }

  const handleCopyOutput = () => {
    if (result?.humanized_text) {
      navigator.clipboard.writeText(result.humanized_text)
      alert('Humanized text copied to clipboard!')
    }
  }

  return (
    <div className="app">
      <header className="header">
        <h1>AI Text Humanization Tool</h1>
        <p className="subtitle">
          Transform AI-generated text using cognitive signatures and style learning
        </p>
        {healthStatus && (
          <div className={`health-status ${healthStatus.status === 'healthy' ? 'healthy' : 'offline'}`}>
            Backend: {healthStatus.status} {healthStatus.llm_provider && `(${healthStatus.llm_provider})`}
          </div>
        )}
      </header>

      <div className="container">
        <div className="input-panel">
          <InputSection
            discussionPost={discussionPost}
            setDiscussionPost={setDiscussionPost}
            tone={tone}
            setTone={setTone}
            creativityLevel={creativityLevel}
            setCreativityLevel={setCreativityLevel}
          />

          <HumanExamples
            examples={humanExamples}
            setExamples={setHumanExamples}
          />

          <div className="action-buttons">
            <button
              onClick={handleHumanize}
              disabled={loading}
              className="btn btn-primary"
            >
              {loading ? 'Humanizing...' : 'Humanize Text'}
            </button>
            <button
              onClick={handleClear}
              disabled={loading}
              className="btn btn-secondary"
            >
              Clear All
            </button>
          </div>

          {error && (
            <div className="error-message">
              <strong>Error:</strong> {error}
            </div>
          )}
        </div>

        {result && (
          <div className="output-panel">
            <OutputSection
              humanizedText={result.humanized_text}
              onCopy={handleCopyOutput}
            />

            <MetricsDisplay
              originalMetrics={result.original_metrics}
              humanizedMetrics={result.humanized_metrics}
              styleProfile={result.style_profile}
              similarityScore={result.similarity_score}
              humannessScore={result.humanness_score}
              processingTime={result.processing_time_ms}
            />
          </div>
        )}
      </div>

      <footer className="footer">
        <p>
          Built with research-backed NLP techniques including perplexity analysis,
          burstiness metrics, and cognitive load signatures
        </p>
        <p className="disclaimer">
          <strong>Ethical Use:</strong> Designed for style adaptation, clarity improvement,
          and writing enhancement - not for academic dishonesty or bypassing content verification.
        </p>
      </footer>
    </div>
  )
}

export default App
