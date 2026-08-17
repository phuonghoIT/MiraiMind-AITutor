import os

from dotenv import load_dotenv

load_dotenv()

"""Shared model and vector configuration constants for the project."""

LLM_MODEL_NAME = 'llama-3.3-70b-versatile'
EMBEDDING_MODEL_NAME = 'intfloat/multilingual-e5-small'
EMBEDDING_DIMENSIONS = 384

# RAG configuration
# Number of top similar passages to retrieve for augmentation
RAG_TOP_K = 1
# Max characters to include from each passage when injecting into prompt
MAX_PASSAGE_CHARS = 500

HF_API_TOKEN = os.getenv('HF_API_TOKEN')
