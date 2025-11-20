import React from 'react'

const HumanExamples = ({ examples, setExamples }) => {
  const handleExampleChange = (index, value) => {
    const newExamples = [...examples]
    newExamples[index] = value
    setExamples(newExamples)
  }

  const getExampleStatus = (text) => {
    const length = text.trim().length
    if (length === 0) return { status: 'empty', color: '#999' }
    if (length < 50) return { status: `Too short (${length}/50)`, color: '#ff6b6b' }
    return { status: `Valid (${length} chars)`, color: '#51cf66' }
  }

  return (
    <div className="human-examples">
      <h2>Human Writing Examples</h2>
      <p className="help-text">
        Provide 3 examples of human-written text in your desired style.
        The AI will learn from these patterns.
      </p>

      {examples.map((example, index) => {
        const status = getExampleStatus(example)
        return (
          <div key={index} className="example-group">
            <div className="example-header">
              <label>Example {index + 1}</label>
              <span className="example-status" style={{ color: status.color }}>
                {status.status}
              </span>
            </div>
            <textarea
              value={example}
              onChange={(e) => handleExampleChange(index, e.target.value)}
              placeholder={`Enter human example ${index + 1} (minimum 50 characters)...`}
              className="textarea-example"
              rows={5}
            />
          </div>
        )
      })}

      <div className="examples-tip">
        <strong>Tip:</strong> Use examples that match your desired writing style.
        The tool will analyze perplexity, burstiness, lexical diversity, and syntactic patterns.
      </div>
    </div>
  )
}

export default HumanExamples
