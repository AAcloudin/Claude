# AI Text Humanization Tool - Usage Guide

## Quick Start

### 1. Backend Setup

```bash
# Navigate to backend directory
cd backend

# Create virtual environment
python -m venv venv

# Activate virtual environment
# On Linux/Mac:
source venv/bin/activate
# On Windows:
venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Download spaCy model
python -m spacy download en_core_web_sm

# Configure environment
cp .env.example .env
# Edit .env and add your API keys:
# - OPENAI_API_KEY=your_key_here (or)
# - ANTHROPIC_API_KEY=your_key_here

# Start backend server
uvicorn app.main:app --reload
```

The backend will run at `http://localhost:8000`

### 2. Frontend Setup

```bash
# Navigate to frontend directory
cd frontend

# Install dependencies
npm install

# Start development server
npm run dev
```

The frontend will run at `http://localhost:5173`

## How to Use

### Step 1: Prepare Your Text

Paste the AI-generated text you want to humanize into the **Discussion Post** area. This could be:
- AI-generated essay or article
- ChatGPT/Claude output
- Any text that sounds "too AI-like"

### Step 2: Provide Human Examples

This is the most critical step! Provide **3 examples** of authentic human writing that matches your desired style:

**Guidelines for good examples:**
- Each example should be at least 50 characters (ideally 100-300 words)
- Use text written by real humans, not AI
- Match the style/tone you want in the output
- Can be from blogs, articles, your own writing, etc.

**Example sources:**
- Your own previous writing
- Blog posts in your desired style
- Academic papers (for academic tone)
- Social media posts (for casual tone)
- Professional emails (for professional tone)

### Step 3: Configure Settings

**Tone Options:**
- **Academic**: Formal, scholarly language
- **Professional**: Business-appropriate, clear
- **Casual**: Conversational, relaxed
- **Creative**: Expressive, artistic
- **Balanced**: Mix of formal and casual

**Creativity Level:**
- **0.0-0.3**: Conservative, stays close to original
- **0.4-0.7**: Balanced variation
- **0.8-1.0**: More creative, greater changes

### Step 4: Generate Humanized Text

Click **"Humanize Text"** and wait for processing (typically 5-15 seconds).

The tool will:
1. Analyze your 3 human examples
2. Extract linguistic patterns (perplexity, burstiness, lexical diversity, etc.)
3. Generate a style profile
4. Rewrite your text to match the human style
5. Return humanized text with comprehensive metrics

### Step 5: Review Results

The output includes:

**Humanized Text:**
- Copy-paste ready output
- Preserves original meaning
- Matches style of your examples

**Metrics Dashboard:**
- **Overview Tab**: Key scores and improvements
- **Detailed Metrics Tab**: Full linguistic analysis
- **Style Profile Tab**: Extracted patterns from examples

## Understanding the Metrics

### Humanness Score (0-1)
- **0.85-1.0**: Excellent - Very human-like
- **0.70-0.84**: Good - Human-like
- **0.50-0.69**: Moderate - Somewhat human-like
- **Below 0.50**: Needs improvement

**What it measures:** Overall human-likeness based on:
- Burstiness (sentence variation)
- Perplexity (predictability)
- Lexical diversity
- Entropy
- Readability

### Semantic Similarity (0-1)
- **0.90-1.0**: Excellent - Nearly identical meaning
- **0.80-0.89**: Good - Meaning preserved well
- **0.70-0.79**: Fair - Some meaning drift
- **Below 0.70**: Significant changes

**What it measures:** How well the original meaning is preserved.

### Key Linguistic Metrics

**Burstiness** (Higher = More Human)
- Measures sentence length variation
- AI: 0.1-0.3 (uniform)
- Human: 0.4-0.8 (varied)

**Perplexity** (20-100 = Human Range)
- Measures text predictability
- AI: 5-20 (too predictable)
- Human: 20-100 (natural variation)

**Lexical Diversity - MTLD** (50-90 = Sweet Spot)
- Measures vocabulary richness
- AI: 90-120 (often too high)
- Human: 50-90 (balanced)

**Entropy** (Higher = More Human)
- Measures unpredictability
- AI: 4-6 (mechanical)
- Human: 6-10 (natural)

**Flesch-Kincaid Grade Level**
- Reading grade level
- AI: Often 14-18 (too complex)
- Human: Varies by audience (8-14 typical)

## Tips for Best Results

### 1. Choose Quality Examples
- Use authentic human writing
- Match your desired style closely
- Provide diverse examples (not all identical)
- Longer examples = better pattern extraction

### 2. Iterate if Needed
If the first result isn't perfect:
- Try different human examples
- Adjust creativity level
- Change tone setting
- Run multiple times and pick the best

### 3. Manual Touch-Ups
The tool gets you 80-90% there. Consider:
- Adding personal anecdotes
- Adjusting specific phrases
- Fine-tuning transitions
- Adding domain-specific terminology

### 4. Context Matters
- Academic papers: Use academic examples + academic tone
- Blog posts: Use casual examples + casual/creative tone
- Business emails: Use professional examples + professional tone

## Ethical Use

### ✅ Appropriate Uses
- Adapting writing style for different audiences
- Improving clarity and readability
- Learning better writing techniques
- Non-native speakers improving English fluency
- Making technical content more accessible
- Personal content creation and blogging

### ❌ Inappropriate Uses
- Academic dishonesty (submitting AI work as your own)
- Bypassing plagiarism detection
- Misrepresenting authorship
- Evading content authenticity systems for deceptive purposes

## Troubleshooting

### "Humanizer service not initialized"
- Backend may still be starting up
- Wait 10-15 seconds and try again
- Check backend logs for errors

### "Failed to connect to server"
- Ensure backend is running on port 8000
- Check CORS settings in .env
- Verify no firewall blocking

### Low Humanness Score
- Provide better human examples
- Increase creativity level
- Try different tone setting
- Ensure examples are truly human-written

### Meaning Changed Too Much
- Lower creativity level
- Use more conservative examples
- Try "balanced" tone
- Provide examples closer to original topic

### API Key Errors
- Verify .env file has correct keys
- Check API key validity
- Ensure sufficient API credits
- Try alternative provider (OpenAI ↔ Anthropic)

## Advanced Configuration

### Using Different LLM Providers

**OpenAI (GPT-4):**
```env
LLM_PROVIDER=openai
OPENAI_API_KEY=your_key
OPENAI_MODEL=gpt-4-turbo-preview
```

**Anthropic (Claude):**
```env
LLM_PROVIDER=anthropic
ANTHROPIC_API_KEY=your_key
ANTHROPIC_MODEL=claude-3-5-sonnet-20241022
```

### Performance Tuning

**For faster processing:**
- Use shorter human examples (100-200 words)
- Reduce input text length
- Use OpenAI (typically faster)

**For better quality:**
- Use longer, detailed human examples
- Increase creativity level
- Use Claude (often better at style matching)

## API Usage

### Direct API Calls

```bash
# Health check
curl http://localhost:8000/health

# Humanize text
curl -X POST http://localhost:8000/humanize \
  -H "Content-Type: application/json" \
  -d '{
    "discussion_post": "Your text here",
    "human_examples": ["Example 1", "Example 2", "Example 3"],
    "tone": "balanced",
    "creativity_level": 0.7
  }'
```

### Response Format

```json
{
  "humanized_text": "...",
  "original_metrics": { ... },
  "humanized_metrics": { ... },
  "style_profile": { ... },
  "similarity_score": 0.87,
  "humanness_score": 0.82,
  "processing_time_ms": 5234.56
}
```

## Support & Resources

### Documentation
- API Docs: http://localhost:8000/docs
- Metrics Explanation: http://localhost:8000/metrics/explain

### Research Foundation
This tool is built on peer-reviewed research covering:
- AI detection mechanisms (GPTZero, Turnitin, Originality.ai)
- Linguistic forensics and quantitative analysis
- Cognitive process models of human writing
- State-of-the-art NLP and style transfer

### Contributing
Found a bug or want to improve the tool? Contributions welcome!

## Performance Expectations

### Processing Time
- Typical: 5-15 seconds
- Factors: Text length, API speed, model choice

### Quality Metrics
- Target Humanness Score: 0.75+
- Target Similarity: 0.85+
- Success Rate: 80-90% (depends on examples)

### Limitations
- Works best with 100-1000 word inputs
- Requires high-quality human examples
- Cannot perfectly replicate personal writing style
- Not guaranteed to bypass all AI detectors
- Meaning preservation varies with creativity level

## Next Steps

1. Start with small tests (100-200 words)
2. Experiment with different examples
3. Find your optimal settings
4. Build a library of good human examples
5. Iterate and improve

Remember: This tool augments human writing, it doesn't replace human creativity and critical thinking!
