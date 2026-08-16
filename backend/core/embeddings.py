from sentence_transformers import SentenceTransformer

from backend.config.constants import EMBEDDING_MODEL_NAME

model = None


def initialize_embedding_model():
    global model
    if model is None:
        model = SentenceTransformer(EMBEDDING_MODEL_NAME)


def use_embedding_model(func):
    def wrapper(*args, **kwargs):
        initialize_embedding_model()
        return func(*args, **kwargs)

    return wrapper


@use_embedding_model
def get_query_embedding(text: str):
    formatted_text = f'query: {text}'
    return model.encode(formatted_text).tolist()


@use_embedding_model
def get_passage_embedding(title: str, content: str):
    formatted_text = f'passage: {title}\n{content}'
    return model.encode(formatted_text).tolist()
