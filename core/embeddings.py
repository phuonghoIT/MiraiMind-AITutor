import os
import requests
from dotenv import load_dotenv

load_dotenv()

EMBEDDING_MODEL_NAME = os.getenv(
    "EMBEDDING_MODEL_NAME", "intfloat/multilingual-e5-small"
)
HF_API_TOKEN = os.getenv("HF_API_TOKEN")

if not HF_API_TOKEN:
    raise ValueError(
        "HF_API_TOKEN chưa được thiết lập trong file .env hoặc biến môi trường."
    )

# Endpoint ép kiểu pipeline feature-extraction trên router Hugging Face
API_URL = f"https://router.huggingface.co/hf-inference/models/{EMBEDDING_MODEL_NAME}/pipeline/feature-extraction"
HEADERS = {
    "Authorization": f"Bearer {HF_API_TOKEN}",
    "Content-Type": "application/json",
}


def _fetch_embedding(text: str) -> list[float]:
    """Gửi request tới Hugging Face API để lấy vector embedding."""
    payload = {
        "inputs": text,
        "options": {
            "wait_for_model": True
        },
    }
    response = requests.post(API_URL, headers=HEADERS, json=payload)

    if response.status_code == 200:
        result = response.json()
        # Nếu kết quả trả về dạng mảng lồng nhau [[...]], lấy phần tử đầu tiên
        if (
            isinstance(result, list)
            and len(result) > 0
            and isinstance(result[0], list)
        ):
            return result[0]
        return result
    else:
        raise RuntimeError(
            f"Hugging Face API error ({response.status_code}): {response.text}"
        )


def get_query_embedding(text: str) -> list[float]:
    formatted_text = f"query: {text}"
    return _fetch_embedding(formatted_text)


def get_passage_embedding(title: str, content: str) -> list[float]:
    formatted_text = f"passage: {title}\n{content}"
    return _fetch_embedding(formatted_text)