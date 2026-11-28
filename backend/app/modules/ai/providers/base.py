from abc import ABC, abstractmethod
from typing import AsyncGenerator, List, Dict, Any, Optional

class BaseAIProvider(ABC):
    """
    Abstract interface for AI model providers (Google Gemini, Local LLM, Cloud LLM).
    Ensures seamless provider switching without altering application logic.
    """

    @abstractmethod
    def is_configured(self) -> bool:
        """Return True if the provider has valid credentials/configuration."""
        pass

    @abstractmethod
    async def generate_response(
        self,
        messages: List[Dict[str, Any]],
        system_instruction: Optional[str] = None,
        model: Optional[str] = None
    ) -> str:
        """Generate a complete text response from the model."""
        pass

    @abstractmethod
    async def generate_response_stream(
        self,
        messages: List[Dict[str, Any]],
        system_instruction: Optional[str] = None,
        model: Optional[str] = None
    ) -> AsyncGenerator[str, None]:
        """Stream response chunks asynchronously from the model."""
        pass
