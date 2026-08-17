import logging
from typing import Any, Dict, List

from django.db.models import F
from pgvector.django import CosineDistance

from config.constants import RAG_TOP_K, RAG_SIMILARITY_THRESHOLD
from core.embeddings import get_query_embedding
from learning_note.models import LearningNote

logger = logging.getLogger(__name__)


def retrieve_similar_notes(
    query_text: str,
    user: Any,
    top_k: int | None = None,
    threshold: float | None = None,
) -> List[Dict[str, Any]]:
    """Return top-k LearningNote records for `user` most similar to query_text.

    Results are dicts with keys: id, title, content, similarity.
    """
    if top_k is None:
        top_k = RAG_TOP_K
    if threshold is None:
        threshold = RAG_SIMILARITY_THRESHOLD

    # 1. Lấy vector truy vấn từ API ngoài (an toàn với try-except)
    try:
        qvec = get_query_embedding(query_text)
    except Exception as e:
        logger.error(f'Lỗi khi tính embedding cho query: {e}')
        return []

    # 2. Truy vấn Database tối ưu
    # Sắp xếp tăng dần theo khoảng cách Cosine Distance (khoảng cách nhỏ nhất = giống nhất)
    # Tính điểm similarity thực tế = 1 - distance
    qs = (
        LearningNote.objects.filter(conversation__user=user)
        .exclude(embedding__isnull=True)
        .annotate(distance=CosineDistance('embedding', qvec))
        .annotate(similarity=1.0 - F('distance'))
        .filter(similarity__gte=threshold)
        .order_by('distance')[:top_k]
        .values('id', 'title', 'content', 'similarity')
    )

    return list(qs)
