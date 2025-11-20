import React from 'react'

const OutputSection = ({ humanizedText, onCopy }) => {
  return (
    <div className="output-section">
      <div className="section-header">
        <h2>Humanized Output</h2>
        <button onClick={onCopy} className="btn btn-copy">
          Copy to Clipboard
        </button>
      </div>

      <div className="output-text">
        {humanizedText}
      </div>

      <div className="word-count">
        {humanizedText.split(/\s+/).filter(w => w.length > 0).length} words
      </div>
    </div>
  )
}

export default OutputSection
