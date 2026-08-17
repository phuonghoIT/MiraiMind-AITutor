# Chat LLM
LLM_MODEL_NAME = 'llama-3.3-70b-versatile'

# Embedding model configuration
EMBEDDING_MODEL_NAME = 'intfloat/multilingual-e5-small'
EMBEDDING_DIMENSIONS = 384

# RAG configuration
# Number of top similar passages to retrieve for augmentation
RAG_TOP_K = 1
# Max characters to include from each passage when injecting into prompt
MAX_PASSAGE_CHARS = 500
RAG_SIMILARITY_THRESHOLD = 0.60
