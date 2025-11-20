import React from 'react'

const InputSection = ({
  discussionPost,
  setDiscussionPost,
  tone,
  setTone,
  creativityLevel,
  setCreativityLevel
}) => {
  return (
    <div className="input-section">
      <h2>Discussion Post to Humanize</h2>
      <p className="help-text">
        Paste your AI-generated text or discussion post here
      </p>

      <textarea
        value={discussionPost}
        onChange={(e) => setDiscussionPost(e.target.value)}
        placeholder="Enter the text you want to humanize..."
        className="textarea-large"
        rows={8}
      />

      <div className="word-count">
        {discussionPost.split(/\s+/).filter(w => w.length > 0).length} words
      </div>

      <div className="controls">
        <div className="control-group">
          <label htmlFor="tone">Tone:</label>
          <select
            id="tone"
            value={tone}
            onChange={(e) => setTone(e.target.value)}
            className="select"
          >
            <option value="academic">Academic</option>
            <option value="professional">Professional</option>
            <option value="casual">Casual</option>
            <option value="creative">Creative</option>
            <option value="balanced">Balanced</option>
          </select>
        </div>

        <div className="control-group">
          <label htmlFor="creativity">
            Creativity Level: {creativityLevel.toFixed(1)}
          </label>
          <input
            id="creativity"
            type="range"
            min="0"
            max="1"
            step="0.1"
            value={creativityLevel}
            onChange={(e) => setCreativityLevel(parseFloat(e.target.value))}
            className="slider"
          />
          <div className="slider-labels">
            <span>Conservative</span>
            <span>Creative</span>
          </div>
        </div>
      </div>
    </div>
  )
}

export default InputSection
