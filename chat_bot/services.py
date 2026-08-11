"""Business logic for the chat bot application.

Views should deal with HTTP requests and responses only.  Database operations
for conversations live here so that they can be reused by other entry points
(for example a command or a future WebSocket consumer).
"""

from .models import Conversation

class ConversationService:
    def __init__(self):
        self._conversation_model = Conversation

    def list_conversations(self):
        """Return all conversations in the model's default ordering."""
        return self._conversation_model.objects.all()

    def get_conversation(self, *, conversation_id):
        """Return one conversation or raise ``Conversation.DoesNotExist``."""
        return self._conversation_model.objects.get(id=conversation_id)

    def create_conversation(self, *, title):
        """Create and persist a conversation."""
        current_count = self._conversation_model.objects.count()
        items_to_delete_count = current_count - 9
        oldest_ids = (
                self._conversation_model.objects
                .order_by('created_at')
                [:items_to_delete_count]
                .values_list('id', flat=True)
            )
        self._conversation_model.objects.filter(id__in=list(oldest_ids)).delete()
        return self._conversation_model.objects.create(title=title)

    def update_conversation(self, *, conversation, data):
        """Apply validated changes to a conversation and persist them."""
        for field, value in data.items():
            setattr(conversation, field, value)

        conversation.save()
        return conversation


    def delete_conversation(self, *, conversation):
        """Delete a conversation and its related messages (via CASCADE)."""
        conversation.delete()
