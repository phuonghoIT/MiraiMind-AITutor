import os

from django.core.exceptions import ImproperlyConfigured
from groq import Groq

from backend.config.constants import LLM_MODEL_NAME


class LLMClient:
    def __init__(self, api_key: str, model: str):
        self.api_key = api_key
        self.model = model
        self.client = Groq(api_key=api_key)

    def create_completion(self, messages):
        """Send messages to Groq and return only the generated text."""
        completion = self.client.chat.completions.create(
            model=self.model, messages=messages, temperature=0.2
        )
        return completion.choices[0].message.content


def get_llm_client() -> LLMClient:
    api_key = os.getenv('GROQ_API_KEY')
    if not api_key:
        raise ImproperlyConfigured('GROQ_API_KEY environment variable is not set.')
    return LLMClient(api_key=api_key, model=LLM_MODEL_NAME)
