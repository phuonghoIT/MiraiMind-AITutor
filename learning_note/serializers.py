from typing import ClassVar

from rest_framework import serializers

from .models import LearningNote


class LearningNoteSerializer(serializers.ModelSerializer):
    class Meta:
        model = LearningNote
        fields = (
            'id',
            'title',
            'content',
            'created_at',
            'conversation',
        )
        read_only_fields = (
            'id',
            'created_at',
        )
        extra_kwargs: ClassVar[dict[str, dict]] = {
            'conversation': {'required': False},
        }

    def validate_conversation(self, conversation):
        request = self.context.get('request')
        if request and conversation.user_id != request.user.id:
            raise serializers.ValidationError(
                'Conversation does not belong to the current user.'
            )
        return conversation
