from rest_framework import serializers

from .models import LearningNote


class LearningNoteSerializer(serializers.ModelSerializer):
    class Meta:
        model = LearningNote
        fields = [
            "id",
            "title",
            "content",
            "created_at",
            "conversation",
        ]

        read_only_fields = [
            "id",
            "created_at",
        ]
        