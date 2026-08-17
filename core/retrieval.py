from typing import List, Dict

from pgvector.django import CosineDistance

from learning_note.models import LearningNote
from core.embeddings import get_query_embedding
from config.constants import RAG_TOP_K


def retrieve_similar_notes(
    query_text: str, user, top_k: int | None = None
) -> List[Dict]:
    """Return top-k LearningNote records for `user` most similar to query_text.

    Results are dicts with keys: id, title, content, similarity.
    """
    # Determine top_k default from config
    if top_k is None:
        top_k = RAG_TOP_K

    # Compute query embedding (list of floats)
    qvec = get_query_embedding(query_text)

    # Query only notes belonging to the same user and with embeddings present
    qs = (
        LearningNote.objects.filter(conversation__user=user)
        .exclude(embedding__isnull=True)
        .annotate(similarity=CosineDistance('embedding', qvec))
        .order_by('similarity')[:top_k]
    )

    results = []
    for note in qs:
        results.append(
            {
                'id': note.id,
                'title': note.title,
                'content': note.content,
                'similarity': getattr(note, 'similarity', None),
            }
        )

    return results
