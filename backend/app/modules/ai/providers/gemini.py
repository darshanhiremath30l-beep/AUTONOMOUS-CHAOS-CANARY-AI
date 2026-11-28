import os
from typing import AsyncGenerator, List, Dict, Any, Optional
from google import genai
from google.genai import types
from google.genai.errors import APIError

from backend.app.core.config import settings
from backend.app.core.logging import logger
from backend.app.modules.ai.providers.base import BaseAIProvider
from backend.app.modules.ai.prompts.system_prompt import SYSTEM_PROMPT


DEPRECATED_MODELS = {
    "gemini-2.5-flash",
    "models/gemini-2.5-flash",
    "gemini-1.5-flash",
    "models/gemini-1.5-flash",
    "gemini-1.5-pro",
    "models/gemini-1.5-pro",
}


def _normalize_model(model: Optional[str], default_model: str) -> str:
    m = model or default_model
    if m in DEPRECATED_MODELS:
        return default_model if default_model not in DEPRECATED_MODELS else "gemini-3.5-flash-lite"
    return m


class GeminiProvider(BaseAIProvider):
    def __init__(self, api_key: Optional[str] = None, default_model: Optional[str] = None):
        self._api_key = api_key or settings.GEMINI_API_KEY or os.environ.get("GEMINI_API_KEY", "")
        self._default_model = _normalize_model(default_model or settings.GEMINI_MODEL, "gemini-3.5-flash-lite")
        self._client: Optional[genai.Client] = None
        if self.is_configured():
            try:
                self._client = genai.Client(api_key=self._api_key)
            except Exception as e:
                logger.error(f"Failed to initialize Google GenAI Client: {e}")
                self._client = None

    def is_configured(self) -> bool:
        return bool(self._api_key and self._api_key.strip())

    def _get_client(self) -> Optional[genai.Client]:
        if not self.is_configured():
            return None
        if self._client is None:
            self._client = genai.Client(api_key=self._api_key)
        return self._client

    def _build_contents(self, messages: List[Dict[str, Any]]) -> List[types.Content]:
        contents: List[types.Content] = []
        for msg in messages:
            role = "user" if msg.get("role") == "user" else "model"
            content_text = msg.get("content", "")
            
            # Format context attachments if present in message
            attachments = msg.get("context_attachments") or []
            if attachments and role == "user":
                attachment_blocks = []
                for att in attachments:
                    file_name = att.get("fileName", "Unknown File")
                    file_path = att.get("path", "")
                    lang = att.get("language", "text")
                    snippet = att.get("content", "")
                    context_type = att.get("type", "file") # 'file' or 'selection'
                    
                    header = f"--- Attached Context: {file_name} ({context_type}) [{file_path}] ---"
                    attachment_blocks.append(f"{header}\n```{lang}\n{snippet}\n```")
                
                if attachment_blocks:
                    context_preamble = "\n\n".join(attachment_blocks)
                    content_text = f"Context provided by developer in IDE:\n\n{context_preamble}\n\nUser Question/Instruction:\n{content_text}"
            
            contents.append(
                types.Content(
                    role=role,
                    parts=[types.Part.from_text(text=content_text)]
                )
            )
        return contents

    async def generate_response(
        self,
        messages: List[Dict[str, Any]],
        system_instruction: Optional[str] = None,
        model: Optional[str] = None
    ) -> str:
        if not self.is_configured():
            return (
                "⚠️ **Gemini API Key is not configured.**\n\n"
                "To enable Gemini Assistant features:\n"
                "1. Add `GEMINI_API_KEY=your_actual_gemini_key` to your `.env` file in the project root.\n"
                "2. Restart the backend service.\n\n"
                "You can obtain a Gemini API key from [Google AI Studio](https://aistudio.google.com/)."
            )

        client = self._get_client()
        if not client:
            return "⚠️ Gemini client could not be initialized. Please verify your GEMINI_API_KEY."

        target_model = _normalize_model(model, self._default_model)
        sys_instruction = system_instruction or SYSTEM_PROMPT
        contents = self._build_contents(messages)

        try:
            config = types.GenerateContentConfig(
                system_instruction=sys_instruction,
                temperature=0.3,
            )
            response = await client.aio.models.generate_content(
                model=target_model,
                contents=contents,
                config=config
            )
            return response.text or ""
        except APIError as api_err:
            logger.error(f"Gemini API Error: {api_err.code} - {api_err.message}")
            if "no longer available" in str(api_err).lower() or api_err.code == 404:
                # Fallback to stable default model
                fallback_model = "gemini-3.5-flash-lite"
                logger.warning(f"Model {target_model} unavailable, falling back to {fallback_model}")
                try:
                    fb_res = await client.aio.models.generate_content(
                        model=fallback_model,
                        contents=contents,
                        config=config
                    )
                    return fb_res.text or ""
                except Exception as fb_err:
                    logger.error(f"Fallback to {fallback_model} failed: {fb_err}")
            if "RESOURCE_EXHAUSTED" in str(api_err):
                return "⚠️ **Rate limit exceeded:** Gemini API quota exhausted. Please try again shortly or inspect your rate limits."
            if "INVALID_ARGUMENT" in str(api_err) or "API_KEY_INVALID" in str(api_err):
                return "⚠️ **Invalid API Key:** The provided `GEMINI_API_KEY` appears invalid or unauthorized. Please verify your credentials."
            return f"⚠️ **Gemini API Error:** {api_err.message or str(api_err)}"
        except Exception as err:
            logger.error(f"Unexpected error calling Gemini API: {err}", exc_info=True)
            return f"⚠️ **Error generating response:** {str(err)}"

    async def generate_response_stream(
        self,
        messages: List[Dict[str, Any]],
        system_instruction: Optional[str] = None,
        model: Optional[str] = None
    ) -> AsyncGenerator[str, None]:
        if not self.is_configured():
            yield (
                "⚠️ **Gemini API Key is not configured.**\n\n"
                "To enable Gemini Assistant:\n"
                "1. Add `GEMINI_API_KEY=your_key` to your `.env` file in the project root.\n"
                "2. Reload or restart the application.\n\n"
                "Get your key from [Google AI Studio](https://aistudio.google.com/)."
            )
            return

        client = self._get_client()
        if not client:
            yield "⚠️ Gemini client could not be initialized."
            return

        target_model = _normalize_model(model, self._default_model)
        sys_instruction = system_instruction or SYSTEM_PROMPT
        contents = self._build_contents(messages)

        try:
            config = types.GenerateContentConfig(
                system_instruction=sys_instruction,
                temperature=0.3,
            )
            response_stream = await client.aio.models.generate_content_stream(
                model=target_model,
                contents=contents,
                config=config
            )
            async for chunk in response_stream:
                if chunk.text:
                    yield chunk.text
        except APIError as api_err:
            logger.error(f"Gemini Streaming API Error: {api_err.code} - {api_err.message}")
            if "no longer available" in str(api_err).lower() or api_err.code == 404:
                fallback_model = "gemini-3.5-flash-lite"
                logger.warning(f"Streaming Model {target_model} unavailable, falling back to {fallback_model}")
                try:
                    fb_stream = await client.aio.models.generate_content_stream(
                        model=fallback_model,
                        contents=contents,
                        config=config
                    )
                    async for chunk in fb_stream:
                        if chunk.text:
                            yield chunk.text
                    return
                except Exception as fb_err:
                    logger.error(f"Streaming fallback to {fallback_model} failed: {fb_err}")
            if "RESOURCE_EXHAUSTED" in str(api_err):
                yield "\n\n⚠️ **Rate limit exceeded:** Gemini quota exceeded. Please wait a moment."
            elif "INVALID_ARGUMENT" in str(api_err) or "API_KEY_INVALID" in str(api_err):
                yield "\n\n⚠️ **Invalid API Key:** Please verify your `GEMINI_API_KEY` in `.env`."
            else:
                yield f"\n\n⚠️ **Gemini API Error:** {api_err.message or str(api_err)}"
        except Exception as err:
            logger.error(f"Unexpected error in Gemini streaming: {err}", exc_info=True)
            yield f"\n\n⚠️ **Streaming error:** {str(err)}"
