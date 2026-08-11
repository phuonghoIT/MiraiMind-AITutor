"""Business logic for the chat bot application.

Views should deal with HTTP requests and responses only.  Database operations
for conversations live here so that they can be reused by other entry points
(for example a command or a future WebSocket consumer).
"""

from .models import Conversation


def list_conversations():
    """Return all conversations in the model's default ordering."""
    return Conversation.objects.all()


def get_conversation(*, conversation_id):
    """Return one conversation or raise ``Conversation.DoesNotExist``."""
    return Conversation.objects.get(id=conversation_id)


def create_conversation(*, title):
    """Create and persist a conversation."""
    return Conversation.objects.create(title=title)


def update_conversation(*, conversation, data):
    """Apply validated changes to a conversation and persist them."""
    for field, value in data.items():
        setattr(conversation, field, value)

    conversation.save()
    return conversation


def delete_conversation(*, conversation):
    """Delete a conversation and its related messages (via CASCADE)."""
    conversation.delete()
