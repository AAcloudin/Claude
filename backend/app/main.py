"""FastAPI application for AI text humanization."""
import os
from contextlib import asynccontextmanager
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from dotenv import load_dotenv

from app.models import HumanizationRequest, HumanizationResponse, HealthResponse
from app.services.humanizer import HumanizerService

# Load environment variables
load_dotenv()

# Global service instance
humanizer_service = None


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Application lifespan manager."""
    global humanizer_service

    # Startup
    print("Initializing humanizer service...")
    llm_provider = os.getenv("LLM_PROVIDER", "openai")
    humanizer_service = HumanizerService(llm_provider=llm_provider)
    print(f"Humanizer service initialized with provider: {llm_provider}")

    yield

    # Shutdown
    print("Shutting down...")


# Create FastAPI app
app = FastAPI(
    title="AI Text Humanization API",
    description="Production-grade API for humanizing AI-generated text using cognitive signatures and style transfer",
    version="1.0.0",
    lifespan=lifespan
)

# Configure CORS
allowed_origins = os.getenv("ALLOWED_ORIGINS", "http://localhost:3000,http://localhost:5173").split(",")
app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/", tags=["root"])
async def root():
    """Root endpoint."""
    return {
        "message": "AI Text Humanization API",
        "version": "1.0.0",
        "docs": "/docs",
        "health": "/health"
    }


@app.get("/health", response_model=HealthResponse, tags=["health"])
async def health_check():
    """Health check endpoint."""
    try:
        import spacy
        spacy_loaded = True
        try:
            nlp = spacy.load("en_core_web_sm")
        except:
            spacy_loaded = False

        llm_provider = os.getenv("LLM_PROVIDER", "openai")

        return HealthResponse(
            status="healthy",
            version="1.0.0",
            spacy_model_loaded=spacy_loaded,
            llm_provider=llm_provider
        )
    except Exception as e:
        return HealthResponse(
            status=f"unhealthy: {str(e)}",
            version="1.0.0",
            spacy_model_loaded=False,
            llm_provider="unknown"
        )


@app.post("/humanize", response_model=HumanizationResponse, tags=["humanization"])
async def humanize_text(request: HumanizationRequest):
    """
    Humanize AI-generated text based on provided human examples.

    This endpoint:
    1. Analyzes the 3 human examples to extract style patterns
    2. Calculates linguistic metrics (perplexity, burstiness, lexical diversity, etc.)
    3. Generates humanized text matching the style of the examples
    4. Returns comprehensive metrics and analysis

    Args:
        request: HumanizationRequest containing:
            - discussion_post: Text to humanize
            - human_examples: List of 3 human-written examples
            - tone: Optional tone (academic, casual, professional, creative, balanced)
            - creativity_level: Optional creativity (0.0-1.0)

    Returns:
        HumanizationResponse with humanized text, metrics, and analysis
    """
    try:
        if humanizer_service is None:
            raise HTTPException(
                status_code=503,
                detail="Humanizer service not initialized. Please try again."
            )

        # Process humanization
        result = await humanizer_service.humanize(request)

        return result

    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except RuntimeError as e:
        raise HTTPException(status_code=500, detail=f"Processing error: {str(e)}")
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Unexpected error: {str(e)}"
        )


@app.get("/metrics/explain", tags=["metrics"])
async def explain_metrics():
    """
    Explain what each metric means and how it relates to humanization.

    Returns detailed explanations of all linguistic metrics used in the analysis.
    """
    return {
        "perplexity": {
            "description": "Measures text predictability. Lower values indicate more predictable (AI-like) text.",
            "human_range": "20-100",
            "ai_range": "5-20",
            "interpretation": "Higher is more human-like"
        },
        "burstiness": {
            "description": "Coefficient of variation of sentence lengths. Measures sentence length variation.",
            "human_range": "0.4-0.8",
            "ai_range": "0.1-0.3",
            "interpretation": "Higher values indicate more natural human variation"
        },
        "lexical_diversity_ttr": {
            "description": "Type-Token Ratio: unique words / total words",
            "human_range": "0.6-0.7",
            "ai_range": "0.7-0.75 (often too high)",
            "interpretation": "Moderate is best; AI tends to over-diversify"
        },
        "lexical_diversity_mtld": {
            "description": "Measure of Textual Lexical Diversity - more robust than TTR",
            "human_range": "50-90",
            "ai_range": "90-120 (often too high)",
            "interpretation": "Moderate diversity indicates natural writing"
        },
        "entropy": {
            "description": "Shannon entropy measuring unpredictability of word usage",
            "human_range": "6-10",
            "ai_range": "4-6",
            "interpretation": "Higher entropy = more unpredictable (human-like)"
        },
        "flesch_kincaid_grade": {
            "description": "Reading grade level required to understand the text",
            "human_range": "8-14 (varies by context)",
            "ai_range": "14-18 (often too complex)",
            "interpretation": "AI tends to overcomplicate; match target audience"
        },
        "gunning_fog": {
            "description": "Years of formal education needed to understand text on first reading",
            "human_range": "10-15",
            "ai_range": "16-22 (often too high)",
            "interpretation": "Lower values = more accessible"
        },
        "hapax_legomenon_rate": {
            "description": "Proportion of words appearing exactly once",
            "human_range": "0.4-0.6",
            "ai_range": "0.3-0.4",
            "interpretation": "Higher indicates more original/creative expression"
        },
        "humanness_score": {
            "description": "Overall score combining all metrics to estimate human-likeness",
            "range": "0.0-1.0",
            "interpretation": "0.8+ = very human-like, 0.5-0.8 = moderate, <0.5 = AI-like"
        }
    }


if __name__ == "__main__":
    import uvicorn

    host = os.getenv("HOST", "0.0.0.0")
    port = int(os.getenv("PORT", 8000))
    reload = os.getenv("RELOAD", "true").lower() == "true"

    uvicorn.run(
        "app.main:app",
        host=host,
        port=port,
        reload=reload
    )
