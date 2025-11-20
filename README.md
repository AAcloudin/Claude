# AI Text Humanization Tool

A production-grade application that humanizes AI-generated text by learning from human writing examples and applying cognitive signatures, perplexity manipulation, and style transfer techniques.

## Features

- **Smart Analysis**: Analyzes 3 human examples to extract linguistic patterns (perplexity, burstiness, lexical diversity, syntactic structures)
- **Cognitive Signatures**: Implements metacognitive markers, strategic imperfections, and natural variability
- **Style Transfer**: Learns and applies writing style from provided examples
- **Metrics Dashboard**: Real-time display of humanization quality metrics
- **Ethical Design**: Focused on writing enhancement rather than pure detection bypass

## Architecture

### Backend (Python + FastAPI)
- NLP analysis with spaCy
- Custom linguistic metrics (MTLD, TTR, entropy, perplexity, burstiness)
- LLM integration (OpenAI/Anthropic)
- Pattern extraction and style transfer

### Frontend (React)
- Discussion post input
- 3 human example inputs
- Real-time processing
- Metrics visualization

## Installation

### Backend Setup
```bash
cd backend
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
pip install -r requirements.txt
python -m spacy download en_core_web_sm
cp .env.example .env  # Add your API keys
uvicorn app.main:app --reload
```

### Frontend Setup
```bash
cd frontend
npm install
npm run dev
```

## Usage

1. Paste your discussion post or AI-generated text
2. Provide 3 examples of human-written text in your desired style
3. Click "Humanize" to generate output
4. Review metrics and adjust as needed

## Technical Details

### Linguistic Features Analyzed
- **Perplexity**: Text predictability (lower = more AI-like)
- **Burstiness**: Sentence length variation (uniform = AI-like)
- **Lexical Diversity**: MTLD, TTR, hapax legomenon rate
- **Syntactic Complexity**: T-unit length, clause density
- **Readability**: Flesch-Kincaid, Gunning-Fog indices
- **Entropy**: Shannon entropy for pattern unpredictability

### Humanization Techniques
- Strategic sentence length variation
- Cognitive load signatures (complexity variation)
- Metacognitive markers (hedging, self-correction)
- Experiential grounding (specific examples)
- Natural imperfections (strategic errors)
- Personal voice consistency

## Research Foundation

Built on comprehensive research covering:
- Modern AI detection mechanisms (GPTZero, Turnitin, Originality.ai)
- Linguistic forensics and quantitative analysis
- Cognitive process models of human writing
- State-of-the-art NLP and style transfer techniques

## Ethical Use

This tool is designed for:
- Style adaptation for different audiences
- Improving clarity and readability
- Learning better writing techniques
- Non-native speaker assistance

NOT for:
- Academic dishonesty
- Bypassing content verification systems
- Misrepresenting authorship

## License

MIT
