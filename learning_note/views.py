from rest_framework import viewsets
from rest_framework.permissions import IsAuthenticated

from .models import LearningNote
from .serializers import LearningNoteSerializer


class LearningNoteViewSet(viewsets.ModelViewSet):
    serializer_class = LearningNoteSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return LearningNote.objects.filter(
            conversation__user=self.request.user
        ).select_related('conversation')
