from rest_framework import viewsets
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from backend.chat_bot.models import Conversation

from .models import LearningNote
from .serializers import LearningNoteSerializer
from .services import embedd_to_serializer


class LearningNoteViewSet(viewsets.ModelViewSet):
    queryset = LearningNote.objects.all()
    serializer_class = LearningNoteSerializer
    permission_classes = (IsAuthenticated,)

    def get_queryset(self):
        return LearningNote.objects.filter(
            conversation__user=self.request.user
        ).select_related('conversation')

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        conversation = serializer.validated_data.get('conversation')
        if not conversation:
            conversation = Conversation.objects.create(user=request.user)

        is_embedded, embedding_or_response = embedd_to_serializer(serializer)
        if not is_embedded:
            return embedding_or_response

        serializer.save(
            conversation=conversation,
            embedding=embedding_or_response,
        )

        return Response(serializer.data, status=201)

    def update(self, request, *args, **kwargs):
        partial = kwargs.pop('partial', False)
        instance = self.get_object()
        serializer = self.get_serializer(instance, data=request.data, partial=partial)
        serializer.is_valid(raise_exception=True)

        is_embedded, embedding_or_response = embedd_to_serializer(serializer)
        if not is_embedded:
            return embedding_or_response

        serializer.save(embedding=embedding_or_response)

        return Response(serializer.data, status=200)
