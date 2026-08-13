from rest_framework.response import Response

from core.embeddings import get_passage_embedding


def embedd_to_serializer(serializer):
    title = serializer.validated_data.get('title')
    content = serializer.validated_data.get('content')

    if not (title and content):
        return False, Response({'error': 'Title and content are required.'}, status=400)

    # Generate embedding for the content
    embedding = get_passage_embedding(title, content)

    serializer.save(embedding=embedding)
    return True, None
