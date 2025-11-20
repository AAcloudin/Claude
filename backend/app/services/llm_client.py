"""LLM client for text generation using OpenAI or Anthropic."""
import os
from typing import Optional, Dict
from openai import AsyncOpenAI
from anthropic import AsyncAnthropic


class LLMClient:
    """Unified client for interacting with LLM providers."""

    def __init__(self, provider: str = "openai"):
        """
        Initialize LLM client.

        Args:
            provider: "openai" or "anthropic"
        """
        self.provider = provider.lower()

        if self.provider == "openai":
            api_key = os.getenv("OPENAI_API_KEY")
            if not api_key:
                raise ValueError("OPENAI_API_KEY not found in environment")
            self.client = AsyncOpenAI(api_key=api_key)
            self.model = os.getenv("OPENAI_MODEL", "gpt-4-turbo-preview")

        elif self.provider == "anthropic":
            api_key = os.getenv("ANTHROPIC_API_KEY")
            if not api_key:
                raise ValueError("ANTHROPIC_API_KEY not found in environment")
            self.client = AsyncAnthropic(api_key=api_key)
            self.model = os.getenv("ANTHROPIC_MODEL", "claude-3-5-sonnet-20241022")

        else:
            raise ValueError(f"Unsupported provider: {provider}")

    async def generate(
        self,
        system_prompt: str,
        user_prompt: str,
        temperature: float = 0.7,
        max_tokens: int = 4000
    ) -> str:
        """
        Generate text using the configured LLM.

        Args:
            system_prompt: System/instruction prompt
            user_prompt: User input prompt
            temperature: Sampling temperature (0.0-1.0)
            max_tokens: Maximum tokens to generate

        Returns:
            Generated text
        """
        try:
            if self.provider == "openai":
                return await self._generate_openai(
                    system_prompt, user_prompt, temperature, max_tokens
                )
            else:
                return await self._generate_anthropic(
                    system_prompt, user_prompt, temperature, max_tokens
                )
        except Exception as e:
            raise RuntimeError(f"LLM generation failed: {str(e)}")

    async def _generate_openai(
        self,
        system_prompt: str,
        user_prompt: str,
        temperature: float,
        max_tokens: int
    ) -> str:
        """Generate using OpenAI API."""
        response = await self.client.chat.completions.create(
            model=self.model,
            messages=[
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt}
            ],
            temperature=temperature,
            max_tokens=max_tokens,
            presence_penalty=0.6,  # Encourage diversity
            frequency_penalty=0.3   # Reduce repetition
        )

        return response.choices[0].message.content.strip()

    async def _generate_anthropic(
        self,
        system_prompt: str,
        user_prompt: str,
        temperature: float,
        max_tokens: int
    ) -> str:
        """Generate using Anthropic API."""
        response = await self.client.messages.create(
            model=self.model,
            max_tokens=max_tokens,
            temperature=temperature,
            system=system_prompt,
            messages=[
                {"role": "user", "content": user_prompt}
            ]
        )

        return response.content[0].text.strip()

    async def generate_with_examples(
        self,
        instruction: str,
        examples: Dict[str, str],
        text_to_process: str,
        temperature: float = 0.7,
        max_tokens: int = 4000
    ) -> str:
        """
        Generate using few-shot examples.

        Args:
            instruction: Base instruction
            examples: Dict of example pairs (input -> output)
            text_to_process: The actual text to process
            temperature: Sampling temperature
            max_tokens: Maximum tokens

        Returns:
            Generated text
        """
        # Build few-shot prompt
        examples_text = ""
        for i, (input_ex, output_ex) in enumerate(examples.items(), 1):
            examples_text += f"\n\nExample {i} Input:\n{input_ex}\n\nExample {i} Output:\n{output_ex}"

        user_prompt = f"{examples_text}\n\n---\n\nNow apply the same style and approach to this text:\n\n{text_to_process}"

        return await self.generate(
            system_prompt=instruction,
            user_prompt=user_prompt,
            temperature=temperature,
            max_tokens=max_tokens
        )

    def get_provider_info(self) -> Dict[str, str]:
        """Get information about the current provider."""
        return {
            "provider": self.provider,
            "model": self.model
        }
