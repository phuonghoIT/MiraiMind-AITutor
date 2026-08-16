from django.urls import path

from .views import (
    ConversationListCreateView,
    DetailConversationsView,
    SendMessageView,
    SendReviewView,
)

urlpatterns = [
    # endpoint: /api/chat/conversations/
    path(
        'conversations/',
        ConversationListCreateView.as_view(),
        name='chat-conversations-list',
    ),
    path(
        'conversations/<int:conversation_id>/',
        DetailConversationsView.as_view(),
        name='chat-conversations-retrieve',
    ),
    path(
        'conversations/<int:conversation_id>/messages/',
        SendMessageView.as_view(),
        name='chat-conversations-send-message',
    ),
    path(
        'conversations/<int:conversation_id>/review/',
        SendReviewView.as_view(),
        name='chat-conversations-review',
    ),
]
