from sentence_transformers import SentenceTransformer

model = SentenceTransformer()


def get_query_embedding(text: str):
    formatted_text = f'query: {text}'
    return model.encode(formatted_text).tolist()


def get_passage_embedding(title: str, content: str):
    formatted_text = f'passage: {title}\n{content}'
    return model.encode(formatted_text).tolist()
