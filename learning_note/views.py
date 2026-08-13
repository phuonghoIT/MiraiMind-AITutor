from rest_framework import viewsets
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from core.embeddings import get_passage_embedding

from .models import LearningNote
from .serializers import LearningNoteSerializer


class LearningNoteViewSet(viewsets.ModelViewSet):
    serializer_class = LearningNoteSerializer
    permission_classes = (IsAuthenticated,)

    def get_queryset(self):
        return LearningNote.objects.filter(
            conversation__user=self.request.user
        ).select_related('conversation')

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        title = serializer.validated_data.get('title')
        content = serializer.validated_data.get('content')

        if not (title and content):
            return Response({'error': 'Title and content are required.'}, status=400)

        # Generate embedding for the content
        embedding = get_passage_embedding(title, content)

        serializer.save(embedding=embedding)
        return Response(serializer.data, status=201)

    def update(self, request, *args, **kwargs):
        partial = kwargs.pop('partial', False)
        instance = self.get_object()
        serializer = self.get_serializer(instance, data=request.data, partial=partial)
        serializer.is_valid(raise_exception=True)

        title = serializer.validated_data.get('title', instance.title)
        content = serializer.validated_data.get('content', instance.content)

        if not (title and content):
            return Response({'error': 'Title and content are required.'}, status=400)

        # Generate embedding for the updated content
        embedding = get_passage_embedding(title, content)

        serializer.save(embedding=embedding)
        return Response(serializer.data, status=200)
