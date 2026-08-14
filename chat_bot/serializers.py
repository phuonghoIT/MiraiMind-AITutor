from rest_framework import serializers

from .models import Conversation, Message  # Import model Conversation


class ConversationSerializer(serializers.ModelSerializer):
    # (required=False) & null == title can be blank and not required from FE, if not provided, default value will be used
    title = serializers.CharField(
        required=False, allow_blank=True, allow_null=True, default='New Conversation'
    )

    class Meta:
        model = Conversation
        # field is 2 ways: IN and OUT, FE can send to backend and backend can send to FE
        fields = ('id', 'title', 'created_at', 'learning_note')

        # Ban IN (FE->BE)
        read_only_fields = ('id', 'created_at', 'learning_note')

    def validate_title(self, value):

        if not value or not value.strip():
            return 'New Conversation'
        return value


class MessageSerializer(serializers.ModelSerializer):
    content = serializers.CharField(required=True, allow_blank=False)

    class Meta:
        model = Message
        fields = ('id', 'conversation', 'role', 'content', 'created_at')
        read_only_fields = ('id', 'conversation', 'role', 'created_at')
