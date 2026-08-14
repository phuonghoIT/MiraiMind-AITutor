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
        name='create_list_conversations',
    ),
    path(
        'conversations/<int:conversation_id>/',
        DetailConversationsView.as_view(),
        name='detail_conversation',
    ),
    path(
        'conversations/<int:conversation_id>/messages/',
        SendMessageView.as_view(),
        name='send_message',
    ),
    path(
        'conversations/<int:conversation_id>/review/',
        SendReviewView.as_view(),
        name='review-learning-note',
    ),
]
