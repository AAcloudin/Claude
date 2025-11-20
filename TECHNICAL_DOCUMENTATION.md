# Technical Documentation - AI Text Humanization Tool

## Architecture Overview

This is a full-stack application designed to humanize AI-generated text using advanced NLP techniques, cognitive signatures, and style transfer learning.

### Technology Stack

**Backend:**
- **Framework**: FastAPI (Python 3.8+)
- **NLP**: spaCy 3.7.2 for linguistic analysis
- **Metrics**: Custom implementations of perplexity, burstiness, MTLD, entropy
- **LLM Integration**: OpenAI GPT-4 / Anthropic Claude
- **Semantic Similarity**: sentence-transformers (all-MiniLM-L6-v2)
- **Readability**: textstat for standard readability indices

**Frontend:**
- **Framework**: React 18 with Vite
- **State Management**: React Hooks
- **HTTP Client**: Axios
- **Styling**: Pure CSS with modern gradients and animations

## Backend Architecture

### Directory Structure

```
backend/
├── app/
│   ├── main.py              # FastAPI application entry point
│   ├── models.py            # Pydantic schemas for validation
│   ├── services/
│   │   ├── metrics.py       # Linguistic metrics calculator
│   │   ├── analyzer.py      # Human example analyzer
│   │   ├── humanizer.py     # Core humanization service
│   │   └── llm_client.py    # LLM provider abstraction
│   └── utils/               # Utility functions
├── requirements.txt         # Python dependencies
├── .env.example            # Environment template
├── start.sh                # Linux/Mac startup script
└── start.bat               # Windows startup script
```

### Key Components

#### 1. Metrics Calculator (`metrics.py`)

Implements comprehensive linguistic analysis:

**Perplexity Calculation:**
```python
# Pseudo-perplexity using bigram probabilities
PPL = exp(-1/N × Σ log P(word_i | word_{i-1}))
```

**Burstiness (Coefficient of Variation):**
```python
CV = σ(sentence_lengths) / μ(sentence_lengths)
```

**MTLD (Measure of Textual Lexical Diversity):**
- Calculates average factor length maintaining TTR threshold of 0.72
- Bidirectional processing (forward and backward)
- More robust than simple TTR

**Shannon Entropy:**
```python
H(X) = -Σ P(x_i) × log₂(P(x_i))
```

**Readability Indices:**
- Flesch Reading Ease
- Flesch-Kincaid Grade Level
- Gunning Fog Index

#### 2. Human Example Analyzer (`analyzer.py`)

Extracts style profiles from human examples:

**Pattern Extraction:**
- POS (Part-of-Speech) tagging for sentence patterns
- Common phrase detection (n-grams)
- Syntactic feature analysis (clause density, dependency depth)
- Formality assessment (markers for casual vs. formal)

**Style Profile Generation:**
- Vocabulary complexity (simple/moderate/advanced)
- Formality level (casual/moderate/formal)
- Average metrics across all examples
- Syntactic features (passive voice rate, clause density)

**Instruction Generation:**
Creates detailed LLM prompts based on extracted patterns, including:
- Target sentence length and variation
- Vocabulary complexity guidance
- Syntactic structure preferences
- Tone and formality requirements

#### 3. LLM Client (`llm_client.py`)

Unified interface for multiple LLM providers:

**Supported Providers:**
- OpenAI (GPT-4 Turbo, GPT-4o)
- Anthropic (Claude 3.5 Sonnet, Opus)

**Features:**
- Async/await for non-blocking I/O
- Temperature mapping from creativity level
- Presence/frequency penalties for diversity
- Error handling and retry logic

**Temperature Mapping:**
```python
temperature = 0.3 + (creativity_level × 0.7)
# creativity_level ∈ [0, 1]
# temperature ∈ [0.3, 1.0]
```

#### 4. Humanizer Service (`humanizer.py`)

Core orchestration service:

**Processing Pipeline:**
1. Analyze original text metrics
2. Extract style profile from human examples
3. Generate style instructions for LLM
4. Create comprehensive system prompt with:
   - Cognitive load signatures
   - Burstiness requirements
   - Metacognitive markers
   - Lexical diversity targets
   - Strategic imperfection guidelines
5. Generate humanized text via LLM
6. Calculate humanized metrics
7. Compute similarity and humanness scores
8. Return comprehensive response

**Humanness Score Algorithm:**
Weighted average of 6 components:
- Burstiness (weight: 1.5)
- Entropy (weight: 1.0)
- Lexical diversity (weight: 1.2)
- Readability match (weight: 1.0)
- Hapax legomenon rate (weight: 0.8)
- Perplexity (weight: 1.3)

Targets human-like ranges for each metric:
- Penalizes AI-like patterns (too uniform, too complex)
- Rewards natural variation and imperfection

#### 5. FastAPI Application (`main.py`)

REST API with endpoints:

**POST /humanize**
- Input: HumanizationRequest
- Output: HumanizationResponse
- Validation: Pydantic models
- Error handling: HTTP exceptions

**GET /health**
- Service health check
- Model availability verification
- Provider information

**GET /metrics/explain**
- Detailed metric explanations
- Human vs. AI ranges
- Interpretation guidelines

## Frontend Architecture

### Directory Structure

```
frontend/
├── src/
│   ├── App.jsx              # Main application component
│   ├── App.css              # Global styles
│   ├── main.jsx             # React entry point
│   ├── components/
│   │   ├── InputSection.jsx      # Discussion post input
│   │   ├── HumanExamples.jsx     # 3 example inputs
│   │   ├── OutputSection.jsx     # Humanized text display
│   │   └── MetricsDisplay.jsx    # Metrics dashboard
│   └── services/
│       └── api.js           # API client
├── index.html               # HTML template
├── vite.config.js          # Vite configuration
└── package.json            # Node dependencies
```

### Key Components

#### 1. App Component

**State Management:**
- `discussionPost`: Text to humanize
- `humanExamples`: Array of 3 examples
- `tone`: Selected tone (academic/professional/casual/creative/balanced)
- `creativityLevel`: Float 0.0-1.0
- `result`: HumanizationResponse object
- `loading`: Boolean processing state
- `error`: Error message string

**Validation:**
- Ensures discussion post is not empty
- Validates 3 examples with minimum 50 characters each
- Displays user-friendly error messages

**Features:**
- Real-time word count
- Copy to clipboard
- Clear all functionality
- Backend health monitoring

#### 2. Metrics Display Component

**Three-Tab Interface:**

**Overview Tab:**
- Humanness score card (0-100%)
- Semantic similarity card
- Processing time
- Key improvements list

**Detailed Metrics Tab:**
- Comprehensive table of all metrics
- Side-by-side comparison (original vs. humanized)
- Metric descriptions

**Style Profile Tab:**
- Vocabulary complexity
- Formality level
- Common phrases (extracted from examples)
- Syntactic features

**Dynamic Scoring:**
- Color-coded scores (green: 0.8+, yellow: 0.6-0.8, red: <0.6)
- Human-readable interpretations
- Hover effects and animations

## Data Flow

### Request Flow

```
User Input
    ↓
Frontend Validation
    ↓
API Request (POST /humanize)
    ↓
Backend Validation (Pydantic)
    ↓
Metrics Calculator (original text)
    ↓
Human Example Analyzer
    ├─→ Extract patterns
    ├─→ Calculate avg metrics
    ├─→ Generate style profile
    └─→ Create LLM instructions
    ↓
LLM Client
    ├─→ Build system prompt
    ├─→ Build user prompt with examples
    ├─→ Call OpenAI/Anthropic API
    └─→ Return humanized text
    ↓
Metrics Calculator (humanized text)
    ↓
Similarity Calculator (semantic similarity)
    ↓
Humanness Score Calculator
    ↓
Response (HumanizationResponse)
    ↓
Frontend Display
```

### Prompt Engineering Strategy

**System Prompt Structure:**

1. **Mission Statement**: Expert writing coach role
2. **Style Profile**: Extracted from human examples
3. **Humanization Principles**:
   - Cognitive load signatures
   - Burstiness & variation
   - Metacognitive markers
   - Lexical diversity
   - Strategic imperfections
   - Experiential grounding
   - Syntactic authenticity
4. **Critical Instructions**: Preserve meaning, match style
5. **Anti-patterns**: What to avoid (typical AI patterns)

**User Prompt Structure:**

1. **Human Examples**: 3 examples clearly labeled
2. **Separator**: Clear division
3. **Task**: "Rewrite this text..."
4. **Input Text**: Discussion post to humanize
5. **Output Prefix**: Guides model to start generating

### Linguistic Metrics Deep Dive

#### Perplexity

**Definition:** Exponentiated cross-entropy; measures how "surprised" a language model is by the text.

**Implementation:**
- Uses bigram probabilities with add-1 smoothing
- Lower perplexity = more predictable = AI-like
- Higher perplexity = less predictable = human-like

**Typical Values:**
- AI-generated: 5-20
- Human-written: 20-100
- Very creative writing: 100+

**Formula:**
```
PPL = exp(-1/N × Σ log P(word_i | word_{i-1}))
```

#### Burstiness

**Definition:** Coefficient of variation of sentence lengths.

**Implementation:**
```python
μ = mean(sentence_lengths)
σ = std(sentence_lengths)
CV = σ / μ
```

**Typical Values:**
- AI-generated: 0.1-0.3 (uniform length)
- Human-written: 0.4-0.8 (high variation)

**Why it matters:** Humans naturally vary sentence length for rhetorical effect, emphasis, and rhythm. AI tends toward uniformity.

#### MTLD (Measure of Textual Lexical Diversity)

**Definition:** Average length of sequential word strings maintaining TTR above threshold.

**Implementation:**
1. Process text forward and backward
2. Track TTR as words are added
3. When TTR drops below 0.72, record segment length
4. Average all segment lengths
5. Mean of forward and backward calculations

**Typical Values:**
- AI-generated: 90-120 (over-diversified)
- Human-written: 50-90 (natural repetition)

**Why it matters:** AI over-diversifies vocabulary; humans naturally repeat key terms and experience vocabulary fatigue.

#### Shannon Entropy

**Definition:** Measure of uncertainty/unpredictability in word distribution.

**Implementation:**
```python
H(X) = -Σ [P(x_i) × log₂(P(x_i))]
```

**Typical Values:**
- AI-generated: 4-6
- Human-written: 6-10

**Why it matters:** Higher entropy indicates less predictable, more natural word usage patterns.

#### Hapax Legomenon Rate

**Definition:** Proportion of words appearing exactly once.

**Why it matters:** Indicates originality and creativity. AI tends toward statistical word selection; humans draw from experiential memory.

**Typical Values:**
- AI-generated: 0.3-0.4
- Human-written: 0.4-0.6

## Performance Optimization

### Backend Optimizations

**1. Model Caching:**
- spaCy model loaded once at startup
- Sentence transformer model loaded once
- No repeated initialization

**2. Async/Await:**
- All LLM calls are asynchronous
- Non-blocking I/O for FastAPI
- Multiple requests can be processed concurrently

**3. Efficient Metrics:**
- Vectorized operations using NumPy
- Single-pass algorithms where possible
- Lazy evaluation for optional features

### Frontend Optimizations

**1. Component Structure:**
- Functional components with hooks
- Minimal re-renders
- Memoization where beneficial

**2. API Calls:**
- Single API call per humanization
- Error handling with user feedback
- Loading states to prevent duplicate requests

**3. UX Optimizations:**
- Real-time validation feedback
- Progressive disclosure (tabs for metrics)
- Copy-to-clipboard for easy use

## Security Considerations

### API Key Management

**Best Practices:**
- Never commit .env files
- Use .env.example as template
- Rotate keys regularly
- Monitor API usage

### Input Validation

**Backend:**
- Pydantic models for type safety
- Length limits on inputs (max 10,000 chars)
- Minimum requirements (3 examples, 50+ chars each)

**Frontend:**
- Client-side validation before API calls
- Sanitized error messages (no sensitive data)

### CORS Configuration

- Whitelist specific origins in production
- Development: localhost:3000, localhost:5173
- Production: Configure allowed_origins in .env

## Testing Recommendations

### Unit Tests

**Backend Tests:**
```python
# Test metrics calculation
def test_perplexity_calculation():
    text = "The quick brown fox jumps over the lazy dog."
    metrics = calculator.calculate_all_metrics(text)
    assert metrics.perplexity > 0

# Test style extraction
def test_style_profile():
    examples = [example1, example2, example3]
    profile = analyzer.analyze_examples(examples)
    assert profile.formality_level in ['casual', 'moderate', 'formal']
```

**Integration Tests:**
```python
# Test full pipeline
async def test_humanization_pipeline():
    request = HumanizationRequest(
        discussion_post="...",
        human_examples=["...", "...", "..."]
    )
    result = await humanizer.humanize(request)
    assert result.humanness_score > 0
    assert result.similarity_score > 0.7
```

### Manual Testing Checklist

- [ ] Various text lengths (100, 500, 1000 words)
- [ ] Different tones (academic, casual, professional)
- [ ] Edge cases (very short input, identical examples)
- [ ] Different LLM providers (OpenAI, Anthropic)
- [ ] Creativity levels (0.0, 0.5, 1.0)
- [ ] Error handling (invalid API key, network errors)

## Deployment

### Production Considerations

**Backend:**
- Use gunicorn with uvicorn workers
- Configure appropriate worker count (2× CPU cores)
- Set up logging and monitoring
- Use environment variables for all config
- Implement rate limiting
- Add request timeouts
- Use HTTPS only

**Frontend:**
- Build production bundle: `npm run build`
- Serve static files via CDN
- Configure production API URL
- Enable compression
- Implement caching strategies

**Infrastructure:**
- Use containerization (Docker)
- Set up CI/CD pipeline
- Monitor API costs (LLM usage)
- Implement backup strategies
- Scale horizontally as needed

### Docker Configuration (Recommended)

```dockerfile
# Backend Dockerfile
FROM python:3.11-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install -r requirements.txt
RUN python -m spacy download en_core_web_sm
COPY app/ ./app/
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
```

```dockerfile
# Frontend Dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build
CMD ["npm", "run", "preview"]
```

## Troubleshooting

### Common Issues

**1. spaCy Model Not Found**
```bash
python -m spacy download en_core_web_sm
```

**2. CUDA/GPU Errors**
- Default: CPU-only (sentence-transformers)
- For GPU: Install torch with CUDA support

**3. LLM API Timeouts**
- Increase timeout in llm_client.py
- Check API rate limits
- Verify network connectivity

**4. Memory Issues**
- Reduce batch size in similarity calculation
- Use smaller transformer models
- Increase server memory

### Debug Mode

Enable detailed logging:
```python
# Add to main.py
import logging
logging.basicConfig(level=logging.DEBUG)
```

## Future Enhancements

### Planned Features

1. **Multi-language Support**: Extend beyond English
2. **Custom Model Fine-tuning**: User-specific style models
3. **Batch Processing**: Multiple texts at once
4. **Style Library**: Save and reuse style profiles
5. **A/B Testing**: Compare multiple variations
6. **Detection Bypass Testing**: Integrate with AI detectors
7. **API Rate Limiting**: Protect against abuse
8. **User Accounts**: Save history and preferences
9. **Premium Features**: Advanced metrics, custom models
10. **Mobile App**: Native iOS/Android apps

### Research Directions

- Incorporate latest detection bypass techniques
- Explore reinforcement learning for style transfer
- Develop proprietary humanness metrics
- Test against emerging AI detectors
- Study long-form content (1000+ words)

## Contributing

### Development Setup

1. Fork repository
2. Create feature branch
3. Install dependencies (backend and frontend)
4. Make changes with tests
5. Submit pull request

### Code Standards

- Python: Follow PEP 8
- JavaScript: ESLint with React recommendations
- Documentation: Inline comments for complex logic
- Git: Descriptive commit messages

## License

MIT License - See LICENSE file for details

## Credits

Built on research from:
- GPTZero detection mechanisms
- Stanford NLP linguistic analysis
- Cognitive writing process models
- State-of-the-art style transfer techniques

---

**Version**: 1.0.0
**Last Updated**: 2024
**Maintainer**: Development Team
